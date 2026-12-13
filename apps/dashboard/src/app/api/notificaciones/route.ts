import { NextResponse } from 'next/server'

import { db, isConfigured } from '@/lib/supabase-server'

// ADR-0030: the anonymous push registration route — the public-side write
// family ADR-0026 names joins Content requests. The Expo app POSTs its push
// token and the Notificaciones (preferencia) choice; the route upserts one
// push_registrations row per token with the secret key (RLS grants anon
// nothing, per the content_requests stance). The same endpoint serves the
// ADR-0029 toggle-off sync: one upsert registers and updates alike.
//
// No auth: this is the anonymous funnel — the token itself is the identity
// (docs/privacy: not linked to any account). Validation stays cheap and
// honest: shape-checked token, boolean preference, Spanish errors in the
// upload route's jsonError contract.

function jsonError(status: number, message: string): NextResponse {
  return NextResponse.json({ error: message }, { status })
}

// Expo tokens take the form ExponentPushToken[…]; a permissive charset +
// length bound keeps honest tokens in and junk out without coupling the
// route to Expo's inner format.
const TOKEN_MIN = 20
const TOKEN_MAX = 200
const TOKEN_PATTERN = /^[A-Za-z0-9_.\-[\]]+$/

function isPushToken(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length >= TOKEN_MIN &&
    value.length <= TOKEN_MAX &&
    TOKEN_PATTERN.test(value)
  )
}

export async function POST(request: Request): Promise<NextResponse> {
  if (!isConfigured()) {
    return jsonError(
      500,
      'Faltan las variables de entorno (SUPABASE_URL, SUPABASE_SECRET_KEY) — ver src/lib/supabase-server.ts.',
    )
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return jsonError(400, 'Notificaciones: la petición llegó incompleta — inténtalo de nuevo.')
  }
  if (typeof body !== 'object' || body === null) {
    return jsonError(400, 'Notificaciones: la petición llegó incompleta — inténtalo de nuevo.')
  }
  const { push_token: pushToken, notificaciones } = body as Record<string, unknown>
  if (!isPushToken(pushToken)) {
    return jsonError(400, 'Notificaciones: token inválido.')
  }
  if (typeof notificaciones !== 'boolean') {
    return jsonError(400, 'Notificaciones: preferencia inválida — revisa los Ajustes de la app.')
  }

  // Trigger push_registrations_touch keeps updated_at true on every update.
  const { error } = await db()
    .from('push_registrations')
    .upsert({ push_token: pushToken, notificaciones }, { onConflict: 'push_token' })
  if (error) {
    return jsonError(500, `Notificaciones: ${error.message}`)
  }

  return NextResponse.json({ ok: true })
}
