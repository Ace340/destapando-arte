import { Expo, type ExpoPushMessage, type ExpoPushTicket } from 'expo-server-sdk'
import { NextResponse } from 'next/server'

import {
  buildDigestMessage,
  buildEditorialMessage,
  pickObraDelDia,
  planRecipients,
  type EditorialObra,
  type SenderRegistration,
} from '@/lib/push-sender'
import { db, isConfigured } from '@/lib/supabase-server'

// ADR-0030: the push sender — one Vercel Cron job fires daily at
// 10:00 America/Mexico_City (16:00 UTC; UTC-6 year-round) a GET whose
// Authorization: Bearer <CRON_SECRET> is the only door (Vercel adds the
// header itself; the env var is ours to define). Three steps in the ADR's
// order: (1) the editorial obra del día — a deterministic rotation over all
// published obras, day-index modulo count in published_at order; (2) the
// ADR-0018 digest flush — a device holding pending unflushed Avísame
// requests receives its digest INSTEAD today, the swap Patrick resolved
// (ADR-0018 amendment), so the personal ask outranks the broadcast and the
// daily cadence never burns both ADR-0018 slots; (3) receipts — yesterday's
// send's ticket ids (stored on each row by today's stamps) are read, and a
// DeviceNotRegistered receipt DELETES the row, not marks it («al
// desinstalar, el token muere» — the privacy docs' promise, the audience
// self-cleaning).
//
// The ticket id rides the registration row (migration
// 20261204130000_push_ticket_id) because Expo receipts materialize minutes
// AFTER a send and are cleared ~24 h later: a daily cron cannot read its own
// run's receipts, but yesterday's ids are checkable exactly now.
//
// Idempotency comes from data, not hope (ADR-0018: the rule lives in the
// sender): a duplicate invocation finds both slot stamps fresh for the UTC
// day and spends nothing. Idempotent upserts downstream: notified_at stays
// set on flushed requests; deletes of dead rows are idempotent.

export const dynamic = 'force-dynamic'
export const maxDuration = 60

function jsonError(status: number, message: string): NextResponse {
  return NextResponse.json({ error: message }, { status })
}

// The artworks are the editorial catalog: published only, ordered by
// published_at ascending — the rotation's spine (ADR-0030).
async function loadObras(): Promise<EditorialObra[]> {
  // The embed needs the constraint name: artworks relates to artists through
  // TWO foreign keys (its own artist_id and the sello_artwork inverse on
  // artists — ADR-0023), so a bare artists(name) is ambiguous to PostgREST.
  const { data, error } = await db()
    .from('artworks')
    .select('slug, title_es, artists!artworks_artist_id_fkey(name)')
    .not('published_at', 'is', null)
    .order('published_at', { ascending: true })
  if (error) {
    throw new Error(`No se pudo leer el Catálogo: ${error.message}`)
  }
  return (data ?? []) as unknown as EditorialObra[]
}

// One send per recipient needs only the slot bookkeeping; the full row shape
// mirrors the migration (SenderRegistration in lib/push-sender.ts).
async function loadRegistrations(): Promise<SenderRegistration[]> {
  const { data, error } = await db()
    .from('push_registrations')
    .select('push_token, notificaciones, last_editorial_sent_at, last_digest_sent_at, last_ticket_id')
  if (error) {
    throw new Error(`No se pudieron leer los registros push: ${error.message}`)
  }
  return (data ?? []) as unknown as SenderRegistration[]
}

