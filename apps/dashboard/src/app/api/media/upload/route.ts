import { NextResponse } from 'next/server'

import { auth } from '@/auth'
import { isEditorEmail } from '@/lib/access'
import { db, isConfigured } from '@/lib/supabase-server'

// ADR-0027: the propia upload endpoint. Editor files travel from the browser
// to a Route Handler (streamed multipart, no Server-Action body cap) and from
// here to the private media bucket with the server-side secret key — the same
// doctrine every Tablero write rides: server-side only, never a direct client
// write. The proxy gate does not cover /api (ADR-0026 matcher), so the
// Allow-list boundary re-arms here: auth() + the email check, fail-closed.
//
// The response is the storage locator the save form stores as source_url:
// `media/{target}/{id}/{uuid}.{ext}` (bucket included — object name = path
// minus the media/ prefix). The bucket's 5 MB / image-MIME limits are
// mirrored here so the editor sees a Spanish error instead of a storage 400.

const MAX_BYTES = 5 * 1024 * 1024 // mirrors storage.buckets.file_size_limit
const EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp']) // mirrors storage.buckets.allowed_mime_types

function jsonError(status: number, message: string): NextResponse {
  return NextResponse.json({ error: message }, { status })
}

export async function POST(request: Request): Promise<NextResponse> {
  const session = await auth()
  if (!isEditorEmail(session?.user?.email)) {
    return jsonError(401, 'Tablero: tu correo no está en la Allow-list (ADR-0026).')
  }
  if (!isConfigured()) {
    return jsonError(
      500,
      'Faltan las variables de entorno (SUPABASE_URL, SUPABASE_SECRET_KEY) — ver src/lib/supabase-server.ts.',
    )
  }

  const form = await request.formData()
  const file = form.get('file')
  const target = String(form.get('target') ?? '')
  const id = String(form.get('id') ?? '')

  if (target !== 'obras' && target !== 'ciudades') {
    return jsonError(400, 'Subida: destino desconocido — recarga la página.')
  }
  // Folder targeting: obras/ by uuid (the policy join key), ciudades/ by slug.
  if (
    target === 'obras' &&
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
  ) {
    return jsonError(400, 'Subida: id de obra inválido — recarga la página.')
  }
  if (target === 'ciudades' && !/^[a-z0-9-]+$/.test(id)) {
    return jsonError(400, 'Subida: slug de ciudad inválido — guarda primero el nombre.')
  }
  if (!(file instanceof File)) {
    return jsonError(400, 'Subida: no llegó ningún archivo.')
  }
  const ext = (file.name.split('.').pop() ?? '').toLowerCase()
  if (!EXTENSIONS.has(ext) || !/^(image\/(jpe?g|png|webp))$/i.test(file.type)) {
    return jsonError(400, 'Subida: solo JPG, PNG o WebP.')
  }
  if (file.size > MAX_BYTES) {
    return jsonError(400, 'Subida: la imagen supera los 5 MB.')
  }

  const objectName = `${target}/${id}/${crypto.randomUUID()}.${ext}`
  const { error } = await db()
    .storage.from('media')
    .upload(objectName, Buffer.from(await file.arrayBuffer()), {
      contentType: file.type,
    })
  if (error) {
    return jsonError(500, `Subida: ${error.message}`)
  }

  return NextResponse.json({ path: `media/${objectName}` })
}
