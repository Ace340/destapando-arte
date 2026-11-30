import { db } from '@/lib/supabase-server'
import { MEDIA_OBJECT_SOURCE } from '@/lib/media-shape'

// ADR-0027: the web-side serving proxy for propia objects. Plain <img> tags
// cannot send the apikey header the storage object render requires (and
// ?apikey= as a query param is refused — verified live), so the browser loads
// same-origin /api/media/{objectName} and this route streams the bytes from
// the private media bucket with the server-side secret key.
//
// The bucket's storage policy is re-armed here, in the only place where a
// service-key read could otherwise bypass it: `obras/` objects serve only
// while the owning artwork is published (the public truth gate, ADR-0005);
// `ciudades/` objects always serve — creation IS the listing gate (ADR-0024).
// Object names are immutable (generated uuid filenames, never overwritten),
// so the response is safely cacheable; a short edge TTL keeps a deleted
// object's cached copy bounded.

// The object shape is single-sourced in lib/media-shape.ts (image-url.ts
// anchors the same source under media/; here it sits bare — the object name
// is the media path minus the prefix).
const OBJECT_NAME = new RegExp(`^${MEDIA_OBJECT_SOURCE}$`, 'i')

export async function GET(_request: Request, { params }: { params: Promise<{ path: string[] }> }): Promise<Response> {
  const { path } = await params
  const objectName = path.join('/')

  if (!OBJECT_NAME.test(objectName)) {
    return new Response(null, { status: 404 })
  }

  // The policy, ported: the secret key bypasses RLS, so the join is ours to
  // hold. The regex above has already vetted the uuid segment.
  if (objectName.startsWith('obras/')) {
    const artworkId = objectName.split('/')[1]
    const { data: artwork } = await db()
      .from('artworks')
      .select('story_status')
      .eq('id', artworkId)
      .maybeSingle()
    if (!artwork || artwork.story_status !== 'published') {
      return new Response(null, { status: 404 })
    }
  }

  const { data, error } = await db().storage.from('media').download(objectName)
  if (error || !data) {
    return new Response(null, { status: 404 })
  }

  return new Response(data, {
    headers: {
      'Content-Type': data.type || 'application/octet-stream',
      'Cache-Control': 'public, max-age=300, stale-while-revalidate=86400',
    },
  })
}
