-- The sender's receipt bookkeeping (ADR-0030): Expo push receipts are NOT
-- ready at send time — they materialize up to a few minutes after delivery
-- and are cleared after ~24 h — so one daily cron run cannot read its own
-- run's receipts. The fix is persistence, not hope: the ticket id of the
-- last send rides on the registration row, and the NEXT run's
-- receipt-processing step checks it (by then the receipt exists and is
-- still inside the ~24 h clearing window — the cron fires exactly 24 h
-- apart at 10:00 America/Mexico_City, UTC-6 year-round).
--
-- One id per row, not one per ever: the ADR-0018 swap sends at most one
-- push per device-day, so the latest ticket id is the only live one, and
-- older receipts are already cleared. Plain text column: the id is an
-- opaque Expo receipt/bookkeeping key — nothing else ever reads it.
--
-- Companion of the sender build (tickets 03-05 of the push increment,
-- ADR-0030). No anon policies appear here: the table's zero-policy stance
-- from 20261204120000 stands — server-side writes only.

alter table push_registrations add column last_ticket_id text;
