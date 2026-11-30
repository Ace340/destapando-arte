'use server'

// Mutations — one per editorial act. Every rule the ADRs state, these enforce
// at the boundary; the database enforces the rest (see migration triggers).
// ADR-0026: every act checks the Allow-list first — save one: createRequest
// is the public Content-request write (Avísame), the funnel's open door.

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { assertEditor } from './access'
import { db } from './supabase-server'
import { isValidSource, propiaOwner } from './image-url'
import { isPropiaSource, MEDIA_PREFIX } from './media-shape'
import { slugifyCity } from './cities'
import { slugify } from './slugify'
import type { CuriosityType, EvidenceVisual, ImageKind, ImageOrigen, StoryStatus } from './types'

// ADR-0005: forward-only line. 'published' is terminal.
const NEXT_STATUS: Record<StoryStatus, StoryStatus | null> = {
  created: 'enriched',
  enriched: 'draft',
  draft: 'published',
  published: null,
}

function text(formData: FormData, key: string): string {
  return String(formData.get(key) ?? '').trim()
}

function revalidate(slug: string): void {
  revalidatePath('/')
  revalidatePath(`/cuadro/${slug}`)
  revalidatePath(`/obra/${slug}`)
}

export async function saveBeats(formData: FormData): Promise<void> {
  await assertEditor()
  const slug = text(formData, 'slug')
  const patch = {
    summary: text(formData, 'summary') || null,
    why_it_matters: text(formData, 'why_it_matters') || null,
    essay: text(formData, 'essay') || null,
    source_transcript: text(formData, 'source_transcript') || null,
    episode_youtube_id: text(formData, 'episode_youtube_id') || null,
  }
  const { error } = await db().from('artworks').update(patch).eq('slug', slug)
  if (error) throw new Error(`Guardar beats: ${error.message}`)
  revalidate(slug)
}

// ADR-0025: the per-obra classification, set by hand like every editorial
// claim. Null clears the link («Sin clasificar»). Non-empty ids are
// validated at the boundary so a stale select reads a Spanish error; the
// schema's FK stays as the backstop (its English body only surfaces for
// forged posts).
export async function saveStyle(formData: FormData): Promise<void> {
  await assertEditor()
  const slug = text(formData, 'slug')
  const styleId = text(formData, 'style_id') || null
  if (styleId) {
    const { count, error } = await db()
      .from('styles')
      .select('id', { count: 'exact', head: true })
      .eq('id', styleId)
    if (error) throw new Error(`Guardar estilo: ${error.message}`)
    if ((count ?? 0) === 0) {
      throw new Error(
        'Guardar estilo: ese estilo no está en el vocabulario — recarga la página o elige otro.',
      )
    }
  }
  const { error } = await db()
    .from('artworks')
    .update({ style_id: styleId })
    .eq('slug', slug)
  if (error) throw new Error(`Guardar estilo: ${error.message}`)
  revalidate(slug)
}

export async function advance(formData: FormData): Promise<void> {
  await assertEditor()
  const slug = text(formData, 'slug')
  const { data, error } = await db()
    .from('artworks')
    .select('story_status')
    .eq('slug', slug)
    .single()
  if (error || !data) throw new Error(`Avanzar: no existe «${slug}»`)

  const next = NEXT_STATUS[data.story_status as StoryStatus]
  if (!next) return
  const patch =
    next === 'published'
      ? { story_status: next, published_at: new Date().toISOString() }
      : { story_status: next }

  const { error: updateError } = await db().from('artworks').update(patch).eq('slug', slug)
  if (updateError) throw new Error(`Avanzar: ${updateError.message}`)
  revalidate(slug)
}

