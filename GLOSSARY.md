# Destapando el Arte

Spanish-first app + YouTube channel: one brand, two products. The app tells the story of an Artwork — what it is, why it matters, the myths, and the films that borrowed its language. A hand-written editorial layer over an open-data base (Met + Wikidata), owned from a dashboard. The Catalog is the recognition boundary; the garden grows visibly and users vote on what gets planted next.

## El Catálogo

**Artwork**:
The canonical creation, one record regardless of physical versions. The only thing recognition can ever target.
_Avoid_: painting, work, piece (as entity names)

**Physical instance**:
A specific version of an Artwork and where it lives. Powers Modo Museo and "see it in person." Never a recognition target.
_Avoid_: version, copy

**Image asset**:
A file bound to an Artwork — display reproduction or recognition reference — with an Origen: a commons pointer or a propia upload. Poster-quality sources are first-class, because posters are the primary scan surface.

**Origen**:
Where an image's bytes come from — an Image asset's or a Ciudad hero's (the same `origen` column, ADR-0027): commons (a public-domain file Wikimedia hosts; we hold the pointer) or propia (our own artifact — a diagram we drew, a photo we took — whose bytes we host).
_Avoid_: provenance, source, wikicommons

**Catalog**:
The published, scannable set of Artworks with Stories. Coverage of the Catalog is coverage of the product.
_Avoid_: database, library

**Apertura**:
The full-bleed reproduction that opens the Catalog wall, picked at random from published works each time the app opens, with title and artist beneath. Falls back to the palette gradient for story-only works.
_Avoid_: splash, cover, portada, featured

**Scannable**:
Published AND indexed: rights-cleared public-domain work with reference vectors in the recognition index.

**Story-only lesson**:
A published Story for a rights-blocked Artwork, taught without any scannable image. A permanent type, not a pipeline detour.
_Avoid_: Guernica-mode, workaround

**Indexed**:
Recognition-index membership, independent of editorial status. Gate: minimum 3 diverse references, target 7.

**Modo Museo**:
A pack binding Artworks, via physical instances, to specific museum walls (v1.1+).

## La Capa Editorial

**Story**:
The editorial unit for one Artwork: four fixed beats — summary, why_it_matters, curiosities, film connections — plus an optional essay escape hatch.
_Avoid_: article, entry, post

**Essay**:
The single free-form field per Story, for works the four beats don't fit.

**Curiosity**:
A typed, sourced editorial morsel: fact, mito destapado, or leyenda. Each carries one visible citation chip.

**Mito destapado**:
The debunk — the legend says X, the evidence says Y. The brand verb as a content tier; premium and shareable.

**Obra del día**:
The daily editorial pick, pushed with curiosity-gap copy; the reading screen takes its accent colors from the painting's own palette.

**Hero**:
The full-bleed reproduction opening the reading surface; the Story scrolls up beneath it. Falls back to the artwork's palette gradient when the work is story-only (rights-blocked, no image assets).
_Avoid_: banner, cover

**Colección**:
A hand-curated, ordered grouping with one voice paragraph ("El canon español," "Luz y sombra").
_Avoid_: playlist, category

**Mitos destapados (view)**:
The auto-collection — a filter over typed curiosities. A view, not a Colección.

**Why_special**:
The single 3–5 sentence paragraph that makes an Artist page editorial.

**Bio**:
The optional short narrative on an Artist page — a compact biography beneath the why_special hook. Enrichment, never a launch gate.
_Avoid_: full artist Story, vida

**Lesson**:
The v2 deep-dive unit on an Artist's or Estilo's language, with diagrams. The premium tier.

**Artist**:
An aggregation page — member Stories, connections, museums — plus its why_special and optional Bio. The fallback destination when a work isn't in the Catalog.

**Obras (view)**:
The derived list on an Artist page: every published Artwork by that artist. Never hand-typed; grows as the Catalog grows.
_Avoid_: masterpieces, obras maestras

**Artistas (section)**:
The browse list of artists with at least one published obra. Artists with none keep working stub pages for fallback duty, unlisted.

**Sello**:
The artist mark — the artist's published Obra chosen as their emblem in the Tablero (honored when it carries a display image), else the alphabetically first obra with a display image; a monogram on palette gradient when neither yields one. Shows their art, never their face. Circular on the Artist page header; the full-width wall card on the Artistas list (ADR-0023 amendment, 2026-11-20).
_Avoid_: portrait, profile picture, avatar, foto

**Estilo**:
The art-style taxonomy in the user's words (Impresionismo, Realismo, Arte abstracto): Artists carry many, each Artwork claims one. Grouping and routing only, no editorial surface — the Estilos strip on Descubre (third card onward) and a style's browse list are derived views, nothing to write.
_Avoid_: movement, genre, tag

