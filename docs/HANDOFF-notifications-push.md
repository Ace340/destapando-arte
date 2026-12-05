# HANDOFF: push increment — remaining tickets (02, 06)

Status: **IN PROGRESS** — tickets 01, 03, 04, 05 of 6 LANDED (2026-12-04,
branch `notifications-feature`); ticket 02 (dev build + first push) and
ticket 06 (full-loop wrap) remain. Created: 2026-12-04, right after the
sender build.

## What the increment is

The full push loop (ADR-0030, concretizing ADR-0001/0018/0029): devices
register their Expo token (anonymous upsert), the sender pushes daily, dead
tokens die. **Acceptance: one push landing on Patrick's phone via an EAS
development build** — Expo Go cannot receive push at all (Android, since
SDK 53), so the EAS pipeline is the verification vehicle.

## Current state (already committed)

**Ticket 01 (commit b8c1847)** — registration spine:
- `push_registrations` table (migration 20261204120000, LOCAL + REMOTE):
  token PK, the Notificaciones boolean (ADR-0029), both ADR-0018 slot
  stamps, zero anon policies (server-side writes only).
- `POST /api/notificaciones` (dashboard): anonymous shape-checked upsert,
  Spanish `jsonError` contract.
- Mobile `lib/notifications.ts` `syncRegistration()`: Expo-Go gate,
  channel-before-prompt (Android 13+), token cached, best-effort POST;
  wired post-hydration in `lib/ajustes.tsx`.

**Tickets 03-05 (this commit)** — the sender:
- Migration 20261204130000: `last_ticket_id text` on push_registrations
  (LOCAL + REMOTE, list in sync, column verified both sides). **Why:**
  Expo receipts materialize minutes after a send and clear ~24 h later —
  a daily cron cannot read its own run's receipts; each row persists the
  ticket id of its last send and the NEXT run's receipt step checks it
  (24 h apart at 10:00 America/Mexico_City — always inside the window).
- `apps/dashboard/src/lib/push-sender.ts`: the pure decisions — editorial
  rotation (epoch-day index modulo count, `published_at` ascending), the
  ADR-0018 swap plan (a device with pending unflushed Avísame requests
  receives its digest INSTEAD that day; duplicate cron invocations spend
  nothing via UTC-day slot tests), both streams' Spanish copy (FLAG:
  Patrick's pen may reword).
- `GET /api/notificaciones/sender`: CRON_SECRET Bearer-guarded,
  `force-dynamic`, `maxDuration 60`; ADR-0030's order: editorial → digest
  flush (`content_requests.notified_at` drains) → receipts. A
  DeviceNotRegistered receipt (or error ticket) DELETES the row — «al
  desinstalar, el token muere» holds literally.
- `apps/dashboard/vercel.json`: `{"crons":[{"path":"/api/notificaciones/sender",
  "schedule":"0 16 * * *"}]}` — 16:00 UTC = 10:00 America/Mexico_City
  (UTC-6 year-round, no DST). Vercel sends the Bearer header itself;
  `CRON_SECRET` is ours to define in the deployment env.
- New dep: `expo-server-sdk` v8 (official; ESM-only, Node ≥22.12 — local
  node v24 fine). Sends chunk 100, receipts chunk 300, 429s retried by
  the SDK.
- `last_ticket_id` mirrored in BOTH apps' `types.ts` (no-drift rule).
- Ajustes sub-line truth-up: «Recibirás la obra del día y avisos cuando lo
  que pediste se publique.» (sender exists; Patrick's pen still holds).

**Validation evidence (2026-12-04):** dashboard eslint 0, tsc --noEmit 0,
`next build` green (17 routes, sender registered); mobile expo lint 0,
tsc --noEmit 0. Live smoke against `next dev` (CRON_SECRET injected via
shell env, never in .env): missing header → 401 Spanish; wrong bearer →
401; correct bearer with sane DB → `{ok:true, editorial:0, digest:0,
pruned:0, skipped:0}`; with a junk-token registration planted → still 0
sent (Expo.isExpoPushToken filter), row never stamped, cleaned up after.
One bug found and fixed by the smoke itself: the artworks→artists embed is
AMBIGUOUS (two FKs after ADR-0023's sello) —
`artists!artworks_artist_id_fkey(name)` disambiguates.

## To build next session — Ticket 02 (dev build + first push)

Patrick's steps (the only ones he can do):
1. **FCM v1 credentials** (Android push requires them; Expo Go can't help
   here): create a Firebase project account / service account for FCM v1
   API and upload the JSON to EAS — Expo's guide:
   https://docs.expo.dev/push-notifications/fcm-credentials/. Upload via
   the EAS dashboard (expo.dev → project → credentials) or
   `npx eas-cli credentials -p android`. EAS login is DONE (whoami =
   juan182); CLI lesson: `credentials` is interactive, JSON output is not
   its mode — the dashboard upload path is the easy one.
2. Phone side: sideload the dev APK when built, app open + permission
   granted.

Agent steps:
3. Submit the build: `npx eas-cli@latest build -p android --profile
   development` in `apps/mobile` (`development` profile = internal
   distribution APK + expo-notifications compiled in).
4. Registration path: the dev client loads JS from Metro, so
   `EXPO_PUBLIC_SITE_URL` must point somewhere the phone reaches — run the
   dashboard locally on the LAN (`next dev`, phone same Wi-Fi; local .env
   carries the URL) and watch `push_registrations` receive the row (query
   local stack via `supabase db query --local -f`).
5. **The first push**: pull the token from the row, POST to
   `https://exp.host/--/api/v2/push/send` (title/body = the editorial
   copy shape from `lib/push-sender.ts`, `channelId: 'general'`). Push
   lands on the phone = ticket 02 closed.

## To build next session — Ticket 06 (wrap)

1. CANON session record for this branch's builds + GLOSSARY true-up
   (Notificaciones (preferencia): "stored device-local until registration"
   is stale — registration exists).
2. Optional two-axis review of the branch, per repo convention.
3. **Vercel deployment (Patrick's console steps)**: dashboard goes live
   (first deployment ever — no `.vercel` link exists in the repo), envs
   needed: SUPABASE_URL, SUPABASE_SECRET_KEY (points at the CLOUD project
   for production), CRON_SECRET (random ≥16 chars), AUTH_* secrets. The
   cron fires its first editorial the morning after deployment; the
   `preview` EAS env's dashboard URL (mobile `EXPO_PUBLIC_SITE_URL`)
   should point at the deployed dashboard from then on.

## Out of scope (do not drift)

- The mobile **Avísame submit route** — its own queued item (ADR-0030);
  it will reuse the anonymous-write pattern and store `push_token` on
  `content_request`. Digest consumers already handle token-keyed requests.
- No web push, no per-stream toggles (ADR-0029 rejections), no realtime.
- No pg_cron / Edge Functions (ADR-0030 rejections).
- No ADR for the sender mechanics beyond ADR-0030 + the ticket-id
  migration's own header comment.

## Validation gates

`npm run lint` + `npx tsc --noEmit` + `next build` (dashboard);
`npx expo lint` + `npx tsc --noEmit` (mobile); `supabase migration list`
local/remote in sync; sender smoke recipe: local stack up + `next dev` +
CRON_SECRET as a shell env + curl with/without the Bearer header.
