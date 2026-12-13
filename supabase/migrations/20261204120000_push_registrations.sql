-- Push registrations: the Notificaciones (preferencia) server row.
-- ADR-0029 decided the preference (one global per-device switch keyed to the
-- anonymous push token, default-on, honored by the sender); ADR-0030 built the
-- consumer — table and consumer migrate together, never an inert table.
-- One row per Expo push token: anonymous, no accounts, the same stance as
-- content_requests. The sender's ADR-0018 slot bookkeeping rides on this row;
-- digest accounting stays on content_requests.notified_at, the column created
-- for exactly that. No anon policies (the content_requests stance): the row is
-- written only by the dashboard's /api/notificaciones route handler on the
-- secret key — the public-side write family ADR-0026 names — never by a
-- direct client write.

create table push_registrations (
  push_token text primary key,                    -- Expo token (ExponentPushToken[…]); stable per device, never expires
  notificaciones boolean not null default true,   -- ADR-0029: the one global per-device switch, default-on
  last_editorial_sent_at timestamptz,             -- ADR-0030: sender stamps after each obra del día send
  last_digest_sent_at timestamptz,                -- ADR-0030: sender stamps after each digest flush
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table push_registrations enable row level security;

create trigger push_registrations_touch
  before update on push_registrations
  for each row
  execute function touch_updated_at();

-- Deliberately no anon policies: server-side writes only (ADR-0026/0030).
