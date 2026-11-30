// image_assets.source_url and cities.image_url hold one of two shapes
// (discriminated by shape — the Tablero only admits these two):
//   commons — the Commons *file page* (migration comment: "Commons file
//             page"), not a renderable file URL. Special:FilePath
//             302-redirects to the real upload URL and ?width= serves a
//             server-made thumbnail — the Google Art Project scans are ~30k
//             px wide and must never ship raw to a phone.
//   propia  — `media/{obras|ciudades}/{id}/{uuid}.{ext}`, a private-bucket
//             storage path (ADR-0027). Rendered via the RLS-enforced object
//             API: the bucket's SELECT policy publishes an object only while
//             its owner row is, so unpublished bytes never render here — and
//             the publishable key must travel on the apikey HEADER: the same
//             request with ?apikey= as a query param is refused by the
//             storage asset render (verified live), so sources resolve
//             through imageSource() where expo-image can attach headers.
//             Width is ignored on the media branch: ?width= has no twin
//             behind us (paid transforms), so propia ships the original —
//             files are capped at a few MB at upload (ADR-0027). Without the
//             envs the branch returns '' (falsy — callers hide the image)
//             rather than a broken relative URL.
const COMMONS_FILE_PAGE = /^https?:\/\/commons\.wikimedia\.org\/wiki\/File:(.+)$/i

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}'
const MEDIA_PATH =
  new RegExp(`^media/(obras/${UUID}|ciudades/[a-z0-9-]+)/[0-9a-f-]+\\.(jpe?g|png|webp)$`, 'i')

const MEDIA_PREFIX = 'media/'
const OBJECT_API_SNIPPET = '/storage/v1/object/'

// The one shape-sniffer for the propia lane in this app (ADR-0027): a value
// starting with the media/ prefix is our bucket's storage path. The shape
// and the origen column agree by construction — the Tablero's save boundary
// couples them.
function isPropia(sourceUrl: string): boolean {
  return sourceUrl.startsWith(MEDIA_PREFIX)
}

export function displayUrl(sourceUrl: string, width = 1080): string {
  if (isPropia(sourceUrl)) {
    if (!MEDIA_PATH.test(sourceUrl)) return ''
    const base = process.env.EXPO_PUBLIC_SUPABASE_URL
    if (!base) return ''
    return `${base.replace(/\/$/, '')}/storage/v1/object/${sourceUrl}`
  }
  const match = COMMONS_FILE_PAGE.exec(sourceUrl)
  if (!match) return sourceUrl
  const file = decodeURIComponent(match[1]).replace(/ /g, '_')
  return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=${width}`
}

// The expo-image source for a displayed URL: media/ renders (the RLS-enforced
// object API) carry the publishable key on the apikey header; Commons 302s
// need no headers. Returns null (hide the image) when the displayed URL came
// out empty — an unconfigured environment renders nothing rather than junk.
export function imageSource(displayedUrl: string): { uri: string; headers?: Record<string, string> } | null {
  if (!displayedUrl) return null
  if (!displayedUrl.includes(OBJECT_API_SNIPPET)) return { uri: displayedUrl }
  const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY
  const source: { uri: string; headers?: Record<string, string> } = { uri: displayedUrl }
  if (key) source.headers = { apikey: key }
  return source
}
