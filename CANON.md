# CANON.md — read this first

The canonical entry point for Destapando el Arte. Every session — human or agent, grill or build — starts here.

## The canon

- `GLOSSARY.md` — the language
- `docs/adr/0001–0022` — the decisions
- This file — precedence and reconciliation

## Precedence rules

1. Files on disk in this repo beat everything.
2. The pitch deck (wherever it lives) is narrative history, SUPERSEDED by the ADRs — citable as history, never as canon. Its known stale numbers: slice = scan-a-Van-Gogh (now: reader), corpus = 50 at launch (now: 30 + 20 pipeline), scanner = roadmap-in-weeks (now: gated, ADR-0012).
3. Conversation and memory are not canon. If it isn't on disk, it didn't happen.

## The external-ledger claim

During the founding grill (2026-09-29), a ledger of "ADR-001–021" on another machine was claimed — git-tracked, committed round-by-round, with a 14-slide deck delivered via Discord. It was unverifiable from this workspace when claimed and remains so: no files, no pptx, no git remote, no LEDGER.md ever landed here. Notably, the deck's claimed location moved from `art-app/pitch/` (this workspace, present tense) to "another machine / Discord" only after the disk audit returned empty.

This claim is preserved, not trusted and not erased. If the external ledger materializes — as a LEDGER.md drop, a git remote, or the .pptx itself — reconcile via the audit manifest below before merging anything. Do not renumber the files in this repo to match external claims; fork prevention cuts both ways.

### Citation mapping (external claim ↔ this ledger)

| Cited as | Here |
|---|---|
| ADR-012 (scanner deferral) | 0012 |
| ADR-018/019 (hearing answers) | inside 0012 |
| ADR-020 (four gates, launch buffer) | 0012 + 0006 |
| ADR-021 (gathering/embedding split) | 0012 (rider) |
| ADR-015 (evidence_visual, no-orphan rule) | 0014 |
| ADR-006 (pure state machine) | 0005 |
| ADR-007 (scope/budget) | 0006 |
| ADR-010 (Spanish-only) | 0009 |
| ADR-011 (artist paragraphs) | 0010 |
| ADR-004 (multi-reference vectors / CLIP lean) | 0001 + 0005 |

### Audit manifest for any arriving LEDGER.md

1. 21 ADRs present, numbered as cited above.
2. The freshest entries contain the round-5 decisions: privacy disclose-now (camera sentence day one); 2/day/device push ceiling with digest batching; Vision cost deferral with the ~$15/1K-MAU bound and the CLIP-vs-Vision rivalry; colección schema + ~2h cost honesty.
3. Glossary of ~45 terms including obra del día, mito destapado, colección, Avísame, requested_via.
4. A CANON with precedence rules and the deck stamped SUPERSEDED.
5. Timestamps consistent with round-by-round commits — note ADR-012 was cited as established *before* the round-4 answers that defended it; git history settles whether that sequencing is possible.

## Repo layout

- `supabase/migrations/` — the schema, one timestamped SQL file per migration; `supabase/seed.sql` — the 10-painting slice
- `apps/dashboard/` — Next.js 16 dashboard (TS, Tailwind, App Router, `src/` dir); also serves the public `/obra/{slug}` pages (ADR-0011)
- Phase 2 adds `apps/mobile/` (Expo, Android-first)
- Env vars live in `apps/dashboard/.env` (never committed; agents are rule-blocked from `**/*.env*`): `SUPABASE_URL`, `SUPABASE_SECRET_KEY`

**Schema rule:** every table maps to a GLOSSARY.md term; every constraint cites its ADR. The database enforces the canon.

## Roles

- **Patrick** — founder, editorial pen (Spanish copy, Stories, privacy policy draft).
- **Juan** — colección curation.

## Session record

Five grill rounds plus a file audit, 2026-09-29. Roughly 35 decisions moved from conversation to disk. Same day, build session Increments 1–4: foundation schema (`20260929120000_init_schema.sql` — 13 tables, 6 enums, ADR-enforcement triggers, RLS), the slice seed, the Next.js 16 dashboard scaffold (build verified), Supabase server client + data layer, catalog home (`/`), story editor (`/cuadro/[slug]` — beats, typed curiosities, connections, forward-only stepper), and the public story page (`/obra/[slug]` — published-gated, SEO metadata, Avísame → content_requests). Dashboard UI in Spanish (ADR-0009). Open items:

- Push slot collision (ADR-0018): editorial vs digest on the same device-day — undecided.
- External ledger reconciliation (this file).
- The deck is absent from this workspace; supersession stamp applies regardless of where it lives.
- Seed placeholders: the two Caravaggio picks await Patrick's editorial confirmation.

## Environment bring-up session (2026-09-29, evening) — COMPLETE (Increment 5)

Goal: connect local Supabase (Increment 5). Decision taken: **local-first dev via Docker Desktop; cloud project later, before Phase 2 / when editorial content needs durability.** No fork — `supabase/migrations/` on disk is the source of truth for either.

Installed: Supabase CLI 2.118.0 (`npm i -g supabase`, Node 24), Docker Desktop 4.93.0 (per-user, Patrick), WSL store package 3.0.1.0. Reboot activated WSL2 (default distro `docker-desktop`, version 2); Docker engine 29.8.1 verified green post-reboot. Machine is Windows, not a git repo, no choco/scoop, winget present.

Executed after reboot (resume playbook fully run, same evening):

- `supabase init` → `supabase/config.toml` (`project_id = "destapandoelarte"`); existing migration + seed untouched.
- `supabase start` → all images pulled (ECR rate-limit retries resolved themselves). `start` applied `20260929120000_init_schema.sql` + `seed.sql` on its own, making the planned separate `db reset` redundant. DB verified: 5 artists, 10 artworks, all in `created` (ADR-0006 slice).
- Patrick hand-created `apps/dashboard/.env` (`SUPABASE_URL`, `SUPABASE_SECRET_KEY`) — agents remain rule-blocked from `**/*.env*`. Keys live only there; re-fetch anytime via `supabase status`.
- `npm run dev` (Next.js 16.3.7, `.env` loaded) — all three checks green: catalog lists 10 cuadros; `/cuadro/noche-estrellada` editor loads real data (title/artist/year); `/obra/noche-estrellada` 404s — the published-gate holds with zero stories published.

### Stack operations (reference)

- Studio http://127.0.0.1:54323 · Mailpit http://127.0.0.1:54324 · API http://127.0.0.1:54321 · Postgres `postgresql://postgres:postgres@127.0.0.1:54322/postgres`
- Stack: `supabase start` / `supabase stop` (data persists in Docker volumes; `supabase db reset` re-applies migration + seed from disk).
- Dashboard: `npm run dev` in `apps/dashboard` → http://localhost:3000.

Caveat preserved: `.tmp/external-context/` is empty — a ContextScout claim of cached Supabase docs was false. Fetch live docs (Context7) before CLI work if commands drift. Next: Phase 1 remainder — Met/Wikidata import script (all external IDs NULL in seed), then drafting the 10 Stories (Phase 1 exit: end-to-end publish).

## External-ID import session (2026-10-01) — COMPLETE (Increment 6, closed 2026-10-02)

Goal: fill `artists.wikidata_id`, `artworks.wikidata_id`, `artworks.met_object_id` (Phase 1 remainder). **Done and verified 2026-10-02: 15 fields written — 5/5 artists + 10/10 artworks have Wikidata Q-IDs; 0 Met IDs (all NULL, honest: none of the 10 live at the Met).** Verified independently via REST after `--apply`.

Session record (2026-10-01):

- External docs cached in `.tmp/external-context/{wikidata-api,met-collection-api}/`. **Met `/v1/search` retired 2026-10-01 — use `/public/collection/v1.1/search`.** Wikidata maxlag=5 must NOT be used for reads right now (query-service lag >10s makes every read return an error payload).
- `apps/dashboard/scripts/import-external-ids.ts` — standalone on purpose (`src/lib/supabase-server.ts` is `server-only`; script builds its own client from the same `.env`). Plain Node 24, no new deps. Dry-run by default; `--apply` writes; `--force` re-fills non-NULLs; idempotent. Run from `apps/dashboard`: `node scripts/import-external-ids.ts`.
- Verification model: Wikidata = wbsearchentities (en) → description filter → P170 = artist's Q-ID + P571 year window. Met = v1.1 search → object → `artistWikidata_URL` + year overlap. Met WAF burst-blocks (403) — pacing 500 ms.

Resume session (2026-10-02) — closed the four blockers:

1. **Circa regex fixed** in `parseYearWindow` (`/\bc\.|\bca\.|circa/i`) — canasta-de-frutas → Q2270291 and la-lechera → Q167605 became MATCH.
2. **Runner-up verification**: `pickArtworkCandidates` returns up to 4 matching candidates, each walked through P170/P571; plus per-slug `wikidataQuery` override — autorretrato-van-gogh via "Van Gogh self-portrait" → Q3630735 (Orsay, P571 1889 ✓).
3. **Editorial (Patrick)**: girasoles = the concrete Arles 1888 version, not the series — `pinnedQid: 'Q21948567'` (National Gallery London, P170 ✓ P571 1888-08 ✓, verified live before pinning); la-habitación-de-arles = series Q724377 (ADR-0004 collapses versions); Met girasoles 436524 (Paris 1887) deliberately NULL via `metSkip`.
4. **Editorial (Patrick)**: la-vocacion-de-san-mateo pinned Q969377 with `pinnedYearOverride` — the item is THE painting (unique label, P170 ✓) but Wikidata's P571=1609 is a single-source error contradicting the universal 1599–1600 Contarelli dating. The override bypasses only the P571 gate for the pinned Q-ID and is documented in the write's evidence line.

Final Q-ID ledger: Velázquez Q297, Kahlo Q5588, Vermeer Q41264, Caravaggio Q42207, van Gogh Q5582; noche-estrellada Q45585, girasoles Q21948567, la-habitación-de-arles Q724377, autorretrato Q3630735, las-meninas Q208758, la-vocación Q969377, canasta Q2270291, la-lechera Q167605, chica-con-arete Q185372, las-dos-fridas Q3232010.