## El Reconocimiento y la Demanda

**Smart miss**:
The screen that names what was scanned but isn't in the Catalog ("Es *Las Meninas* — aún no la hemos destapado") and offers Avísame.

**Avísame**:
The notify-me request; stores an anonymous push token, no account needed.

**Content request**:
One queued Avísame, channel vote, page form, or empty search. Collectively they are the demand signal that prioritizes enrichment.
_Avoid_: demand signal (as a record name)

**Requested_via**:
Where a content request came from: channel, artist_page, web_form, search_miss, story_page. scanner_miss joins at Phase 3.

**Confirm card**:
The medium-confidence question ("¿Es *El grito*?") whose tap doubles as accuracy telemetry.

**Artist-level fallback**:
Routing a request about an unknown work to the artist's page when the artist is known.

## El Cine

**Film**:
A reusable cinema entity (title, year, director). Recurs across connections and earns backward-browse pages.
_Avoid_: movie

**Film connection**:
The claim that a Film borrowed an Artwork's, Artist's, or Estilo's language — what it borrowed, the mechanism, the evidence. The moat.
_Avoid_: homage, reference, easter egg

**Frame analysis**:
The written reconstruction of a shot (composition, light, geometry) with our own annotated diagram. Always load-bearing, never garnish.

**Cine (section)**:
The browse list of Films with at least one published Film connection — the app's Cine tab.
_Avoid_: películas, movies

## Los Favoritos

**Favorito**:
A locally saved Artwork bookmark — the user's own shelf, on-device only, no account (same stance as Avísame). The reader-chosen counterpart to a curated Colección.
_Avoid_: bookmark, like

## Los Ajustes

**Ajustes (section)**:
The mobile tab where the app's chrome is tuned and the honest disclosures live — tema, tamaño de texto, notificaciones, privacidad — the sixth and last section. Preferences are device-local, no account, the same stance as the Favorito.
_Avoid_: configuración, settings, opciones (as user-facing names)

**Notificaciones (preferencia)**:
The per-device, push-token-keyed global opt-in the push sender honors (ADR-0029): one switch, anonymous like the Avísame, default-on. Stored device-local until the push increment ships registration.
_Avoid_: push settings, subscriptions

## Las Ciudades

**Ciudad**:
A hand-created editorial entity: a city's art layer — the catalog obras with a physical instance there, plus the city's most important Lugares. Created in the Tablero; creation is the listing gate (no draft state). Mobile-only in v1.
_Avoid_: destination, travel guide, city page

**Lugar**:
A hand-curated museum or gallery entry on a Ciudad page — the important ones, not exhaustive; may hold no catalog obra. Not a museum entity: that belongs to Modo Museo's future.
_Avoid_: museum entity, venue, POI

**Ciudades (section)**:
The mobile browse tab of created cities, ordered by hand. Sits between Artistas and Cine. No web page in v1.
_Avoid_: travel section, map view

## El Pipeline

**Created**:
First state — Met/Wikidata import or manual creation alike, with source_transcript when adapting an episode.

**Enriched**:
Rights checked, image assets selected, film connections drafted.

**Draft**:
Beats written, not live.

**Published**:
Live to the world (web page + app), independent of indexing.

## La Marca y los Productos

**Episode**:
The YouTube unit; one Artwork = one Short in v1, nullable link on Artwork or Artist. The episode is derivative; the Story is the source of truth.

**Tablero**:
The editorial workspace where the Catalog is owned and the pipeline is worked — list, edit, advance. Shares the dashboard domain with the Public Story pages but is a different surface. The only gated surface on the dashboard domain.
_Avoid_: admin panel, back-office

**Allow-list**:
The email list that decides who may enter the Tablero: every verified address gets full write access — no roles, no read-only tier.
_Avoid_: collaborators (as a role), permissions, user management

**Public Story page**:
The read-only /obra/{slug} web page served by the dashboard — QR target, install funnel, SEO surface, Avísame without the app.

**Public Artist page**:
The read-only /artista/{slug} web page served by the dashboard — QR target for artist episodes, SEO surface, the artist_page Avísame. Mirrors the Public Story page.

**Primary funnel**:
Video → QR → public page → install. The channel has the audience; the app starts with zero users. Measured as installs per 1,000 views per episode.

**Amplifier loop**:
App users tap "Ver el episodio" → watch time → the algorithm → reach → installs. Measured separately from the primary funnel.

**Phases**:
La Fundación (dashboard + slice), La Biblioteca (app + launch), El Escáner (scanner, gated).

**Readiness gates**:
The four Phase-3 triggers, dashboard-visible: catalog ≥ 50 published, vectors on 100% of scannable corpus, installs ≥ 500, D7 retention ≥ 15%.
