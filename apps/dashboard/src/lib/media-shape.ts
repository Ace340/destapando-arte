// The one shape-sniffer for the propia lane (ADR-0027), shared by server
// actions and the client island (lib/image-url.ts is server-only, so the
// browser bundle cannot import from it). The origen column and a value's
// shape agree by construction — the save actions' isValidSource couples
// them at the boundary.
export const MEDIA_PREFIX = 'media/'

export function isPropiaSource(source: string): boolean {
  return source.startsWith(MEDIA_PREFIX)
}