// Creation: the obra's door for rows the seed never knew. Only the
// recognition core is hand-stated (título, artista, año) — it lands in
// 'created' (ADR-0005's forward line: the story unlocks at the editor), and
// from there it climbs the same verification ladder as any seeded obra
// (rights at enriched, images, publication). The artist pointer is validated
// at the boundary like saveStyle's style_id: a stale select reads a Spanish
// error instead of the FK's English body.
export async function createArtwork(formData: FormData): Promise<void> {
  await assertEditor()
  const title = text(formData, 'title_es')
  if (!title) throw new Error('La obra necesita título.')
  const artistId = text(formData, 'artist_id') || null
  if (artistId) {
    const { count, error } = await db()
      .from('artists')
      .select('id', { count: 'exact', head: true })
      .eq('id', artistId)
    if (error) throw new Error(`Crear obra: ${error.message}`)
    if ((count ?? 0) === 0) {
      throw new Error(
        'Crear obra: ese artista no está en la base — recarga la página o elige otro.',
      )
    }
  }

  // Create: the slug derives from the título — a duplicate means the obra
  // already exists; the editor goes back to its /cuadro page.
  const newSlug = slugify(title)
  if (!newSlug) {
    throw new Error('El título no produce un slug válido — usa letras y números.')
  }
  const { data: existing } = await db()
    .from('artworks')
    .select('slug')
    .eq('slug', newSlug)
    .maybeSingle()
  if (existing) {
    throw new Error(
      `Ya existe una obra con el slug «${newSlug}» — edítala en /cuadro/${newSlug}.`,
    )
  }

  const { error } = await db().from('artworks').insert({
    slug: newSlug,
    title_es: title,
    artist_id: artistId,
    year: text(formData, 'year') || null,
  })
  if (error) throw new Error(`Crear obra: ${error.message}`)
  revalidatePath('/')
  redirect(`/cuadro/${newSlug}`)
}

// Next free slot: max + 1. count+1 would collide with the gaps the remove
// actions leave behind (unique(*, position) rejects it). The optional filter
// scopes the max to one parent (artwork, city).
async function nextSlot(
  table: 'curiosities' | 'cities' | 'city_places',
  filterColumn?: string,
  filterValue?: string,
): Promise<number> {
  const { data: last } =
    filterColumn && filterValue
      ? await db()
          .from(table)
          .select('position')
          .eq(filterColumn, filterValue)
          .order('position', { ascending: false })
          .limit(1)
          .maybeSingle()
      : await db()
          .from(table)
          .select('position')
          .order('position', { ascending: false })
          .limit(1)
          .maybeSingle()
  return (last?.position ?? 0) + 1
}

export async function createCuriosity(formData: FormData): Promise<void> {
  await assertEditor()
  const artworkId = text(formData, 'artwork_id')
  const slug = text(formData, 'slug')
  const body = text(formData, 'text')
  const sourceUrl = text(formData, 'source_url')
  // ADR-0007: typed AND sourced — "I only write what I can defend"
  if (!body || !sourceUrl) {
    throw new Error('ADR-0007: la curiosidad necesita texto y fuente.')
  }

  const { error } = await db().from('curiosities').insert({
    artwork_id: artworkId,
    position: await nextSlot('curiosities', 'artwork_id', artworkId),
    title: text(formData, 'title') || null,
    text: body,
    type: text(formData, 'type') as CuriosityType,
    source_url: sourceUrl,
    source_note: text(formData, 'source_note') || null,
  })
  if (error) throw new Error(`Curiosidad: ${error.message}`)
  revalidate(slug)
}

// The editorial headline shown as the collapsible label on /obra and in the
// app. Optional: null keeps the text preview as the row label.
export async function setCuriosityTitle(formData: FormData): Promise<void> {
  await assertEditor()
  const id = text(formData, 'id')
  const slug = text(formData, 'slug')
  const { error } = await db()
    .from('curiosities')
    .update({ title: text(formData, 'title') || null })
    .eq('id', id)
  if (error) throw new Error(`Título: ${error.message}`)
  revalidate(slug)
}

export async function removeCuriosity(formData: FormData): Promise<void> {
  await assertEditor()
  const id = text(formData, 'id')
  const slug = text(formData, 'slug')
  const { error } = await db().from('curiosities').delete().eq('id', id)
  if (error) throw new Error(`Quitar curiosidad: ${error.message}`)
  revalidate(slug)
}

async function resolveFilm(
  title: string,
  year: number | null,
  director: string | null,
): Promise<string> {
  const { data: existing } = await db()
    .from('films')
    .select('id')
    .match({ title, year, director })
    .maybeSingle()
  if (existing) return existing.id

  const { data: created, error } = await db()
    .from('films')
    .insert({ title, year, director })
    .select('id')
    .single()
  if (error || !created) throw new Error(`Película: ${error?.message ?? 'sin id'}`)
  return created.id
}