// Pending Avísame requests, grouped per device token: the digest plan's raw
// material. Digest accounting stays on content_requests.notified_at — the
// column created for exactly this (ADR-0018); requests without a token
// (web funnel) cannot belong to a device digest and are skipped.
async function loadPendingByToken(): Promise<Map<string, string[]>> {
  const { data, error } = await db()
    .from('content_requests')
    .select('push_token, artwork_id')
    .is('notified_at', null)
    .not('push_token', 'is', null)
  if (error) {
    throw new Error(`No se pudo leer la cola Avísame: ${error.message}`)
  }
  const pending = new Map<string, string[]>()
  for (const row of (data ?? []) as Array<{ push_token: string; artwork_id: string | null }>) {
    const ids = pending.get(row.push_token) ?? []
    if (row.artwork_id) {
      ids.push(row.artwork_id)
    }
    pending.set(row.push_token, ids)
  }
  return pending
}

const STAMP_COLUMNS = {
  editorial: 'last_editorial_sent_at',
  digest: 'last_digest_sent_at',
} as const

type Stream = keyof typeof STAMP_COLUMNS

// Slot stamp for one delivered message: today's timestamp plus the ticket id
// the NEXT run's receipt check reads (migration 20261204130000). The id is
// an opaque Expo key; the column is the only place it ever lives.
async function stampDelivered(token: string, stream: Stream, ticketId: string): Promise<boolean> {
  const { error } = await db()
    .from('push_registrations')
    .update({ [STAMP_COLUMNS[stream]]: new Date().toISOString(), last_ticket_id: ticketId })
    .eq('push_token', token)
  if (error) {
    console.error(`Remitente: no se pudo sellar la fila ${token}`, error.message)
  }
  return !error
}

// Digest accounting lives on content_requests, not the registration row:
// every pending request for this token is marked flushed in one update —
// the drain that lets the editorial reach the device the next day (the
// ADR-0018 swap).
async function flushDigestRequests(token: string): Promise<boolean> {
  const { error } = await db()
    .from('content_requests')
    .update({ notified_at: new Date().toISOString() })
    .eq('push_token', token)
    .is('notified_at', null)
  if (error) {
    console.error(`Remitente: no se pudo cerrar la cola de ${token}`, error.message)
  }
  return !error
}

// ADR-0030: deleted, not marked — a dead token's row goes the same day its
// death is known. Stale pending requests keyed to the dead token are left
// alone: they can never belong to a digest again (the row is gone; a
// reinstall registers a NEW token) and the Avísame submit route owns their
// lifecycle when it lands.
async function deleteDeadRegistration(token: string): Promise<boolean> {
  const { error } = await db().from('push_registrations').delete().eq('push_token', token)
  if (error) {
    console.error(`Remitente: no se pudo borrar la fila muerta ${token}`, error.message)
  }
  return !error
}

// The send half of either stream: chunk per the SDK's limits, deliver, then
// stamp every ok ticket. An error ticket names a dead token on
// DeviceNotRegistered — pruned immediately, without waiting for receipts.
async function deliver(
  expo: Expo,
  messages: readonly ExpoPushMessage[],
  stream: Stream,
): Promise<{ stamped: string[]; pruned: number }> {
  const stamped: string[] = []
  let pruned = 0
  for (const chunk of expo.chunkPushNotifications([...messages])) {
    let tickets: ExpoPushTicket[]
    try {
      tickets = await expo.sendPushNotificationsAsync(chunk)
    } catch (error) {
      // A chunk-level failure (network / Expo down) stamps nothing: the
      // slots stay free and the next day's cron retries naturally.
      console.error('Remitente: envío de lote fallido', error)
      continue
    }
    // Tickets return in message order — chunk[i] is ticket[i]'s message.
    for (const [index, ticket] of tickets.entries()) {
      const token = chunk[index]?.to
      if (typeof token !== 'string') continue
      if (ticket.status === 'ok') {
        if (await stampDelivered(token, stream, ticket.id)) {
          stamped.push(token)
        }
        continue
      }
      if (ticket.details?.error === 'DeviceNotRegistered') {
        if (await deleteDeadRegistration(token)) {
          pruned += 1
        }
        continue
      }
      console.error(`Remitente: ticket de error para ${token}`, ticket.message)
    }
  }
  return { stamped, pruned }
}

