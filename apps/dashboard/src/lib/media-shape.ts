// The one shape-sniffer for the propia lane (ADR-0027), shared by server
// actions and the client island (lib/image-url.ts is server-only, so the
// browser bundle cannot import from it). The origen column and a value's
// shape agree by construction — the save actions' isValidSource couples
// them at the boundary.
export const MEDIA_PREFIX = 'media/'

// The upload contract the bucket config holds (ADR-0027; the storage.buckets
// insert in migration 20261129120000 is the DB-side truth): 5 MB and
// jpg/png/webp. The upload route and the editor island import these instead
// of carrying their own mirrors — one TS source, one place to change.
export const MAX_MEDIA_BYTES = 5 * 1024 * 1024
export const MEDIA_EXTENSIONS: readonly string[] = ['jpg', 'jpeg', 'png', 'webp']
export const MEDIA_MIME_PATTERN = /^image\/(jpe?g|png|webp)$/i
// The `accept` attribute the file input advertises (the same four types).
export const MEDIA_ACCEPT = 'image/jpeg,image/png,image/webp'

// The object-name shape (bare, without the media/ prefix) as one regex
// source: `{obras/{uuid}|ciudades/{slug}}/{uuid}.{ext}`. image-url.ts anchors
// it under media/ for shape sniffing; the /api/media/* serving proxy anchors
// the same string bare — the same shape expressed once, not twice (the
// review's dual-regex finding). Captures: 1 = the folder segment
// (obras/uuid | ciudades/slug), 2 = the obra uuid, 3 = the city slug, 4 = ext.
export const MEDIA_OBJECT_SOURCE =
  '(obras/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})|ciudades/([a-z0-9-]+))/[0-9a-f-]+\\.(jpe?g|png|webp)'

export function isPropiaSource(source: string): boolean {
  return source.startsWith(MEDIA_PREFIX)
}