export async function saveConnection(formData: FormData): Promise<void> {
  await assertEditor()
  const artworkId = text(formData, 'artwork_id')
  const slug = text(formData, 'slug')
  const filmTitle = text(formData, 'film_title')
  const frameAnalysis = text(formData, 'frame_analysis_text')
  // ADR-0014: no claim rests on a link we don't control — the written analysis is mandatory
  if (!filmTitle || !frameAnalysis) {
    throw new Error('ADR-0014: la conexión necesita película y análisis de plano.')
  }

  const rawYear = parseInt(text(formData, 'film_year'), 10)
  const filmId = await resolveFilm(
    filmTitle,
    Number.isNaN(rawYear) ? null : rawYear,
    text(formData, 'film_director') || null,
  )

  const { error } = await db().from('film_connections').insert({
    film_id: filmId,
    artwork_id: artworkId,
    what_it_borrowed: text(formData, 'what_it_borrowed'),
    mechanism: text(formData, 'mechanism'),
    frame_analysis_text: frameAnalysis,
    evidence_visual: (text(formData, 'evidence_visual') || 'none') as EvidenceVisual,
    evidence_url: text(formData, 'evidence_url') || null,
  })
  if (error) throw new Error(`Conexión: ${error.message}`)
  revalidate(slug)
}

export async function removeConnection(formData: FormData): Promise<void> {
  await assertEditor()
  const id = text(formData, 'id')
  const slug = text(formData, 'slug')
  const { error } = await db().from('film_connections').delete().eq('id', id)
  if (error) throw new Error(`Quitar conexión: ${error.message}`)
  revalidate(slug)
}

// Imágenes — commons: linked to Commons, never ours to host; propia: our
// own artifacts, uploaded into the media bucket (ADR-0027 amends ADR-0008's
// "or ours" clause from a doctrine into an upload path). source_url keeps
// one shape per origen: the Commons *file page*, or the media/obras/…
// storage path (the upload route hands it over; the folder must name THIS
// row — the visibility join keys off it). Credit is mandatory either way:
// attribution stays cheap and honest (ADR-0028).

// The shape each stored value claims (the regex source is single-sourced in
// lib/media-shape.ts; lib/image-url.ts compiles it): commons points at a
// Commons file page, propia names a media/… storage path. One Spanish error
// shape for both editors' saves — only the ruta text differs.
function assertValidSource(value: string, origen: ImageOrigen, ruta: 'obras' | 'ciudades'): void {
  if (origen !== 'commons' && origen !== 'propia') {
    throw new Error('Imagen: elige el origen — Commons o propia.')
  }
  if (!isValidSource(value, origen)) {
    throw new Error(
      origen === 'commons'
        ? 'La URL debe ser la página de archivo de Commons (https://commons.wikimedia.org/wiki/File:…).'
        : `Imagen propia: sube el archivo desde el formulario antes de guardar (ruta media/${ruta}/…).`,
    )
  }
}

// ADR-0027, the door of the propia lane: a declaration attested in the
// form. The upload holds only our own artifacts — a PD scan belongs to
// Commons, never to our bucket.
function assertIsOurs(formData: FormData, propia: boolean): void {
  if (propia && String(formData.get('is_ours') ?? '') !== 'si') {
    throw new Error(
      'ADR-0027: declara que la imagen es nuestra (la tomamos o la dibujamos nosotros).',
    )
  }
}

// The owner check is one (the guard-trio dedup): the visibility joins key off
// a media path's folder segment — a saved path naming another row would
// publish under that row's shadow (the review's sharpest finding, closed at
// every save). The gate rides the value's shape, not the origen: a Commons
// value can never be a media path (assertValidSource refuses it first). Each
// save keeps its own Spanish wording for the foreign-path error.
function assertPropiaOwner(value: string, owner: string, foreignError: string): void {
  if (isPropiaSource(value) && propiaOwner(value) !== owner) {
    throw new Error(foreignError)
  }
}

