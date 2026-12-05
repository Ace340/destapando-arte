// Types mirror supabase/migrations/20260929120000_init_schema.sql exactly
// (same contract as apps/dashboard/src/lib/types.ts). If the migration
// changes, both copies change in the same commit — no drift.

export type StoryStatus = 'created' | 'enriched' | 'draft' | 'published'
export type RightsStatus = 'clear' | 'blocked'
export type CuriosityType = 'fact' | 'myth' | 'legend'
export type EvidenceVisual = 'our_diagram' | 'youtube_embed' | 'both' | 'none'

export interface Artist {
  id: string
  slug: string
  name: string
  why_special: string | null
  bio: string | null
  episode_youtube_id: string | null
  born_year: number | null
  died_year: number | null
  wikidata_id: string | null
  sello_artwork_id: string | null
  created_at: string
}

export interface Artwork {
  id: string
  slug: string
  title_es: string
  artist_id: string | null
  year: string | null
  rights_status: RightsStatus
  story_status: StoryStatus
  indexed: boolean
  summary: string | null
  why_it_matters: string | null
  essay: string | null
  palette: string[]
  source_transcript: string | null
  episode_youtube_id: string | null
  wikidata_id: string | null
  met_object_id: number | null
  style_id: string | null // ADR-0025: the obra's Estilo; null = unclassified
  published_at: string | null
  created_at: string
  updated_at: string
}

export type ImageKind = 'display' | 'reference'

// GLOSSARY: Origen (ADR-0027) — where the bytes come from: a Commons pointer
// (Wikimedia renders it) or a propia upload living in the media bucket.
export type ImageOrigen = 'commons' | 'propia'

export interface ImageAsset {
  id: string
  artwork_id: string
  kind: ImageKind
  source_url: string // commons: file page; propia: media/obras/{artwork_id}/{uuid}.{ext} (ADR-0027)
  origen: ImageOrigen
  credit: string | null
  created_at: string
}

export interface Curiosity {
  id: string
  artwork_id: string
  position: number
  title: string | null
  text: string
  type: CuriosityType
  source_url: string
  source_note: string | null
}

export interface Film {
  id: string
  title: string
  year: number | null
  director: string | null
}

export interface Style {
  id: string
  slug: string
  name: string
  description: string | null
  wikidata_id: string | null
}

export interface FilmConnection {
  id: string
  film_id: string
  artwork_id: string | null
  artist_id: string | null
  style_id: string | null
  what_it_borrowed: string
  mechanism: string
  frame_analysis_text: string
  evidence_visual: EvidenceVisual
  evidence_url: string | null
}

export interface PhysicalInstance {
  id: string
  artwork_id: string
  version_note: string | null
  location: string | null
  city: string | null
  country: string | null
}

export interface City {
  id: string
  slug: string
  name: string
  position: number
  image_url: string | null // Commons file page or media/ciudades/{slug}/… propia path (ADR-0027); null = monogram placeholder
  origen: ImageOrigen // which shape image_url holds (ADR-0027)
  story: string | null // one editorial paragraph (ADR-0024); null = no story section
  created_at: string
}

export interface CityPlace {
  id: string
  city_id: string
  name: string
  note: string | null
  url: string | null
  position: number
  created_at: string
}

// Notificaciones (preferencia) server row — GLOSSARY / ADR-0029; the sender's
// ADR-0018 slot bookkeeping rides here (ADR-0030). Anonymous, no accounts.
export interface PushRegistration {
  push_token: string
  notificaciones: boolean
  last_editorial_sent_at: string | null
  last_digest_sent_at: string | null
  last_ticket_id: string | null
  created_at: string
  updated_at: string
}
