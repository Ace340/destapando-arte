import 'server-only'

import type { ImageOrigen } from './types'
import { db } from './supabase-server'
import { MEDIA_PREFIX, MEDIA_OBJECT_SOURCE, isPropiaSource } from './media-shape'

// ADR-0027: image_assets.source_url and cities.image_url now hold one of two
// shapes, discriminated by the origen column (and by the value's own shape —
// the save actions only admit these two):
//   commons — `https://commons.wikimedia.org/wiki/File:…`, the *file page*
//             (Special:FilePath 302s to the bytes; ?width= serves a
//             server-made thumbnail, free at Wikimedia's CDN).
//   propia  — `media/{obras|ciudades}/{id}/{uuid}.{ext}`, a private-bucket
//             storage path (ADR-0027). The object API enforces RLS (an
//             unpublished object 401s for anon; no keyless GET exists) and
//             the publishable key must travel on the apikey HEADER — the
//             same request with ?apikey= as a query param is refused by the
//             storage asset render (verified live). Plain <img> tags cannot
//             send headers, so web serving goes through the same-origin
//             proxy /api/media/* (the route re-arms the published-join
//             policy with the secret key and streams the bytes; immutable
//             uuid object names make the response safely cacheable).
//             ?width= has no paid-transform twin behind us: propia ships
//             the original (files are capped at a few MB at upload, media
//             file names are generated UUIDs), so width is deliberately
//             ignored on the propia branch.
//
// Two contracts (the twins stay twins):
//   previewUrl — editor-strict, async: null on anything it cannot render, so
//                a mis-pasted value never loads raw; media paths sign
//                server-side (drafts included — the secret key bypasses RLS
//                and signing).
//   displayUrl — mobile-parity, sync: public reads, the row is already
//                vetted, so unknown shapes fall back to raw (a non-Commons
//                URL); media shapes become their /api/media/ proxy URL.

const COMMONS_FILE_PAGE = /^https?:\/\/commons\.wikimedia\.org\/wiki\/File:(.+)$/i

// The shape source is single-sourced in lib/media-shape.ts (the same string
// the serving proxy anchors bare); this copy adds the media/ prefix. Capture
// the owner segment: group 2 = the obra uuid, group 3 = the city slug.
const MEDIA_PATH = new RegExp(`^${MEDIA_PREFIX}${MEDIA_OBJECT_SOURCE}$`, 'i')

function commonsDisplayUrl(filePage: string, width: number): string | null {
  const match = COMMONS_FILE_PAGE.exec(filePage)
  if (!match) return null
  const file = decodeURIComponent(match[1]).replace(/ /g, '_')
  return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=${width}`
}

// Boundary validation (pure, sync) for the save actions: the shape must
// match the claims origen makes — commons points at Commons, propia names a
// media/obras/… or media/ciudades/… storage path (folder targets the entity).
export function isValidSource(raw: string, origen: ImageOrigen): boolean {
  if (origen === 'commons') return COMMONS_FILE_PAGE.test(raw)
  return MEDIA_PATH.test(raw)
}

// The owner segment a media path's folder names (the obra's uuid, or the
// city slug) — the visibility joins (RLS policy, serving proxy) key off it,
// so a saved path must name the row it attaches to. Null when the value is
// not a well-formed media path.
export function propiaOwner(raw: string): string | null {
  const match = MEDIA_PATH.exec(raw)
  return match ? (match[2] ?? match[3] ?? null) : null
}

// The editor preview: signed URL for propia (works on drafts too — the
// secret key bypasses RLS and signing; the storage policy is not the editor's
// gate), FreeFilePath thumb for commons.
export async function previewUrl(raw: string, width = 640): Promise<string | null> {
  if (isPropiaSource(raw)) {
    if (!MEDIA_PATH.test(raw)) return null
    const { data, error } = await db()
      .storage.from('media')
      .createSignedUrl(raw.slice(MEDIA_PREFIX.length), 3600)
    return error ? null : (data?.signedUrl ?? null)
  }
  return commonsDisplayUrl(raw, width)
}

// Mobile-parity public render (Sello / hero / thumbs): the row is vetted, so
// a non-Commons URL falls back to raw — but a media path with no anon key
// configured returns '' (never a broken relative URL). Width is ignored for
// propia (original-only, ADR-0027).
export function displayUrl(raw: string, width = 1080): string {
  const commons = commonsDisplayUrl(raw, width)
  if (commons) return commons
  if (!isPropiaSource(raw)) return raw
  return `/api/media/${raw.slice(MEDIA_PREFIX.length)}`
}