// Best-effort delete of replaced/ removed propia objects: the DB row is the
// source of truth, so a storage hiccup never blocks the editorial act — a
// silent orphan is acceptable (an orphan sits unpublished at most; GC cron
// later, ADR-0027). Commons rows own nothing — only media/ paths get removed.
async function removePropiaObjects(sourceUrls: Array<string | null | undefined>): Promise<void> {
  const names = sourceUrls
    .filter((source): source is string => Boolean(source && isPropiaSource(source)))
    .map((source) => source.slice(MEDIA_PREFIX.length))
  if (names.length === 0) return
  await db().storage.from('media').remove(names)
}

export async function saveImage(formData: FormData): Promise<void> {
  await assertEditor()
  const artworkId = text(formData, 'artwork_id')
  const slug = text(formData, 'slug')
  const sourceUrl = text(formData, 'source_url')
  const credit = text(formData, 'credit')
  const kind = text(formData, 'kind') as ImageKind
  const origen = (text(formData, 'origen') as ImageOrigen) || 'commons'

  assertValidSource(sourceUrl, origen, 'obras')
  assertPropiaOwner(
    sourceUrl,
    artworkId,
    'Imagen propia: sube el archivo desde el formulario de la obra (ruta media/obras/…).',
  )
  assertIsOurs(formData, origen === 'propia')
  if (!credit) throw new Error('ADR-0028: la imagen necesita su línea de crédito.')

  // ADR-0003: story-only for rights-blocked works — zero images, any kind.
  const { data: artwork } = await db()
    .from('artworks')
    .select('rights_status')
    .eq('id', artworkId)
    .single()
  if (artwork?.rights_status === 'blocked') {
    throw new Error('ADR-0003: obra bloqueada por derechos — solo historia, sin imágenes.')
  }

  // Display is the artwork's face: one per artwork, replace-on-save — the
  // same delete+insert model the story-loads use. The replace returns the
  // deleted rows (delete().select()) so replaced propia objects leave the
  // bucket too. References append (>= 3 unlocks indexing, ADR-0005).
  let replaced: string[] = []
  if (kind === 'display') {
    const { data: cleared, error: clearError } = await db()
      .from('image_assets')
      .delete()
      .match({ artwork_id: artworkId, kind: 'display' })
      .select('source_url')
    if (clearError) throw new Error(`Reemplazar imagen: ${clearError.message}`)
    replaced = (cleared ?? []).map((row) => row.source_url as string)
  }

  const { error } = await db().from('image_assets').insert({
    artwork_id: artworkId,
    kind,
    source_url: sourceUrl,
    origen,
    credit,
  })
  if (error) throw new Error(`Imagen: ${error.message}`)
  await removePropiaObjects(replaced)
  revalidate(slug)
}

export async function removeImage(formData: FormData): Promise<void> {
  await assertEditor()
  const id = text(formData, 'id')
  const slug = text(formData, 'slug')
  const { data: row } = await db()
    .from('image_assets')
    .select('source_url')
    .eq('id', id)
    .maybeSingle()
  // The reference floor (>= 3 on an indexed artwork) is the database's call —
  // its Spanish error surfaces here if the delete would break ADR-0005.
  const { error } = await db().from('image_assets').delete().eq('id', id)
  if (error) throw new Error(`Quitar imagen: ${error.message}`)
  await removePropiaObjects([row?.source_url])
  revalidate(slug)
}

// Public "Avísame / pide otra obra" (ADR-0001 sources). artist_slug marks
// the artist_page variant; the obra form keeps the story_page default.
export async function createRequest(formData: FormData): Promise<void> {
  const slug = text(formData, 'slug')
  const artistSlug = text(formData, 'artist_slug')
  const label = text(formData, 'label')
  if (!label) throw new Error('Dinos qué obra quieres que destapemos.')
  const { error } = await db().from('content_requests').insert({
    requested_via: artistSlug ? 'artist_page' : 'story_page',
    label,
    artist_id: text(formData, 'artist_id') || null,
  })
  if (error) throw new Error(`Avísame: ${error.message}`)
  if (artistSlug) revalidatePath(`/artista/${artistSlug}`)
  else if (slug) revalidate(slug)
}