// The receipt half (ADR-0030 step 3): yesterday's ticket ids — loaded at
// route start, BEFORE today's stamps overwrote them — are checked in
// SDK-sized chunks; a DeviceNotRegistered receipt deletes its row today.
// Receipts clear ~24 h after their send, so yesterday's ids are exactly the
// checkable window this daily cadence runs in.
async function processReceipts(expo: Expo, registrations: readonly SenderRegistration[]): Promise<number> {
  const ids = registrations
    .map((registration) => registration.last_ticket_id)
    .filter((id): id is string => id !== null)
  let pruned = 0
  for (const chunk of expo.chunkPushNotificationReceiptIds(ids)) {
    let receipts: Record<string, { status: string; message?: string; details?: { error?: string; expoPushToken?: string } }>
    try {
      receipts = await expo.getPushNotificationReceiptsAsync(chunk)
    } catch (error) {
      console.error('Remitente: lectura de recibos fallida', error)
      continue
    }
    for (const receipt of Object.values(receipts)) {
      if (receipt.status === 'error' && receipt.details?.error === 'DeviceNotRegistered') {
        const token = receipt.details.expoPushToken
        if (token && (await deleteDeadRegistration(token))) {
          pruned += 1
        }
      }
    }
  }
  return pruned
}

export async function GET(request: Request): Promise<NextResponse> {
  const secret = process.env.CRON_SECRET
  if (!secret) {
    return jsonError(
      500,
      'Remitente: falta CRON_SECRET — defínela como variable de entorno del despliegue.',
    )
  }
  if (request.headers.get('authorization') !== `Bearer ${secret}`) {
    return jsonError(401, 'Remitente: cabecera de autorización inválida.')
  }
  if (!isConfigured()) {
    return jsonError(
      500,
      'Faltan las variables de entorno (SUPABASE_URL, SUPABASE_SECRET_KEY) — ver src/lib/supabase-server.ts.',
    )
  }

  const now = new Date()
  const expo = new Expo()

  try {
    const [obras, registrations, pendingByToken] = await Promise.all([
      loadObras(),
      loadRegistrations(),
      loadPendingByToken(),
    ])
    const plan = planRecipients(registrations, pendingByToken, now)

    // Step 1 — editorial (ADR-0030 order). With no catalog yet the ritual
    // simply waits: zero sends, zero harm.
    let editorialSent = 0
    if (obras.length > 0 && plan.editorial.length > 0) {
      const obra = pickObraDelDia(obras, now)
      if (obra !== undefined) {
        const messages = plan.editorial
          .filter((registration) => Expo.isExpoPushToken(registration.push_token))
          .map((registration) => buildEditorialMessage(registration.push_token, obra))
        const result = await deliver(expo, messages, 'editorial')
        editorialSent = result.stamped.length
      }
    }

    // Step 2 — the ADR-0018 digest flush, the swap: digest INSTEAD of the
    // editorial for devices whose queue is pending, then the queue drains.
    let digestSent = 0
    if (plan.digest.length > 0) {
      const messages = plan.digest
        .filter(({ registration }) => Expo.isExpoPushToken(registration.push_token))
        .map(({ registration, artworkIds }) => buildDigestMessage(registration.push_token, artworkIds))
      const result = await deliver(expo, messages, 'digest')
      for (const token of result.stamped) {
        if (await flushDigestRequests(token)) {
          digestSent += 1
        }
      }
    }

    // Step 3 — receipts against yesterday's sends; dead rows leave today.
    const pruned = await processReceipts(expo, registrations)

    return NextResponse.json({
      ok: true,
      editorial: editorialSent,
      digest: digestSent,
      pruned,
      skipped: plan.skipped,
    })
  } catch (error) {
    return jsonError(
      500,
      `Remitente: ${error instanceof Error ? error.message : 'error desconocido — revisa los registros.'}`,
    )
  }
}