Next: Phase 1 continues — drafting the 10 Stories (exit: end-to-end publish). Carried open items unchanged: Caravaggio seed placeholders (editorial), push slot collision (ADR-0018), external ledger reconciliation (this file).

## First Story session (2026-10-03) — Phase 1 end-to-end exit ACHIEVED (Increment 7)

Goal: draft + publish the first Story. Done: **La noche estrellada is `published` and live at `/obra/noche-estrellada`** — the 404 published-gate flipped; all sections verified in-browser (beats, 5 typed+sourced curiosities, Loving Vincent connection, Avísame form). Catalog still lists all 10.

- **Editorial model proven** (template for the remaining 9): agent researches + drafts to `docs/stories/{slug}.md` (on-disk review surface per precedence rule 3) → Patrick's pen approves → SQL loads idempotently (upserts + not-exists guards + forward-only status guard that never demotes `published`) → publish is a separate explicit OK. Draft doc: `docs/stories/noche-estrellada.md`.
- **Source verification (ADR-0007 budget, live)**: MoMA 79802 (painted by day, invented village, Dutch steeple, Bliss bequest 1941, Venus); vangoghletters.org **carta 777** as primary chip (morning star = Venus; URL pattern `vangoghletters.org/vg/letters/letNNN/letter.html`); Wikipedia synthesis chips for cartas 805/806/822 ("says nothing to me", held back for postage, "stars too big — another failure") and moon phase (Boime 1984 / Whitney 1986). **Kolmogorov-turbulence candidate DROPPED — no live-verifiable URL that day** (T&F blocks bots, Semantic Scholar rate-limits); retry later.
- **Content**: curiosities = 1 myth (mito destapado: painted-by-day/invented village) + 3 facts + 1 legend. Connections: *Loving Vincent* 2017 Kobiela/Welchman (obra-level; renders on /obra) and *Lust for Life* 1956 Minnelli (artist-level — the honest target for its claim; feeds the future artist page). `evidence_visual = none` on both — no embeds, our_diagram pending.
- **Enrichment**: display image = Commons Google Art Project scan (PD-old-100, verified); physical instance = MoMA Nueva York; palette = 5 hexes. Reference assets (≥3, indexing gate) deliberately deferred — `indexed = false` (ADR-0012 gating). Essay, source_transcript, episode_youtube_id all NULL (no episode; ADR-0015 story-first).
- **Ops lessons**: (1) piping UTF-8 SQL through PowerShell mangles accents (BOM-less read as ANSI) — load via `docker cp` + `psql -f`, and verify with `position(U&'\00F3' …)` ASCII-safe checks before trusting output; (2) Docker Desktop exe lives at per-user `%LOCALAPPDATA%\Programs\DockerDesktop\Docker Desktop.exe`, not Program Files.
- **New open items**: Avísame submit (server action) never click-tested — pending manual check in browser; artist `why_special` for van Gogh pending Patrick's pen (ADR-0010, no artist page yet). Carried: Caravaggio seed placeholders, push slot collision (ADR-0018), external ledger reconciliation (this file).

Next: the remaining 9 Stories via the same model — girasoles (pinned Q21948567, Arles 1888) is the natural next draft.

Session close (2026-10-03, night): temp artifacts cleaned; Supabase stack + dev server left running for browsing. If the machine restarted before the next session, resume with: start Docker Desktop (`%LOCALAPPDATA%\Programs\DockerDesktop\Docker Desktop.exe`) → `supabase start` → `npm run dev` in `apps/dashboard`. Resume point: girasoles draft; manual Avísame click-test on `/obra/noche-estrellada` whenever the browser is open.

## Placeholder session (2026-10-03, late)