// ADR-0022: the artist's editorial pair — why_special (the 3–5 sentence
// hook) and bio (optional short narrative). Enrichment, never a launch gate.
// ADR-0023 (amended 2026-11-06): sello_artwork_id points at the published
// obra that represents the artist; null keeps the alphabetical derivation.
// Trusted single-editor surface, but the pointer is still validated against
// the resolver's rule: it must name one of this artist's published obras
// WITH a display asset — the choice can upgrade the picture, never degrade
// it to a monogram. A stale pointer fails the save with a clear message so
// the editor fixes the choice instead of silently losing it.
export async function saveArtist(formData: FormData): Promise<void> {
  await assertEditor()
  const slug = text(formData, 'slug')
  const born = parseInt(text(formData, 'born_year'), 10)
  const died = parseInt(text(formData, 'died_year'), 10)
  const selloArtworkId = text(formData, 'sello_artwork_id') || null
  if (selloArtworkId) {
    const artist = await db().from('artists').select('id').eq('slug', slug).maybeSingle()
    if (artist.error) throw new Error(`Guardar artista: ${artist.error.message}`)
    if (artist.data) {
      const pointed = await db()
        .from('artworks')
        .select('id, artist_id, story_status, image_assets(kind)')
        .eq('id', selloArtworkId)
        .maybeSingle()
      if (pointed.error) throw new Error(`Guardar artista: ${pointed.error.message}`)
      const obra = pointed.data as {
        artist_id: string | null
        story_status: string
        image_assets: { kind: string }[] | null
      } | null
      if (
        !obra ||
        obra.artist_id !== (artist.data as { id: string }).id ||
        obra.story_status !== 'published' ||
        !(obra.image_assets ?? []).some((asset) => asset.kind === 'display')
      ) {
        throw new Error(
          'Guardar artista: el Sello debe ser una obra publicada de este artista con imagen de display — elige otra o deja vacío.',
        )
      }
    }
  }
  const patch = {
    why_special: text(formData, 'why_special') || null,
    bio: text(formData, 'bio') || null,
    episode_youtube_id: text(formData, 'episode_youtube_id') || null,
    born_year: Number.isNaN(born) ? null : born,
    died_year: Number.isNaN(died) ? null : died,
    sello_artwork_id: selloArtworkId,
  }
  const { error } = await db().from('artists').update(patch).eq('slug', slug)
  if (error) throw new Error(`Guardar artista: ${error.message}`)
  revalidatePath('/')
  revalidatePath(`/taller/${slug}`)
  revalidatePath(`/artista/${slug}`)
}

// Creation: the name-only insert (taller/[slug] page doc's own rule — the
// artist page may exist with zero obras). The gancho, bio and Sello are
// enrichment (ADR-0022/0023), added after in the Taller. The slug derives
// from the name with the same rule as saveCity's city.
export async function createArtist(formData: FormData): Promise<void> {
  await assertEditor()
  const name = text(formData, 'name')
  if (!name) throw new Error('El artista necesita nombre.')
  const born = parseInt(text(formData, 'born_year'), 10)
  const died = parseInt(text(formData, 'died_year'), 10)

  const newSlug = slugify(name)
  if (!newSlug) {
    throw new Error('El nombre no produce un slug válido — usa letras y números.')
  }
  const { data: existing } = await db()
    .from('artists')
    .select('slug')
    .eq('slug', newSlug)
    .maybeSingle()
  if (existing) {
    throw new Error(
      `Ya existe un artista con el slug «${newSlug}» — edítalo en /taller/${newSlug}.`,
    )
  }

  const { error } = await db().from('artists').insert({
    slug: newSlug,
    name,
    born_year: Number.isNaN(born) ? null : born,
    died_year: Number.isNaN(died) ? null : died,
  })
  if (error) throw new Error(`Crear artista: ${error.message}`)
  revalidatePath('/')
  redirect(`/taller/${newSlug}`)
}

// ---------------------------------------------------------------------------
// Las Ciudades (ADR-0024) — hand-created editorial entities; creation is the
// listing gate. Places (GLOSSARY: Lugar) are the hand-curated Lugares list.
// The city↔instance link is by NAME: cities.name = physical_instances.city.
// ---------------------------------------------------------------------------

