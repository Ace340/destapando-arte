// The pure pieces of the push sender (ADR-0030, push increment tickets 03-05):
// the editorial rotation, the ADR-0018 swap plan, and both streams' copy. The
// route (api/notificaciones/sender) owns the orchestration — reads, Expo
// sends, stamps on the secret key — keeping decisions here small and honest.

import type { ExpoPushMessage } from 'expo-server-sdk'

// The sender's row — the five columns the plan and receipts read (the full
// shape mirrors supabase/migrations: PushRegistration in lib/types).
export interface SenderRegistration {
  push_token: string
  notificaciones: boolean
  last_editorial_sent_at: string | null
  last_digest_sent_at: string | null
  last_ticket_id: string | null
}

export interface EditorialObra {
  slug: string
  title_es: string
  artists: { name: string } | null
}

// Copy drafts, Spanish (ADR-0009); GLOSSARY: Obra del día — "pushed with
// curiosity-gap copy". FLAG: Patrick's pen holds final call on wording.
export const editorialTitle = (titleEs: string): string => `La obra del día: ${titleEs}`
export const editorialBody = (artistName: string | null): string =>
  artistName !== null ? `${artistName} te espera — entra y destápala.` : 'Entra y destápala.'

// Digest batching per ADR-0018 — exactly one push no matter how many
// requests fired; "Destapamos 3 obras que pediste" is the ADR's own example.
export const digestTitle = (count: number): string =>
  count === 1 ? 'Destapamos la obra que pediste' : `Destapamos ${count} obras que pediste`
export const digestBody = 'Ya están publicadas en el Catálogo.'

// The one Android channel the app creates (mobile lib/notifications.ts).
// Android 13+ drops notifications naming a channel that doesn't exist.
const CHANNEL_ID = 'general'

// ADR-0030: day-index modulo count, in published_at order (oldest first) —
// the cycle grows with the catalog and never depends on that day's
// publishing. Epoch days in UTC keep it deterministic across restarts.
export function pickObraDelDia(obras: readonly EditorialObra[], now: Date): EditorialObra | undefined {
  if (obras.length === 0) return undefined
  const dayIndex = Math.floor(now.getTime() / 86_400_000)
  return obras[dayIndex % obras.length]!
}

// True when the stamp fell on the same UTC day as `now` — the slot test the
// ADR-0018 swap reads (one push per device-day; a duplicate cron invocation
// finds both stamps fresh and spends nothing).
export function sentToday(stamp: string | null, now: Date): boolean {
  return (
    stamp !== null && new Date(stamp).toISOString().slice(0, 10) === now.toISOString().slice(0, 10)
  )
}

export interface DigestRecipient {
  registration: SenderRegistration
  artworkIds: string[]
}

export interface RecipientPlan {
  editorial: SenderRegistration[]
  digest: DigestRecipient[]
  skipped: number
}

// The ADR-0018 swap: a device holding pending unflushed Avísame requests
// receives its digest INSTEAD of the editorial that day — the personal ask
// outranks the broadcast — and gets the editorial the next day (the flush
// drains its queue, so the queue is empty by then). One push per device-day
// in practice; the 2/day absolute ceiling is never touched.
export function planRecipients(
  registrations: readonly SenderRegistration[],
  pendingByToken: ReadonlyMap<string, string[]>,
  now: Date,
): RecipientPlan {
  const plan: RecipientPlan = { editorial: [], digest: [], skipped: 0 }
  for (const registration of registrations) {
    if (!registration.notificaciones) {
      plan.skipped += 1
      continue
    }
    const pending = pendingByToken.get(registration.push_token) ?? []
    const editorialFree = !sentToday(registration.last_editorial_sent_at, now)
    if (pending.length > 0 && editorialFree && !sentToday(registration.last_digest_sent_at, now)) {
      plan.digest.push({ registration, artworkIds: pending })
      continue
    }
    if (pending.length === 0 && editorialFree) {
      plan.editorial.push(registration)
      continue
    }
    plan.skipped += 1
  }
  return plan
}

export function buildEditorialMessage(token: string, obra: EditorialObra): ExpoPushMessage {
  return {
    to: token,
    title: editorialTitle(obra.title_es),
    body: editorialBody(obra.artists?.name ?? null),
    data: { kind: 'obra', slug: obra.slug },
    channelId: CHANNEL_ID,
    priority: 'default',
  }
}

export function buildDigestMessage(token: string, artworkIds: readonly string[]): ExpoPushMessage {
  return {
    to: token,
    title: digestTitle(artworkIds.length),
    body: digestBody,
    data: { kind: 'digest', artwork_ids: [...artworkIds] },
    channelId: CHANNEL_ID,
    priority: 'default',
  }
}