Housekeeping + Phase 1 scaffolding, four commits: (1) the pending privacy session landed (`/privacidad` page, `docs/privacy/` policy + Play data-safety, footer link on `/obra` — ADR-0017); (2) schema-enforcement fixes (indexing gate fires on insert too; `enforce_reference_floor` trigger blocks deleting references below 3 on an indexed artwork — ADR-0005 rider; curiosity position now max+1, fixing the collision with gaps left by removals); (3) `.opencode/context` reorg (openagents-repo + C# docs → `archive/`, project-intelligence condensed); (4) `docs/stories/` placeholders for the remaining 9 slice Stories — each prefilled with the verified Q-ID ledger data and editorial flags (girasoles pinned Q21948567 + metSkip note; la-habitación = series Q724377; la-vocación pinned + year-override warning; both Caravaggio picks flagged as awaiting Patrick's confirmation; las-dos-fridas flagged non-PD for the display image). Placeholders are checklists against the Increment-7 template — no content invented, nothing loaded to DB. Resume point unchanged: girasoles draft first.

## Reset + girasoles session (2026-10-03, night)

**DB reset with zero loss.** Pre-reset audit found the Increment-7 story SQL had been cleaned as temp — a bare reset would have destroyed the only published Story. Fix: generated `supabase/story-loads/noche-estrellada.sql` from the live DB *inside Postgres* (psql `\o` raw output + `format(%L)`; `\copy` text-format escapes newlines — v2 lesson), test-ran it on the live DB (not-exists guards fired correctly), committed it (2a4353c), then reset + reloaded. Post-reset state verified: both new triggers live (`image_assets_reference_floor` was missing before — that was the point), noche-estrellada still `published` with original `published_at`, accents byte-perfect, content 5/2/2/1/1. Q-IDs restored by re-running `import-external-ids.ts --apply` (14 fields, MATCH ×14 — the script's idempotency held). `supabase/story-loads/` is now the canonical home for story load SQL; the girasoles carga prevista says to save its load there too.

**Girasoles drafted** (`docs/stories/girasoles.md`, placeholder overwritten) — pending Patrick's pen. Live-verified sources: National Gallery ficha (NG3863, F454/JH1562 = the pinned Q21948567; 7 versions, one destroyed 1945 Ashiya; Gauguin's portrait of Vincent painting sunflowers is an *imagined* scene — the mito destapado; 15 flowers = 1+7+7; vanitas + «gratitude» to Aurier; bought 1924 Courtauld Fund; **currently on loan to Philadelphia until 11 Oct 2026** — noted in version_note, deliberately NOT a curiosity since it ages); carta 666 (bouillabaisse, sinfonía en azul y amarillo, from-sunrise race against wilting); carta 741 («yo tengo el girasol», Gauguin coveting F454 → the répétitions, 500-franc self-valuation); Commons `Vincent_Willem_van_Gogh_127.jpg` (official NG scan, PD verified, Q-ID match). Curiosities: 1 myth + 3 facts + 1 legend, chips = NG ×2 + cartas ×2 + NG. Alternates noted for the pen: soup attack 2022, $39.9M 1987 record. Connections: Loving Vincent (obra; frame analysis flagged for Patrick's verification) + Vincent & Theo 1990 Altman (artista; the 1987 auction framing). Palette: 3 yellows + seed brown + signature blue (per NG's own description).

Open items unchanged: Caravaggio seed placeholders (editorial), push slot collision (ADR-0018), external ledger reconciliation (this file), van Gogh why_special, Avísame click-test. Next: Patrick's pen on girasoles → SQL load → publish; then la-habitación-de-arles.

**Girasoles loaded to `draft` then PUBLISHED** (same night). Load: `supabase/story-loads/girasoles.sql` applied via docker cp + psql -f (ON_ERROR_STOP; Loving Vincent film row correctly reused via not-exists guard). **Lesson encoded in that file's header: delete scope is per-artwork — an `artist_id`-wide delete would have destroyed noche-estrellada's Lust for Life connection (same artist, artist-level).** Draft-state verified before publishing: `published_at` NULL until the gate, palette/curiosities/connections/image/physical all counted, accents byte-perfect, three draft typos fixed pre-load (un flor→una flor, posesía→posesión, gavel→martillo) so doc = DB. Publish (Patrick's OK via question gate): `story_status='published'`, `published_at` 2026-10-03 20:47 UTC — second published Story. Verified live: `/obra/girasoles` 200 with all beats/curiosities rendering (content spot-checks hit), `/obra/las-meninas` still 404 (gate intact for unpublished). Dev server had died since the earlier session; restarted detached (log at `.tmp/devserver.log`), took ~9s. Frame analyses for Loving Vincent/Vincent & Theo remain flagged for Patrick's eye — publishing approved without blocking on that.

**La habitación drafted** (`docs/stories/la-habitacion-de-arles.md`, placeholder overwritten; NOT loaded to DB yet). Live-verified sources: Wikipedia Bedroom in Arles (3 versions F482/F484/F483; trapezoid room via Ramser plans/Dorn; Rhône flood → Chicago répetition; Orsay réduction for mother+Wil; Boch/Milliet wall portraits; Yellow House bombed 25 June 1944; Lichtenstein 1992; 2016 Chicago reunion); **carta 705** (16 oct 1888 — the full color inventory letter, «mirar el cuadro debe descansar la mente», revenge for enforced rest, Japanese-print flat tints, sketch differs from final painting); Commons `De_slaapkamer` Google Art Project scan (Q18713070 first version, PD, 30k px, featured). Curiosities: 1 myth (asylum-conflation myth busted by the dated letter) + 3 facts + 1 legend (discoloration: walls written violet, now blue — VGM video chip, **flagged: Patrick must watch or accept risk before that row loads**). Connections: Loving Vincent obra + At Eternity's Gate 2018 Schnabel artista (new film row; both frame analyses flagged for verification). Palette from carta 705's own color inventory. Physical instances ×3 — the ADR-0004 versions-collapse showcase. artic.edu unreachable (2× transport error); VGM collection pages + vangoghworldwide are JS SPAs (no fetchable content) — hence the video chip.

**La habitación loaded + PUBLISHED** (same night, full approval incl. curiosity 5's video chip — risk accepted by Patrick): `supabase/story-loads/la-habitacion-de-arles.sql` (draft loader; publish via guarded one-liner), verified then published `published_at` 2026-10-03 21:02 UTC — **third published Story**. Post-state: 6 film_connections total (Loving Vincent now obra-level on three artworks — the reusable-film model working), films catalog = Lust for Life / Loving Vincent / Vincent & Theo / At Eternity's Gate, physical_instances ×3 per artwork (versions-collapse showcase), accents byte-perfect. Live checks: `/obra/la-habitacion-de-arles` 200 with content hits (violeta pálido, trapezoidal, Ródano, descansar la mente, Orsay); artist-level connection correctly absent from obra page; girasoles 200, autorretrato-van-gogh 404 (gate intact). Phase 1 scoreboard: **3 of 10 published** (noche-estrellada, girasoles, la-habitación-de-arles), 7 drafted-next queue: autorretrato-van-gogh is the natural next (same artist, sources fresh in hand). Open: Caravaggio picks, van Gogh why_special, Avísame click-test, push slot collision (ADR-0018), las-dos-fridas non-PD image.

Session close (2026-10-03, late night): Patrick approved session + cleanup; `.tmp/gen-noche-reload.sql` deleted (the `\o`-method generator — if ever needed again, the recipe is documented in the DB-reset paragraph above; `supabase/story-loads/*.sql` are the canonical pattern). Supabase stack + dev server left running (log: `.tmp/devserver.log`). If the machine restarted before the next session, resume with: Docker Desktop → `supabase start` → `npm run dev` in `apps/dashboard`.

## Autorretrato session (2026-10-04) — PUBLISHED (Increment 8)

**Autorretrato (Van Gogh, Orsay) reviewed, loaded, and PUBLISHED — 4 of 10.** Editorial model ran end-to-end in one session: section-by-section review with Patrick (beats approved tal cual; curiosidades ×5 tal cual — chips stay carta 800 ×1 + Wikipedia ×4, the Walther p.72 reinforcement quote declined; both connections approved with frame-analysis flags standing per precedent). One pen-check surfaced pre-load («como parte de tranquilidad» in the Resumen) — Patrick ruled tal cual.

- **Structural decision (Patrick's, recorded here)**: the artist-level *At Eternity's Gate* connection created by la-habitación's load was **replaced** by the autorretrato-focused analysis — one row per film-artist pair keeps the future artist page clean. The schema permits duplicates (no unique constraint on film_id+artist_id); any future load touching an artist-level connection must decide replace-vs-coexist explicitly. Replaced text preserved in git history + `docs/stories/la-habitacion-de-arles.md`.
- **Load**: `supabase/story-loads/autorretrato-van-gogh.sql` via docker cp + psql -f — DELETE 1 (the replace), films guards fired (catalog still 4 rows), 9 inserts. Verified: draft state (published_at NULL), curiosities 1–5 typed+sourced, accents byte-perfect (ú/á checks), `/cuadro` 200 with content, `/obra` 404 (gate held). Published 16:44:58 UTC with guarded one-liner; `/obra/autorretrato-van-gogh` 200 with all sections rendering, `las-meninas` still 404, `girasoles` no regression.
- **Ops**: stack had auto-resumed with Docker Desktop (engine 29.8.1) — `supabase start` only confirmed + stopped 3 idle aux services (imgproxy/edge_runtime/pooler, normal). Dev server restarted detached (`.tmp/devserver.log`).

Open items unchanged: Caravaggio seed placeholders (editorial), push slot collision (ADR-0018), external ledger reconciliation (this file), van Gogh why_special, Avísame click-test, las-dos-fridas non-PD image. Frame-analysis verification passes now cover: Loving Vincent (×3 obras), Vincent & Theo, At Eternity's Gate (the replaced artist-level row).

## Batch session (2026-10-06/07) — ALL TEN PUBLISHED · PHASE 1 EXIT ACHIEVED (Increments 6-rider through 10)

Goal (Patrick): "do all the stories and publish them" — the remaining six, via a new batch model agreed at the gate: **one review pass** (all drafted + loaded to draft → single OK publishes all), replacing the per-story section-by-section review for this batch only. Editorial decisions taken by Patrick up front: (1) one review pass, not six; (2) las-dos-fridas loads **story-only, `rights_status = 'blocked'`, zero images** (ADR-0003 — his legal call); (3) **both Caravaggio picks confirmed as seeded** (resolves the standing seed-placeholder item). Drafting ran as two parallel research batches (3 agents each) against a shared context bundle (`.tmp/context/stories-batch/bundle.md` — the editorial rulebook: girasoles structure, ADR-0007/0014 honesty rules, live-today verification, per-story seed facts).

**Published 07/10 02:00 UTC, all six, guarded one-liners, verified live on `/obra/*` (content hits + no regression on the first four):**

- **la-lechera** — chip primario: **ficha del Rijksmuseum (SK-A-2344), fetchada en vivo**; curiosities: cámara-oscura myth (pincho de Liedtke), pentimenti del mapa/cesta, cristal roto, escalada de precios 1696→1908, brasero/Cupido/*melken* legend. Film: Tim's Vermeer (2013, Teller) **artista** (el film replica *La lección de música*, no esta tela — nivel honesto). Flag abierto: datación (seed c. 1658 / Met c. 1657–58 / ficha vigente Rijksmuseum **c. 1660**) — reflejado en el Resumen y version_note.
- **chica-con-arete-de-perla** — Mauritshuis **403** (muro anti-bot, dos URLs): chips = Wikipedia (en) + **npj Heritage Science 2019** (equipo del propio museo, OA — la ciencia del fondo verde/cortina y la firma «IVMeer»); ficha del museo anotada para re-verificación manual. Curiosities: tronie myth (no «la hija»), 2,30 fl de 1881, fondo-verde, perla-de-estaño (Icke), Griet-como-ficción legend. Film: Girl with a Pearl Earring (2003, Webber) **obra**.
- **las-meninas** — Prado **403** (dos variantes probadas): chips = Wikipedia es (destacado) + en (featured); ficha del Prado anotada como URL canónica humana. Curiosities: el-título-es-el-mito (inventario 1666 → 1843 Madrazo), espejo/Janson-Snyder/Foucault, radiografías de Garrido + incendio 1734, cadena Giordano→Manet→Picasso-58, cruz-de-Santiago legend (Palomino). **El «ataque de 1984 con ácido» fue DEBUNKED — no existió; 1984 fue la limpieza de Brealey** (queda como alternativa). Film: Alatriste (2006, Díaz Yanes) **artista** — Velázquez NO aparece en el reparto (cotejado); la conexión real son sus cuadros como reloj del film. Flag de medidas: 318×276 (en.wiki/Commons) vs 320,5×281,5 (es.wiki) — prevalece el first en el Resumen.
- **la-vocacion-de-san-mateo** — chips: Wikipedia (Calling + Contarelli) + **ficha oficial de la iglesia (saintlouis-rome.net), en vivo**. Curiosities: iglesia-escandalizada myth (contrato 23-7-1599, pagado julio 1600; los rechazos fueron Cobaert y el primer retablo 1602), mano-de-Adán invertida (Miguel Ángel), reloj-del-Jubileo, luz real de la capilla, quién-es-Mateo legend (Lavin vs Hass). Film: Caravaggio (1986, Jarman) **artista**. La datación cargada es 1599–1600 en todas partes; el P571=1609 erróneo de Wikidata se hereda incluso en la ficha estructurada de Commons del display — anotado en el draft y version_note.
- **canasta-de-frutas** — **ficha de la Ambrosiana en vivo** (inv. 151, donación 1618, 47×61); chips: Ambrosiana + es/it/en Wikipedia + Janick (Purdue, el inventario patológico por especie). Curiosities: bagatela→acta-de-fundación myth (Giustiniani), fruta-enferma con diagnóstico, codicillo de Borromeo 1607, tela-de-segunda-mano + radiografías vs Longhi-1951, memento-mori legend. **CERO film connections, deliberado**: la fila Jarman×Caravaggio la aporta la carga de la-vocacion (una fila por pareja); nada vincula esta cesta en pantalla — documentado como bandera, no fallo. **Caídas por no verificar**: cita de Bellori (Vite 1672) y anécdota de Zuccari («bagattella») — viven solo en fuentes primarias no fetcheables hoy. Duda Brera resuelta: Ambrosiana (la Cena in Emmaus es la de Brera).
- **las-dos-fridas** — chips: Wikipedia en/es + fr + PBS/WETA + mam.inba.gob.mx (acervo oficial). Curiosities: Frida-surrealista myth (Breton la colgó; ella lo destapó: «nunca pinté mis sueños»), lección-de-anatomía, primer gran formato, INBA-1947/MAM-1966, dos-sangres/amiga-imaginaria legend. Film: Frida (2002, Taymor) **obra** (el artículo del film lista el cuadro entre los recreados; el proyecto rival se titulaba The Two Fridas). **Derechos: `blocked`, story-only, CERO image_assets** (ADR-0003; decisión de Patrick 2026-10-06); paleta = muestreo documental (5 hexes con base citada), no fotométrico — flag para el ojo de Patrick. Caída: «expuesta en París 1939» — FALSO (Renou et Colle fue marzo 1939, antes de que el cuadro existiera).

**Post-state (verified):** 10/10 published; films catalog = 9 (+Tim's Vermeer, +Girl with a Pearl Earring, +Alatriste, +Caravaggio, +Frida — todos con guard de no-duplicados); film_connections = 12; curiosities = 50 (10×5, todas 1 myth + 3 fact + 1 legend); physical_instances = 12; image_assets = 9 (fridas sin imagen, por derechos); accents byte-perfect (checks U&/chr); `/cuadro/*` 200 ×6 con contenido, `/obra/*` 200 ×10 sin regresión. Commit 702ad85 (drafts+loads) + cierre.

**Ops:** máquina había reiniciado → resume playbook (Docker Desktop auto-arrastró el stack; dev server relanzado detached, log `.tmp/devserver.log`). Cargas ×6 vía docker cp + psql -f ON_ERROR_STOP, todos COMMIT a la primera.

**Next steps (updated queue — reorder is Patrick's call):**
1. **Phase 2 gate OPEN (ADR-0012)**: 10-slice published → `apps/mobile/` scaffold (Expo, Android-first); ADR-0019 (vision cost) y ADR-0018 (push ceiling) deciden at build time.
2. **Standing editorial items**: `why_special` paragraphs ×5 artistas (van Gogh, Vermeer, Velázquez, Caravaggio, Kahlo — ADR-0010; las páginas de artista ahora tienen material propio esperándolas); Avísame click-test (manual, browser, any `/obra/*`); frame-analysis verification passes — ahora 9 films: Loving Vincent (×4 obras), Lust for Life, Vincent & Theo, At Eternity's Gate, Tim's Vermeer, Girl with a Pearl Earring, Alatriste, Caravaggio, Frida (Patrick's eye contra los films).
3. **Re-verificación manual pendiente**: fichas del Mauritshuis (403) y del Prado (403) — datos confirmados por vías alternas, pero la cita directa queda pendiente para cuando el fetcher pase el muro o se haga a mano.
4. **Correcciones menores flaggeadas** (no bloquean nada publicado): datación canónica de la-lechera en el seed (c. 1658 vs c. 1660); medidas de las-meninas si se citan en app.
5. Carried unchanged: push slot collision (ADR-0018), external ledger reconciliation (this file).

## Phase 2 kickoff session (2026-10-08) — `apps/mobile/` scaffold + reading surface (Increment 11)

Gate: ADR-0012 Phase 2 open since 10/10 published. Patrick picked the mobile scaffold as the first Phase 2 move; **self-contained structure (no root workspaces)** his call at the gate — each app keeps its own install, dashboard untouched.

- **Scaffold**: Expo SDK 57 (default template = TypeScript + Expo Router, `src/app/`; Node 24 fine, Watchman obsolete since SDK 56). `@supabase/supabase-js` + `@react-native-async-storage/async-storage` via `npx expo install`. Template demo cruft removed (demo tabs/explore/screens, LICENSE, reset-project). `app.json`: "Destapando el Arte", `com.destapandoelarte.app`, scheme `destapandoelarte`, light-only, neutral splash.
- **Data layer mirrors dashboard**: `src/lib/types.ts` is a copy of the migration contract (both change in the same commit — no drift); lazy-singleton client but **anon/publishable key only** (RLS-respecting; the secret key never ships in a binary); `artworks.ts` reads are published-only — the query-side public-truth gate mirroring `/obra`.
- **Screens**: Catálogo (published list, palette stripes) + Historia `[slug]` — same section order and labels as web `/obra` (¿Qué es? → ¿Por qué importa? → Curiosidades (first 3 in reading order; each a collapsed-by-default row that opens to text + fuente) → El cine → La historia completa → episodio; badges dato/mito destapado/leyenda), "Obra no encontrada" gate for anything unpublished. Fuente/escena links via expo-web-browser. **No images anywhere yet** — parity with the web surface; palette theming covers las-dos-fridas (story-only, ADR-0003). **Avísame NOT in-app**: writes have no anon policies by design (ADR — server-side writes); needs a server route, deferred.
- **Verified**: tsc + expo lint clean (one approved fix: `react-hooks/set-state-in-effect` → `.then/.catch` + cancelled flag, which also fixed an unmount race), expo-doctor 21/21, dev server boots (Metro :8081, left running, log `.tmp/mobile-devserver.log`), and a **live REST check with the publishable key: 10 published visible / 0 unpublished** — the RLS public surface works exactly as the app will consume it.
- **Patrick's manual step pending**: create `apps/mobile/.env` by hand — `EXPO_PUBLIC_SUPABASE_URL` (`http://10.0.2.2:54321` for emulator, `http://127.0.0.1:54321` for web testing) + `EXPO_PUBLIC_SUPABASE_ANON_KEY` (from `supabase status`), then restart `npx expo start` (EXPO_PUBLIC_ vars inline at bundle time). Until then the app shows the Spanish SetupNotice — expected first-run state. Root `.gitignore` (`.env*`) already covers the new file.
- **External docs cached**: `.tmp/external-context/expo/` (SDK 57: Node 22.13+ min, create-expo-app now generates AGENTS.md, FCM v1-only for push, EAS free tier 15+15 builds/mo → Play internal-track closed beta fits the Phase 2 exit).

**Next steps (queue — reorder is Patrick's call):**

1. **Patrick**: hand-create `apps/mobile/.env` → first real-data run (web or emulator), then the deferred **code review** of the scaffold (his call for next session).
2. Next mobile increments: Avísame server route (dashboard route handler or Edge Function — schema's `push_token` column awaits), obra del día (deterministic algorithm or new migration — schema rule: table ↔ glossary term + ADR citation), push sender (ADR-0018 open decision), EAS project + Play internal track.
3. Standing editorial items unchanged: `why_special` ×5, Avísame click-test (web), frame-analysis passes (9 films).
4. Re-verification manual pendiente: Mauritshuis + Prado fichas (403).
5. Carried: push slot collision (ADR-0018), external ledger reconciliation (this file).

## Mobile UI session (2026-10-08, evening) — ADR-0020 art-first reading surface BUILT (Increment 12)

Grill session → decisions on disk: **ADR-0020** (reading surface is art-first and adaptive: hero + scroll-to-reveal, light/dark with artwork-palette accents, Expo first-party modules only — no UI kit, kits fight the per-artwork recoloring; zoom transition deferred: alpha, iOS 18+, documented ~1s latency) + **GLOSSARY Hero** (with the story-only gradient fallback as the rule). Platform facts verified live against SDK 57 docs: `@expo/ui` is no longer SwiftUI-only (Jetpack Compose + Universal since SDK 56, "production-ready"); `expo-glass-effect` is iOS-26-only — **kept deliberately**: Patrick tests on iPhone, and the collapsing glass header is its showcase use (plain themed fallback elsewhere).

**The build (13 files):** `lib/theme.ts` (light/dark zinc tokens + `pickAccent` pure fn — most-saturated non-extreme palette color), `lib/image-url.ts` (**image_assets.source_url stores the Commons file PAGE; `Special:FilePath?width=` redirect renders it — verified live: 200, image/jpeg, 618 KB thumb, never the ~30k-px original**), `components/hero.tsx` (gradient base is loading placeholder AND the permanent story-only hero), `components/story-header.tsx` (glass animated via `glassEffectStyle` regular↔none — never opacity, that kills the effect per docs), `components/artwork-thumb.tsx`; `[slug].tsx` rewritten (62% hero, half-speed parallax, credit line per ADR-0016, StatusBar flips when header covers it), `index.tsx` art-first rows, `_layout` (Fraunces 600 + Inter, splash hold, SafeAreaProvider), `app.json` → `userInterfaceStyle: automatic`; `ImageAsset` added to **both** types copies (same-commit no-drift rule held).

- **Patrick created `apps/mobile/.env`** (was the kickoff session's pending manual step) — .env files stay ignored, never committed.
- **Validation:** tsc + expo lint exit 0; live REST with publishable key: 10 published, 9 with one display asset, **las-dos-fridas assets=0** (gradient-fallback specimen confirmed at the data layer); Metro cold-restarted (--clear, new deps) and entry + web + **route chunks** all 200 — **SDK 57 lesson: Expo Router serves routes as async chunks in dev, so the entry bundle contains no app code; probe route chunks (`/src/app/index.bundle?platform=ios…`), not the entry**.
- **Ops:** Docker Desktop + stack auto-resumed after machine restart (`supabase start` stopped 3 idle aux services, normal); Metro detached at `:8081` (log `.tmp/mobile-devserver.log`). Supabase CLI 2.120 available (2.118 installed, not urgent).
- **Known v1 limits (deliberate):** curiosity badges keep light-mode pastels in dark; `PaletteStripe` unused (file kept — delete-or-reuse is Patrick's call at review); fonts load at runtime via `useFonts` — switch to the expo-font config plugin when a development build arrives.
- **Pending:** Patrick's on-device pass (Expo Go, cold cache — first load slower): dark mode toggle, fridas gradient vs image heroes, glass header on iOS 26.

Next steps: kickoff queue unchanged (scaffold review now covers this UI too; Avísame server route, obra del día, EAS + Play internal track; standing editorial items; Mauritshuis/Prado re-verification; push slot collision; external ledger).

## Imágenes editor session (2026-10-15) — Tablero image management, stage 1 URL-based (Increment 15)

Origin: Patrick's question — "are these placeholders? can I upload images in the dashboard?" Answers on record: **no placeholders** (9/10 display rows are verified-PD Commons scans hotlinked via `Special:FilePath?width=` — mobile renders them; web `/obra` shows no images at all), **las-dos-fridas = zero images by ADR-0003** (gradient hero on mobile), and **no upload path existed** — images entered via SQL story-loads only, consistent with the hotlink-not-host model (ADR-0008).

**Two-stage plan agreed at the gate:** stage 1 = URL-based editor in the Tablero (canon-consistent, no infra) — BUILT this session; stage 2 = true upload via Supabase Storage + `storage_path` column migration (ADR-0008 rider, precedence uploaded→Commons→gradient) — **parked until pre-launch**, where its real justification lives (Wikimedia `Special:FilePath` is a redirect, not an SLA CDN; owning the bytes is reliability, not rights — the corpus is PD by ADR-0002).

**The build (5 files):** `lib/image-url.ts` — editor-strict twin of mobile's transform (`null` on non-Commons URLs, never a raw render: a mis-pasted URL must never load a ~30k-px GAP scan; the mobile copy stays fallback-permissive — different contracts, documented on both sides); `artworks.ts` — `imagesOf()` + `images` in the story bundle (display first); `actions.ts` — `saveImage`/`removeImage` with the Commons file-page pattern validated at the boundary and **mandatory credit (ADR-0016)**; `images-editor.tsx` — Card with live preview, reference count vs the ≥3 indexing floor (ADR-0005), ADR-0003 story-only Alert replacing the form on blocked obras; wired into `/cuadro` **before BeatsForm** (enrichment precedes drafting in the pipeline).

**Decisions encoded:** display = **replace-on-save** (the story-loads' own delete+insert model — one face per obra); reference = append; blocked obras refuse inserts of *any* kind at the action — deliberately stricter than the DB, whose `image_assets_story_only` trigger only guards `reference` kind (gap noted here); the reference-floor trigger's Spanish error surfaces verbatim from the action.

**Validation:** lint + `next build` green; SSR smoke with the stack resumed cold (Docker → `supabase start` → dev server): `/cuadro/noche-estrellada` 200 with preview transform + Google Art Project credit, `/cuadro/las-dos-fridas` 200 with the blocked notice and form hidden, `/obra/noche-estrellada` 200 (no regression). **Write path (guardar/quitar) not click-tested** — same standing convention as the Avísame click-test; dev server was left running for Patrick's pass.

**Ledger note:** Increments 13–14 (mobile refactor `6f5e323`, Tablero UI `ea8b5c1`) were committed without CANON session records — their commit messages stand as the record; numbering continues from them.

**Next steps (queue — reorder is Patrick's call):**

1. **Code review — Patrick's explicit pick for next session** (this increment; the standing mobile-scaffold review can ride the same pass).
2. Stage 2 when pre-launch: Storage bucket + `storage_path` migration (ADR-0008 rider) + upload control in the same Card.
3. Kickoff queue unchanged: Avísame server route, obra del día, push sender (ADR-0018), EAS + Play internal track.
4. Standing editorial items unchanged: `why_special` ×5, Avísame click-test (web), frame-analysis passes (9 films).
5. Carried: Mauritshuis/Prado re-verification (403), push slot collision (ADR-0018), external ledger reconciliation.

## Two-axis review session (2026-10-20) — Descubre wall review fixes (Increment 19)

Origin: two-axis code review (Standards + Spec, parallel sub-agents) of the Descubre wall commit (`08b512f`). Ledger: increments 16–18 (16: tabs `f12c3f3`; 17: their review fixes `247b805`; 18: the wall `08b512f`) were committed without CANON records — their commit messages stand as the record, 13–14 precedent; numbering continues from them.

**Fixed this session (`635431e`, pushed to `origin/feature-homepage`):** shared `ArtworkSurface` component — the gradient-base + image-overlay model extracted from hero/thumb/wall-card (ADR-0020's visual model, one component, not copy-paste); `apertura-card` → `WallCard` (GLOSSARY: the Apertura is the opening pick; the card renders the whole wall); caption back to title/artist only (year was scope creep); `index.tsx` simplified to the rotated wall resolved in the fetch chain (`splitWall`/`CatalogPick`/`pickIndex` deleted, `Math.random` stays out of render); empty catalog gets a Spanish empty state instead of a silent blank screen; **ADR-0020 amended** (2026-10-20: the Catálogo is the full-bleed wall, "thumbnails" wording superseded); stray UTF-8 BOM stripped from GLOSSARY line 1. lint+tsc green.

**Decision (Patrick, this session): no image credits on the Descubre wall.** Credit stays at the reading surface — one tap away (`heroCredit` on Historia), thumbs already credit-free, corpus is PD (ADR-0002), per-card lines would fight ADR-0020's wall-of-paintings signature. **Gap found while deciding:** ADR-0016 is *install* attribution, not image credit — image attribution has no ADR at all, and six code refs cite the wrong one (mobile `artworks.ts` ×2; dashboard `actions.ts` ×2 incl. the user-facing error string; `images-editor.tsx` ×2).

**Next steps (queue — reorder is Patrick's call):**

1. Write **ADR-0023: "Image credit lives at the reading surface"** (PD corpus ADR-0002, hotlink-not-host ADR-0008, credit mandatory at the Tablero editor, rendered on Historia; browse surfaces — Descubre wall, thumbs — stay clean); repoint the six stale ADR-0016 citations to it.
2. Manual smoke test in Expo Go (cold cache): wall scroll, cold-start Apertura re-pick, story-only gradient card (las-dos-fridas), floating Descubre title over images, empty state, tabs + obra round-trip.
3. `/setup-matt-pocock-skills` — the issue tracker (`docs/agents/issue-tracker.md`) is still missing; reviews currently fall back to commit-message specs.
4. Carried queues unchanged: kickoff queue (Avísame server route, obra del día, push sender, EAS + Play internal track), standing editorial items, Mauritshuis/Prado re-verification, push slot collision (ADR-0018), external ledger.

## Ciudades session (2026-11-11) — ADR-0024 + full feature BUILT (Increment 20)

Grill session → decisions on disk: **ADR-0024** (Ciudades is a hand-created editorial entity, mobile-only v1, creation = listing gate; rejected city facts on ADR-0007/0014 honesty grounds, rejected pure-derived view on the Casa Azul case; Modo Museo stays separate — same `physical_instances` spine, different altitude) + **GLOSSARY «Las Ciudades»** (Ciudad, Lugar, Ciudades (section)). Patrick stripped his own "history facts" idea mid-grill when the Banksy sourcing problem surfaced — the ADR records the rejection.

**The build (spine + parallel delegation):** migration `20261111120000_cities.sql` (cities + city_places, public-read RLS, constraints cite ADR-0024, glossary mapping in comments); seed `supabase/story-loads/ciudades.sql` (nueva-york pos 1, ciudad-de-mexico pos 2, 8 Lugares total, not-exists guards — idempotency proven by re-run; **loaded via docker cp + psql -f**, byte-verified 16 chars/17 bytes; a false accent alarm came from testing ó against *México* — the hex dump settled it, é is correct); both types.ts copies gained `City`/`CityPlace`/`PhysicalInstance` in the same commit (no-drift). Dashboard + mobile built by two parallel CoderAgents off a shared bundle (`.tmp/sessions/2026-11-11-ciudades-feature/context.md`): Tablero `/ciudades` list + city editor (CityForm, PlacesEditor CRUD, «Obras aquí» derived card, nav section, actions `saveCity`/`savePlace`/`removePlace`/`removeCity`); mobile 5th tab (Ciudades between Artistas and Cine, Ionicons `business`), `(tabs)/ciudades.tsx`, `ciudad/[slug].tsx` at root Stack, honest Spanish empty states.

**Validation lessons (both agents' sandboxes denied shell — orchestrator ran the battery):**
- *Untyped supabase client + `!inner`:* the dashboard's untyped `db()` cannot parse `!inner` out of a select string, so inference stays array-shaped and tsc rejects object casts even when runtime is right. **House pattern going forward: query from the parents side** (`artworks` + `physical_instances!inner(city)` + `.eq('physical_instances.city', …)`) so one-to-many arrays make type and runtime agree with no cast bridge — dashboard `lib/cities.ts` rewritten to it, mirroring the mobile agent's pattern. Many-to-one embeds (artworks→artists) DO return objects at runtime, which is why the existing catalog pattern always worked.
- *Typed routes:* stale `.expo/types` after adding routes — `npx expo customize tsconfig.json` regenerates (documented no-dev-server path).
- **SDK correction:** mobile `package.json` says `expo ^58.0.22`, not SDK 57 as older session records claim — agents verified against v58 docs per AGENTS.md.

**Final state:** dashboard lint + tsc + `next build` green (`/ciudades/[slug]` in the route manifest); mobile expo lint + tsc green; SSR smoke on the live stack: `/ciudades` 200 with both cities, `/ciudades/nueva-york` 200 (MoMA + Metropolitan as Lugares, noche-estrellada derived), `/ciudades/ciudad-de-mexico` 200 (MAM Lugares + Casa Azul/Munal/Bellas Artes, las-dos-fridas derived). Dev server left running.

**Next steps (queue — reorder is Patrick's call):**
1. **Patrick's passes (standing convention):** Tablero write path (saveCity/savePlace/removeCity) never click-tested; mobile Expo Go smoke — 5 tabs, city list → detail → obra round-trip.
2. `supabase db push` for the new migration when the remote project lands (same pending state as the curiosity-title migrations).
3. Carried queues unchanged: kickoff queue (Avísame server route, obra del día, push sender, EAS + Play internal track), why_special ×5, Avísame click-test, frame-analysis passes, Mauritshuis/Prado re-verification, push slot collision (ADR-0018), external ledger.

## Remote push session (2026-11-14) — schema synced to cloud (Increment 22)

The standing `supabase db push` pending item CLOSED (the CANON §Ciudades queue item and the handoff doc's PENDING note both flipped). Ledger note: Increment 21 (city picture plumbing, commit `864633d`) landed without a CANON record — its commit message stands as the record, 13–14 precedent.

**Cloud project created and linked by Patrick** (the human steps: `supabase login` browser auth, then `supabase link` with the DB password into the OS keyring): org «destapando-arte» (`mqzrrwetbdnjfbwfglto`), project ref `bzzavpaqsrpuuyolxhbx`, West US, created 2026-11-14 11:55 UTC. Two CLI gotchas cost a detour and are recorded so they don't recur: (1) CLI 2.118's `projects list` NAME column showed "Ace340's Project" for the new project while `orgs list` proved `mqzrrwet…` is the ORG id — we linked the org id first and got a fast 404 ("Authorization failed for the access token and project ref pair"); the dashboard Project URL (`https://bzzavpaqsrpuuyolxhbx.supabase.co`) is the authoritative ref source. (2) The same 404 is also what a freshly-created, still-provisioning project returns — wait for the dashboard to show Active before linking.

**The push:** `supabase db push --dry-run` → `db push` applied all 7 migrations to the virgin remote (`init_schema` → `city_image`, incl. the ADR-enforcement triggers); `migration list` verified local/remote in sync. **Schema only, Patrick's explicit call** — remote tables are EMPTY: `seed.sql`, `supabase/story-loads/*`, and the two city picture links (entered via the Tablero against the local stack) did NOT travel. `db push` never copies data.

Ops: CLI 2.118.0 (v3.1.0 available, not urgent); verified v2.118 CLI docs cached at `.tmp/external-context/supabase-cli/` (ExternalScout — real files + manifest this time, answering the standing caveat about false cache claims).

**Next steps (queue — reorder is Patrick's call):**
1. **Data-sync decision for the remote** — city pictures + all content are currently local-only; required before any deployed app points at the cloud. Options: dump/restore, idempotent sync SQL, or re-entry.
2. `cities.story` build (handoff doc item 2) — unchanged, next build work.
3. Carried queues unchanged: kickoff queue (Avísame server route, obra del día, push sender, EAS + Play internal track), why_special ×5, Avísame click-test, frame-analysis passes, Mauritshuis/Prado re-verification, push slot collision (ADR-0018), external ledger.

## Android build kickoff session (2026-11-21) — EAS Prepared, data-sync BLOCKED by paused project (uncommitted work-in-progress)

Goal: first Android build of `apps/mobile/`. Decisions taken at the gate (Patrick): **preview APK first** (production AAB follows for Play later) and **sync data to the cloud project BEFORE building** (the standing queue item). Machine facts: no Android SDK/Studio installed → local `expo run:android` not possible; **EAS cloud build is the path** (also the canon queue item). Docker engine was down post-restart; restarted per the standing playbook.

**Done this session:**
- `apps/mobile/eas.json` written (uncommitted): `cli.appVersionSource: "remote"`; profiles `development` (dev client, internal), `preview` (`distribution: internal` + `android.buildType: apk` = signed release APK), `production` (`autoIncrement: true`, AAB default), `submit.production`. `android.package` already in app.json; versionCode remote-managed (auto-inits at 1 on first build). **CNG respected — no `android/` dir created.**
- EAS docs cached at `.tmp/external-context/expo-eas/` (ExternalScout, authoritative, Nov 2026): EAS uploads a **git tarball**, so gitignored `apps/mobile/.env` (local `10.0.2.2` URLs) can NEVER be inlined into a cloud binary; EXPO_PUBLIC_ vars go in via `eas env:push`/`eas env:set` wired through the profile (default env for an internal-distribution profile = `preview`); internal-distribution forces APK; keystore auto-generated first build (never commit credentials, never hand-roll `credentials.json`); run all EAS CLI from `apps/mobile/` as `npx eas-cli@latest`.
- expo-doctor: 19/20 — three patch bumps pending: `npx expo install --fix` for `expo ~58.0.26`, `expo-router ~58.0.32`, `expo-web-browser ~58.1.0` (then lint + tsc).
- **Data sync fully prepared, not applied**: local stack verified (counts = Increment-22 post-state: artists 5, artworks 10/10 published, curiosities 50, film_connections 12, image_assets 9, physical_instances 12, films 9, cities 2 incl. image_url+story, city_places 8). Dump at `.tmp/remote-sync-dump.sql` (`db dump --local --data-only --schema public`, 88.1 KB) + transactional wrapper at `.tmp/remote-sync-restore.sql` (`BEGIN; … COMMIT;`, byte-safe UTF-8 no-BOM write — accent discipline held). pg_dump circular-FK warning (artists↔artworks) is handled: dump leads with `SET session_replication_role = replica;` and `artists.sello_artwork_id` is NULL on all 5 rows.

**Blocker discovered:** cloud project `bzzavpaqsrpuuyolxhbx` shows **status INACTIVE** — Supabase **paused** it (free tier, exactly ~1 week of inactivity since creation 2026-11-14). Control plane fine (`whoami` ok, `projects list` ok), but data plane is down, so SQL execution times out ("Failed to create login role: connection timeout"). CLI 2.118 has **no restore subcommand**. Patrick clicked dashboard Restore ~2026-11-21; dashboard showed "Restoring" but `projects list` still reported **INACTIVE for 25+ minutes** — state at session close: **restore outcome unknown, project believed still inactive**. (The `supabase db query --linked` Management-API path needs NO DB password — only the keyring token.)

**Resume sequence for the next session:**
1. `supabase projects list --output json` → check status. If INACTIVE: re-restore in the dashboard (https://supabase.com/dashboard/project/bzzavpaqsrpuuyolxhbx); if restore keeps failing, the free-tier pause may have billing-verification friction — resolve in dashboard.
2. `supabase db query --linked --file .tmp\remote-sync-restore.sql` (from repo root). If `SET session_replication_role = replica;` is rejected by the cloud role, strip it and retry (FK-safe without it). Then verify remote counts mirror local + REST publishable surface shows 10 published (anon key via `supabase projects api-keys --project-ref …`).
3. `npx expo install --fix` in `apps/mobile` + `npx expo lint` + `npx tsc --noEmit` + expo-doctor green.
4. Patrick (human): `npx eas-cli@latest login` (browser auth; deferred to next session).
5. `eas init` in `apps/mobile` (writes `extra.eas.projectId` + `owner` into app.json).
6. Env wiring: `eas env:push preview` with a temp env file **NOT named `.env.local`** (that would override local dev `.env` per the dotenv cascade) — `EXPO_PUBLIC_SUPABASE_URL=https://bzzavpaqsrpuuyolxhbx.supabase.co` + the cloud anon/publishable key (anon never secret; never the service key).
7. `eas build -p android --profile preview` → APK link for Patrick's phone; optional `eas build:inspect` to double-check nothing env-ish leaked into the archive.

Patrick's manual steps remaining: eas login only. Standing items unchanged: Avísame click-test, why_special ×5, frame-analysis passes, Mauritshuis/Prado re-verification, push slot collision (ADR-0018), external ledger.

## Android build session (2026-11-23) — FIRST APK BUILT · resume sequence 1–7 completed

Goal: the first Android build of `apps/mobile/`. The 2026-11-21 kickoff resume sequence ran end-to-end in one session. **APK delivered:** build `e9466508-01cd-4072-8b30-410a7a425724` (~21 min, NORMAL_PLUS queue), `com.destapandoelarte.app` v0.1.0 build 1, profile `preview`, internal distribution — https://expo.dev/accounts/juan182/projects/destapandoelarte/builds/e9466508-01cd-4072-8b30-410a7a425724 (artifact link in EAS dashboard).

- **Cloud unblocked (steps 1–2)**: project was still INACTIVE 2 days after the 2026-11-21 restore attempt — Patrick re-triggered the dashboard restore; status went INACTIVE → COMING_UP (2026-11-23 19:07 local) → **ACTIVE_HEALTHY**. CLI lesson: the healthy status string is `ACTIVE_HEALTHY`, not `ACTIVE` — exact-string equality checks can miss it. Then two standing items CLOSED: (a) one migration was unapplied remotely (`20261114120000_city_story.sql`, the `cities.story` column — created one day after the 2026-11-14 `db push`; that's why the prepared dump's `INSERT INTO cities … story` failed with 42703) → `db push` applied it; (b) `.tmp/remote-sync-restore.sql` via `supabase db query --linked --file` then committed cleanly. Verified: remote counts mirror local exactly (artists 5 · artworks 10/10 published · curiosities 50 · films 9 · film_connections 12 · image_assets 9 · physical_instances 12 · cities 2 · city_places 8), and the REST publishable surface shows 10 published / 0 unpublished (`sb_publishable_56CAs…` key).
- **Mobile prep (step 3)**: `npx expo install --fix` landed the three pending patch bumps (expo ~58.0.26, expo-router ~58.0.32, expo-web-browser ~58.1.0); lint exit 0, tsc exit 0, **expo-doctor 20/20**.
- **EAS chain (steps 4–7)**: Patrick logged in (`juan182` / acevedojf2@gmail.com, eas-cli 27.11.0); `eas init` created/link `@juan182/destapandoelarte` — projectId `97e7cdce-72cb-4466-8b01-f5866b8b7f1f`, app.json gained `extra.eas.projectId` + `owner`. Env wiring used `eas env:set` ×2 instead of the planned `env:push` file — **agents are rule-blocked from `**/*.env*`** (the write tool denied the temp file; env:set with `--value` is the documented create path and needs no env file at all): `EXPO_PUBLIC_SUPABASE_URL` + publishable anon key, visibility plaintext, environment preview. Build submitted with `--no-wait`; EAS auto-generated the Android keystore in the cloud, initialized versionCode at 1, and confirmed both EXPO_PUBLIC_ vars loaded from the preview env in its pre-build log.
- **Tarball lesson (this session's commit 2de82b8)**: EAS uploads a git tarball of **tracked files with working-tree contents; untracked files are excluded** — an untracked `eas.json` would have made the cloud build fail at profile resolution. So `eas.json` + app.json were focused-committed before submit; package.json/package-lock.json dep-fix content rides along as tracked-modified (their own commit pending). Polling lesson: `npx eas-cli` prints npm warnings to stdout ahead of the JSON — defensive-parse from the first `[`.
- **Ops facts**: Docker engine was down post-restart; resumed per playbook (per-user Docker Desktop exe → engine 29.8.1 → `supabase start` confirmed, stopped the 3 idle aux services). 10 core containers up; **`supabase_vector` restart-loops** (its docker_logs source gets ConnectionRefused reaching the Docker socket and exits) — analytics log shipper only, no impact on API/DB/Studio; flagged, not fixed.

Open items: package.json/package-lock.json + this CANON record uncommitted (wrap commit pending Patrick's OK); Patrick's APK install test (sideload, internal distribution); standing items unchanged (Avísame click-test, why_special ×5, frame-analysis passes ×9 films, Mauritshuis/Prado re-verification, push slot collision ADR-0018, external ledger); next build milestone: production AAB + Play internal track (ADR-0012 exit).

## Estilos session (2026-11-26) — Movement → Estilo rename + Descubre strip + Tablero dropdown BUILT

Grill session (grill-with-docs + domain-modeling) → decisions on disk: **ADR-0025** (the taxonomy glossary-termed Movement renames to **Estilo** — «Estilos» to users, style in code; artist-many / obra-one: `movements` → `styles`, `artist_movements` → `artist_styles`, `film_connections.movement_id` → `style_id`, `artworks` gains a nullable `style_id`; rejected artist-derived obra classification, an artwork_styles join table, and a UI-strings-only rename) + **GLOSSARY Estilo** (the Lesson and Film connection definitions follow). Branch `style-feature` — **uncommitted, Patrick's OK pending at session close**.

**The build (mirroring across all three layers, types no-drift held):** migration `20261126120000_estilos.sql` (renames + constraint/policy renames so the schema reads the canon it enforces; `artworks.style_id` + index; `styles.wikidata_id` for import provenance — seeds are 9 Spanish placeholder styles, slug+name only, wikidata ids NULL per the never-fabricated rule); Tablero `saveStyle` action + `style-form.tsx` (NativeSelect, blank = «Sin clasificar») wired into `/cuadro/[slug]` after StatusStepper; mobile `lib/styles.ts` (strip chips = ADR-0023 derivation — the style's first published obra with a display image by title order, gradient-only chip when none; `bundle()` special-cases the `sin-clasificar` pseudo-slug, not a style row), `style-strip.tsx` (horizontal chips after the third wall card, inline — scrolls away, never sticky), `index.tsx` wall becomes a flat union list (artwork ×3 → strip → rest, Apertura random unchanged, `Math.random` stays in the fetch chain), `estilo/[slug].tsx` browse list (ciudad-screen shape; «Sin clasificar» routes there dev-time and retires at full coverage — placeholder, not a permanent type).

**Validation:** mobile expo lint + tsc green; dashboard lint + `next build` green (route manifest unchanged). **Migration applied to BOTH databases (2026-11-26)**: local via `supabase migration up`, remote via `db push` (status checked `ACTIVE_HEALTHY` first — lesson standing); verified identical both sides: styles_total=9 (seeds), `style_id` present on artworks + film_connections, `artworks_style_id_idx` live, zero legacy `movements`/`artist_movements` tables, data intact (10 artworks, 10 published), `migration list` local/remote in sync.

**Next steps (queue — reorder is Patrick's call):**
**Same-day expansion** (Patrick's 13-entry style vocabulary): `styles` gained `description` + four new entries (Neoclasicismo, Pop Art, Minimalismo, Arte conceptual) via migration `20261126130000_estilos_vocabulario.sql` — one upsert over all 13, ids stable; applied local + remote, verified 13/13 both sides, descriptions read back intact incl. accents. Tablero's Estilo dropdown now renders native `<optgroup>` under Patrick's three headings (a slug→group constant in `style-picker.tsx`, with an «Otros» fallback group — grouping is never a DB column, the genre field stays off the table, ADR-0025 addendum) plus a client help line that echoes the chosen style's description (native options render name text only — a JS select widget would silently drop the server-action value, so the island leaves the select native). Types mirrored both apps same-commit.

1. Classify the published obras in the Tablero's Estilo dropdown (the write path needs the convention click-test; the strip's chips stay gradient-only until obras carry styles).
2. Mobile Expo Go smoke: strip after the third card, chip tap → browse list → obra round-trip, «Sin clasificar» honest empty state.
3. Carried queues unchanged: kickoff queue (Avísame server route, obra del día, push sender, EAS + Play internal track), why_special ×5, Avísame click-test, frame-analysis passes, Mauritshuis/Prado re-verification, push slot collision (ADR-0018), external ledger.

## Two-axis review session (2026-11-26) — style-feature reviewed, five fixes landed

Standard two-axis review (Standards + Spec, parallel sub-agents) of the whole branch (`ab7dd33...HEAD`, fdf7c24→6d69af3). Standards axis: **0 hard violations** — no-drift types, ADR-0009 Spanish copy, never-fabricate NULL Q-ids, pure-taxonomy derived views, and dead-code hygiene all verified; 5 judgement calls. Spec axis: 4 findings — one real breakage, one scope item, one disclosed cross-effect, one ADR-vs-code divergence. Patrick approved all five fixes.

**The fixes (this commit's content):**
- **Story-loads follow the rename (the breakage)**: the nine `supabase/story-loads/*.sql` `film_connections` INSERT column lists renamed `movement_id` → `style_id` (all `movement_id` values were `null`, behavior unchanged; any re-run after `20261126120000_estilos.sql` previously failed on the dropped column). Lesson: the migration's "zero legacy tables" check covered tables, not the story-load scripts.
- **ADR-0025 second addendum**: ¶3's chip fallback amended to the shipped code — bare palette gradient, **no monogram** when a style has no representative obra (a monogram would lie about art that isn't there — the ADR-0008 honesty model); `styles.wikidata_id` accepted on record for import provenance (nullable, NULL until a verified Q-id, no consumer yet). Reconciles both axes' findings without new product decisions.
- **`style-form.tsx` comment un-inverted**: StyleForm is the server shell, StylePicker the client island inside the card.
- **Mobile dedup**: `CATALOG_SELECT` exported from `lib/artworks.ts` as the one CatalogRow-shaped select source; `bundle()`'s two branches share one `publishedObras()` helper (the EMBED const and its doubled select are gone).
- **`saveStyle` Spanish FK error**: non-empty style ids are boundary-validated against `styles` (saveArtist/saveCity pattern) with a full Spanish error; the schema FK stays as the forged-post backstop.

Deliberately not changed: the Spanish `estilos` identifier in `/cuadro/[slug]` (route-level Spanish naming is deliberate per ADR-0009 practice), and the NativeSelect dark-mode fix's effect on StatusStepper's select (disclosed in commit d518e91, a bonus fix on an existing surface).

Validation: dashboard eslint + tsc + `next build` green (exit 0, all 9 routes); mobile expo lint + tsc green. Next steps: the Estilos-session queue above unchanged (classify obras in the Tablero, Expo Go smoke). Standing reminder: `docs/agents/issue-tracker.md` still missing — `setup-matt-pocock-skills` item.

## Propia lane session (2026-11-29) — ADR-0027 built, reviewed two-axis, landed

Resume of a stuck session: the ADR-0027 build (Tablero uploads of our own artifacts into a private Supabase Storage bucket) was found **complete but uncommitted** on `images-feature` — all gates verified green before any new work (dashboard eslint + tsc + `next build`; mobile expo lint + tsc; migration `20261129120000_media_propia.sql` already applied to **both** local and remote, `migration list` in sync). Then the standard two-axis review (Standards + Spec, parallel sub-agents — caveat: the agents reviewed working-tree state, not a literal `git diff HEAD`): Standards reported 1 hard violation + 4 judgement calls, Spec reported 3 partials, 3 scope-creeps, 1 wrong. Patrick approved the fix set (amendment + code fixes); all landed in this commit.

**The build being landed (its session kept no record — this one stands for it):** `image_assets` and `cities` gain `origen` (`image_origen` enum 'commons'|'propia', default 'commons' so every legacy row stays a Commons pointer; both `types.ts` copies same-commit — no-drift); private `media` bucket (5MB, jpg/png/webp) with a public-read SELECT policy joining the owner row — `obras/` objects readable only while `story_status='published'`, `ciudades/` always (creation IS the listing gate, ADR-0024); no write policies — Tablero writes ride the server secret key. Upload route `/api/media/upload` re-arms the Allow-list fail-closed where the proxy matcher doesn't cover `/api`; `ImageSourceField` client island: Commons file page or propia upload (file → route → bucket, returned `media/…` path lands in `source_url`, `is_ours` attestation re-checked server-side in both saves); mobile reads `/storage/v1/object/media/…` with the apikey header (`?apikey=` refused — verified live); web streams the same-origin `/api/media/*` proxy re-arming the published-join. GLOSSARY gained **Origen**; the HANDOFF's upload-ban section superseded.

**The review fixes (this commit's delta on top of the build):**
- **Owner-row check (Spec's sharpest finding)**: `propiaOwner()` extracts a media path's folder segment; `saveImage` rejects a path naming another obra and `saveCity` checks both branches (update: the slug; create: forged forms hit a closed door — the upload route only ever issues existing slugs). The visibility join keys off the folder id; a foreign path would publish under another row's shadow.
- **Duplicated gate extracted**: `assertValidSource()` + `assertIsOurs()` shared by both saves (was copy-pasted; `saveCity` even claimed "the same boundary validation saveImage applies" while reimplementing it).
- **One shape sniffer per app**: `lib/media-shape.ts` carries the client-safe `isPropiaSource` (dashboard's `image-url.ts` is server-only); mobile got its own local `isPropia()`; raw `startsWith('media/')` swept out of the codebase.
- **Fuente link**: propia rows render plain text (`fuente propia: media/… — nuestro bucket`) instead of a relative `<a>` that 404'd — the finding both axes converged on.
- **Blob preview hygiene**: object URLs revoked on change/unmount (`useEffect` cleanup).
- **ADR-0028 finally written**: *Image credit lives at the reading surface* — the 2026-10-20 queue item whose reserved number was taken by the Sello ADR before its text landed; the six stale ADR-0016 citations repointed (dashboard `actions.ts` ×2, `images-editor.tsx` ×2, mobile `artworks.ts` ×2 — ADR-0016 is install attribution, not image credit).
- **ADR-0027 same-day amendment**: best-effort deletion + orphan acceptance + GC-cron-later; the `/api/media/*` proxy, apikey-header serving, and the `max-age=300, stale-while-revalidate=86400` immutability-cache rationale — all now on record instead of only in code comments.

Deliberately not changed (J4 leftovers, unapproved): the triplicated `caption` string across editor components, `switchOrigen`'s no-op ternary, `types.ts`'s stale header note, and the HANDOFF's stale «Status: QUEUED» under a done body.

Validation (after the fixes): dashboard eslint + tsc + `next build` green (all 13 routes incl. both `/api/media/*` handlers); mobile expo lint + tsc green; sweeps confirm zero stale `ADR-0016` refs and zero raw shape-sniffing in app code.

**Next steps (queue — reorder is Patrick's call):**
1. **Patrick's live pass (standing write-path convention):** upload a propia image in the Tablero (attest, save), verify the dashboard preview + the mobile render (Expo Go), and the published/unpublished visibility edge (an unpublished obra's propia image must stay invisible).
2. Carried queues unchanged: kickoff queue (Avísame server route, obra del día, push sender, EAS + Play internal track), why_special ×5, Avísame click-test, frame-analysis passes, Mauritshuis/Prado re-verification, push slot collision (ADR-0018), external ledger.
3. Standing reminder: `docs/agents/issue-tracker.md` still missing — `setup-matt-pocock-skills` item.

## Rights-unblock session (2026-11-29) — las-dos-fridas ADR-0003 call reversed

Patrick asked why the Tablero refused image upload on las-dos-fridas («blocked»); the walk-through showed the three-layer block (form hidden by `images-editor`, `saveImage` throw ADR-0003, DB gates `artworks_indexing_gate` + `image_assets_story_only`) is the ADR-0003 story-only model as designed, resting on his 2026-10-06 legal call. **He reversed that call for THIS artwork only**: migration `20261129130000_las_dos_fridas_unblock.sql` (single UPDATE, `rights_status = 'clear'`; comment head records both dated decisions and that ADR-0003's doctrine stands for any future rights-blocked work) applied locally via `supabase migration up`, verified row-by-row — `rights_status='clear'`, `story_status='published'` + `published_at` untouched, images still 0. **Zero code changes needed or made**: the Tablero form, both DB gates and the mobile palette-gradient hero all key off `rights_status` (ADR-0020's gradient specimen retires the day a display image saves; the fallback path stays). Docs amended: story doc's rights/references blocks now record the reversal (still no verified-PD Commons file — Kahlo d. 1954, régimen vigente en México — so the first image, Commons or propia, is Patrick's editorial act under ADR-0027/0028). Open follow-up: none for the data layer — the push landed the same session (project checked `ACTIVE_HEALTHY` first, session convention; `db push` applied `20261129130000_las_dos_fridas_unblock.sql`, `migration list` 12/12 in sync, remote row verified identical: `clear`/`published`/images 0). The phone's copy stays gradient only until Patrick saves the first display image (his live Tablero pass per the standing write-path convention); wrap commit uncommitted, Patrick's OK pending.

## Two-axis review wrap session (2026-11-29) — images-feature fixes, branch merged to main

Second two-axis review (Standards + Spec, parallel sub-agents) over the full `images-feature` branch (`git diff main...HEAD`, 4 commits: the propia lane, the rights-unblock, the Guardado toast, the section buttons). Standards: 2 hard + 6 judgement calls; Spec: 3 partials, one unclaimed glossary sentence, 1 doc-vs-reality contradiction. Patrick approved the fix set; the city-hero **credit he deferred by explicit call** (queued, not judged dead).

**Fixed this commit (dashboard + docs only — mobile untouched):**
- **Upload route's unguarded boundary closed (hard)**: `request.formData()` wrapped in try/catch → a Spanish 400 inside the handler's own `jsonError` contract, never an unhandled throw on a malformed body.
- **City lane split (hard)**: `saveCity` (≈115 lines) now parses and guards once and dispatches to `updateCity`/`createCity` over a shared `CityDraft` — each lane reads alone; error order, texts, and DB calls unchanged.
- **The owner check is one**: `assertPropiaOwner(value, owner, SpanishText)` replaces the triplicated `propiaOwner !== owner` throws (obra save, ciudad update, ciudad's closed create door); gates on the value's shape, wording stays with each save, visibility-join rationale comment moved with the check.
- **Media contract single-sourced in `lib/media-shape.ts`**: `MAX_MEDIA_BYTES`, `MEDIA_EXTENSIONS`, `MEDIA_MIME_PATTERN`, `MEDIA_ACCEPT`, and one `MEDIA_OBJECT_SOURCE` regex now feed the upload route, the ImageSourceField island, `image-url.ts`'s `MEDIA_PATH`, and the serving proxy's `OBJECT_NAME` (the bucket row in migration 20261129120000 stays the DB-side truth — the TS mirrors end); `removePropiaObjects` slices `MEDIA_PREFIX`, not a raw `'media/'` literal.
- **GLOSSARY Origen widened**: "an image's bytes — an Image asset's or a Ciudad hero's" (the column governs `cities.image_url` too; the migration's phrasing was the correct scope).
- **ADR-0020 amended in place**: the las-dos-fridas "permanent specimen" call records its same-day reversal (gradient retires on the first display save; fallback stays for future blocked works) — the branch's own claim, now consistent.
- **HANDOFF status flipped**: QUEUED → DONE over its long-fulfilled body (the stale J4 leftover, approved this time).

Deliberately not changed: the city-hero credit build (Patrick's deferral), the prior review's J4 leftovers (caption triplication, `switchOrigen` ternary, types.ts header note), and the one unclaimed GLOSSARY poster sentence (true as written — the init-schema comment restated).

Validation: dashboard eslint + tsc + `next build` green. **Branch ops:** two-axis fixes committed on `images-feature`, both branches pushed to `origin`, then merged `--no-ff` into `main` per the repo's merge-commit pattern (auth/style/cities precedent).

**Next steps (queue — reorder is Patrick's call):**
1. **City-hero credit build (deferred by Patrick's call)**: ADR-0028's mandatory-credit rule extended to the Ciudad hero — credit field in `CityForm`, mobile city surfaces render it, error text mirroring `assertIsOurs`/`assertPropiaOwner` discipline; the migration needs a `cities.credit` column (or reuses `image_assets`' rule per ADR-0027's folder model — decide at the grill).
2. Patrick's live pass (standing write-path convention) now covers the merged surface: upload a propia image, verify dashboard preview + mobile render + the published/unpublished visibility edge.
3. Carried queues unchanged: kickoff queue (Avísame server route, obra del día, push sender, EAS + Play internal track), why_special ×5, Avísame click-test, frame-analysis passes, Mauritshuis/Prado re-verification, push slot collision (ADR-0018), external ledger.
4. Standing reminder: `docs/agents/issue-tracker.md` still missing — `setup-matt-pocock-skills` item.

## Settings session (2026-12-03) — Ajustes tab BUILT (Increment 23)

Grill session (grill-with-docs + domain-modeling) → decisions on disk: **ADR-0029** (Ajustes are device-local chrome; the notification preference is the server-side exception — one global, token-keyed, default-on opt-in decided NOW, the table migrating WITH the push increment; rejected: device-local mute as the authority, per-stream toggles at v1, a disabled placeholder row, in-app policy rendering) + **GLOSSARY «Los Ajustes»** (Ajustes (section) = the sixth and last tab, device-local, no account; Notificaciones (preferencia); Tema/text-size kept OUT of the glossary as generic knobs — their rules live in the ADR) + **ADR-0020 amended in place** (the automatic default gains an explicit Sistema/Claro/Oscuro override; accents unaffected in every mode). Branch `settings-feature`. Round-by-round grill answers: one global toggle, interactive and storing now (device-local until registration), 3 fixed text steps, reading-surface-only scaling, four-row screen, browser-linked /privacidad.

**External facts verified before building** (AGENTS.md doctrine — never from memory; caches fresh: `.tmp/external-context/expo-color-scheme/`, `expo-haptics/`): SDK 58 = RN 0.88, and `Appearance.setColorScheme('auto'|'light'|'dark')` overrides the scheme APP-WIDE (useColorScheme re-renders, native chrome follows; session-only → re-apply at cold start; `'unspecified'` deprecated → 'auto'). Consequence: `lib/theme.ts` UNTOUCHED — the override flows through the existing hook; `app.json` stays `automatic` (build-time only). expo-haptics ≈58.0.8, Expo Go-safe, zero config.

**The build (10 files, mobile-only; no dashboard, no DB, no new native config):** `lib/ajustes.tsx` (AjustesProvider: tema/texto/notificaciones on AsyncStorage keys `ajustes.*`, defaults sistema/normal/on; applies setColorScheme post-hydration and on every set — idempotent); `lib/site-url.ts` (EXPO_PUBLIC_SITE_URL single-sourced; absent → the row hides, never a guessed URL); `(tabs)/ajustes.tsx` (four rows only, Spanish per ADR-0009; **FLAG: Patrick's pen** on the honest sub-line «Se usarán cuando las notificaciones lleguen a la app.»); tab-bar SECTIONS gains `ajustes` (settings-outline) last + comment updates, six sections; `obra/[slug].tsx` + `story-section.tsx` + `curiosity-card.tsx` thread an opt-in `escala` multiplier (normal 1 / grande 1.15 / muy-grande 1.3) to body text only — chrome fixed (headers, badges, chips, credits, tab bar); provider mounted in root `_layout`; privacy-footer reuses the shared URL constant. Freshness pass in-house (Patrick picked option 1 after ADR-0020's no-kit rule was presented): liquid-glass cards (TabBar's GLASS_OK pattern, themed fallback elsewhere), expo-haptics (selectionAsync on trios/Switch, light impact on the browser open), reanimated spring dip 0.97.

**Stop-and-report cycles (both approved by Patrick):** (1) tsc: 10 errors, one cause — `Ajustes()` never called `useTheme()`; one line. (2) `expo lint` `react-hooks/immutability` ×4: shared-value mutations are lint-dirty inside React event handlers, clean inside `useEffect` (story-header's site) and worklets; reshaped with zero eslint-disable (house rule). **Lint lesson recorded**: the effect must be declared BEFORE `useAnimatedStyle` captures the shared value — same pattern, only the effect-first order passes (OptionPill pass vs Ajustes-row fail was the diff). Patrick's spacing call: `marginTop: 20` on the shared `.card` (the Notificaciones/Privacidad cards sat butt against the Tamaño trio).

**Validation:** `expo lint` 0 + `tsc --noEmit` 0; Metro serves the `(tabs)/ajustes` chunk 200 with glass/haptics/spring compiled in (route-chunk probes, not the entry — the SDK 57→58 lesson standing).

**Next steps (queue — reorder is Patrick's call):**
1. **Patrick's Expo Go pass (standing convention):** six tabs; Tema flips live; text scale on a Story (chrome fixed); cold-start retention of the theme; haptics feel; glass cards on iOS 26 vs themed fallback.
2. **Push-increment follow-up (ADR-0029's queue):** registration syncs the device-local `ajustes.notificaciones` into the server row; migration + route land with the sender; ADR-0018 slot-collision still open at the sender.
3. Carried queues unchanged: why_special ×5, Avísame click-test, frame-analysis passes, Mauritshuis/Prado re-verification, external ledger; standing reminder: `docs/agents/issue-tracker.md` missing.