function revalidateCity(slug: string): void {
  revalidatePath('/')
  revalidatePath('/ciudades')
  revalidatePath(`/ciudades/${slug}`)
}

// The fields both city lanes persist, parsed once in saveCity (position NaN
// = the field came back empty; imageUrl '' = clear/keep the monogram
// default; story '' = clear to null — no story section renders).
interface CityDraft {
  name: string
  position: number
  imageUrl: string
  imageOrigen: ImageOrigen
  story: string
}

// The city save is thin on purpose (the >50-line finding fix): parse and the
// shared boundary guards happen once here, then the slug decides the lane —
// update (slug fixed at creation) or create (slug derives from the name). The
// two small lanes below are a read each, standing for the whole act.
export async function saveCity(formData: FormData): Promise<void> {
  await assertEditor()
  const slug = text(formData, 'slug')
  const name = text(formData, 'name')
  const position = parseInt(text(formData, 'position'), 10)
  const imageUrl = text(formData, 'image_url')
  const origen = (text(formData, 'origen') as ImageOrigen) || 'commons'
  const story = text(formData, 'story')
  if (!name) throw new Error('La ciudad necesita nombre.')
  // ADR-0027 amends the picture's ADR-0008 contract: a Commons link (dominio
  // público) or a propia upload (media/ciudades/…, attested ours) — the same
  // boundary validation saveImage applies to artwork images, folder-targeted.
  if (imageUrl) {
    assertValidSource(imageUrl, origen, 'ciudades')
    assertIsOurs(formData, origen === 'propia')
  }
  const draft: CityDraft = {
    name,
    position,
    imageUrl,
    // The shape each stored value claims (ADR-0027): '' keeps the monogram default.
    imageOrigen: imageUrl ? origen : 'commons',
    story,
  }
  if (slug) await updateCity(slug, draft)
  else await createCity(draft)
}

async function updateCity(slug: string, draft: CityDraft): Promise<void> {
  const { name, position, imageUrl, imageOrigen, story } = draft
  assertPropiaOwner(
    imageUrl,
    slug,
    'Imagen propia: vuelve a subir el archivo para esta ciudad (ruta media/ciudades/…).',
  )
  // The slug is fixed at creation (the app links by it); position keeps its
  // value when the field comes back empty; an emptied picture clears the link
  // (null → the app shows the monogram placeholder); an emptied story clears
  // the paragraph (null → no story section renders).
  // The city↔instance link is by NAME (ADR-0024) — a rename would orphan
  // the derived «Obras aquí» with no guard. Same rule as saveArtist's
  // stale Sello pointer: fail the save with the count so the editor
  // resolves the coupling instead of silently losing the obras.
  const { data: current, error: currentError } = await db()
    .from('cities')
    .select('name, image_url')
    .eq('slug', slug)
    .maybeSingle()
  if (currentError) throw new Error(`Guardar ciudad: ${currentError.message}`)
  if (current && current.name !== name) {
    const { count, error: linkError } = await db()
      .from('physical_instances')
      .select('id', { count: 'exact', head: true })
      .eq('city', current.name)
    if (linkError) throw new Error(`Guardar ciudad: ${linkError.message}`)
    if ((count ?? 0) > 0) {
      throw new Error(
        `Guardar ciudad: «${current.name}» tiene ${count} ${
          count === 1 ? 'obra enlazada' : 'obras enlazadas'
        } por nombre — renombrar rompería «Obras aquí». Actualiza las instancias primero o mantén el nombre.`,
      )
    }
  }
  const patch: {
    name: string
    position?: number
    image_url: string | null
    origen: ImageOrigen
    story: string | null
  } = {
    name,
    image_url: imageUrl || null,
    origen: imageOrigen,
    story: story || null,
  }
  if (!Number.isNaN(position)) patch.position = position
  const { error } = await db().from('cities').update(patch).eq('slug', slug)
  if (error) throw new Error(`Guardar ciudad: ${error.message}`)
  // Cleared or replaced: the previous propia object leaves the bucket.
  if ((current?.image_url ?? '') !== (imageUrl || null)) {
    await removePropiaObjects([current?.image_url])
  }
  revalidateCity(slug)
}

