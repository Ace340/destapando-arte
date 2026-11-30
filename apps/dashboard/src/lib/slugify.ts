// Pure: 'Ciudad de México' -> 'ciudad-de-mexico' — accent-stripped, dashed,
// lowercase. One rule for every hand-created entity (Ciudad, Artista, Obra):
// the slug derives once at creation — the URLs and the app links key off it —
// and never changes.
export function slugify(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}