async function createCity(draft: CityDraft): Promise<void> {
  const { name, position, imageUrl, imageOrigen, story } = draft
  // Create: the slug derives from the name — a duplicate means the city
  // already exists (creation is the listing gate, ADR-0024).
  const newSlug = slugifyCity(name)
  if (!newSlug) {
    throw new Error('El nombre no produce un slug válido — usa letras y números.')
  }
  const { data: existing } = await db()
    .from('cities')
    .select('slug')
    .eq('slug', newSlug)
    .maybeSingle()
  if (existing) {
    throw new Error(
      `Ya existe una ciudad con el slug «${newSlug}» — edítala en /ciudades/${newSlug}.`,
    )
  }
  // The upload route only accepts an existing slug, so a fresh create that
  // carries a media path is a stale or forged form — the door closes here
  // instead of letting a foreign path attach to the new row.
  assertPropiaOwner(
    imageUrl,
    newSlug,
    'Imagen propia: guarda la ciudad primero y vuelve a subir el archivo (ruta media/ciudades/…).',
  )

  const { error } = await db().from('cities').insert({
    slug: newSlug,
    name,
    // Next free slot: max + 1 — a hand order stays gap-free (no unique
    // constraint on cities.position, but consistency is cheap).
    position: Number.isNaN(position) ? await nextSlot('cities') : position,
    image_url: imageUrl || null,
    origen: imageOrigen,
    story: story || null,
  })
  if (error) throw new Error(`Ciudad: ${error.message}`)
  revalidateCity(newSlug)
}

export async function savePlace(formData: FormData): Promise<void> {
  await assertEditor()
  const cityId = text(formData, 'city_id')
  const citySlug = text(formData, 'city_slug')
  const placeId = text(formData, 'place_id')
  const name = text(formData, 'name')
  const url = text(formData, 'url')
  const position = parseInt(text(formData, 'position'), 10)
  if (!cityId) throw new Error('Lugar: falta la ciudad.')
  if (!name) throw new Error('El lugar necesita nombre.')
  // ADR-0014: links are opt-in and verified — never a bare domain.
  if (url && !/^https:\/\//i.test(url)) {
    throw new Error('La URL del lugar debe empezar por https:// — o déjala vacía.')
  }

  if (placeId) {
    const patch: {
      name: string
      note: string | null
      url: string | null
      position?: number
    } = {
      name,
      note: text(formData, 'note') || null,
      url: url || null,
    }
    if (!Number.isNaN(position)) patch.position = position
    const { error } = await db().from('city_places').update(patch).eq('id', placeId)
    if (error) throw new Error(`Lugar: ${error.message}`)
  } else {
    // A hand-taken position that collides hits unique(city_id, position)
    // and its error surfaces here; the Lugares form explains this in the
    // Tablero.
    const slot = Number.isNaN(position) ? await nextSlot('city_places', 'city_id', cityId) : position
    const { error } = await db().from('city_places').insert({
      city_id: cityId,
      name,
      note: text(formData, 'note') || null,
      url: url || null,
      position: slot,
    })
    if (error) throw new Error(`Lugar: ${error.message}`)
  }
  revalidateCity(citySlug)
}

export async function removePlace(formData: FormData): Promise<void> {
  await assertEditor()
  const id = text(formData, 'id')
  const citySlug = text(formData, 'city_slug')
  const { error } = await db().from('city_places').delete().eq('id', id)
  if (error) throw new Error(`Quitar lugar: ${error.message}`)
  revalidateCity(citySlug)
}

export async function removeCity(formData: FormData): Promise<void> {
  await assertEditor()
  const slug = text(formData, 'slug')
  // Places cascade in the database (city_places.city_id ON DELETE CASCADE);
  // a city is a cheap hand-created row — unlike obras/artists, whose removal
  // has no editorial precedent, this delete is reversible by re-creating.
  const { data: current } = await db()
    .from('cities')
    .select('image_url')
    .eq('slug', slug)
    .maybeSingle()
  const { error } = await db().from('cities').delete().eq('slug', slug)
  if (error) throw new Error(`Eliminar ciudad: ${error.message}`)
  await removePropiaObjects([current?.image_url])
  revalidatePath('/')
  revalidatePath('/ciudades')
}
