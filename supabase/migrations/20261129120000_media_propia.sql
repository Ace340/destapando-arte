-- ============================================================
-- ADR-0027: own artifacts (propia) — Tablero uploads via Supabase Storage
-- GLOSSARY: Origen — where an image's bytes come from. Commons stays the
-- PD source (the ADR-0002 lane is unchanged): every legacy row is a Commons
-- pointer, so the default flips nobody. 'propia' rows hold a storage path
-- (media/obras/{artwork_id}/{uuid}.{ext} | media/ciudades/{slug}/{…}).
-- ============================================================

create type image_origen as enum ('commons', 'propia'); -- GLOSSARY: Origen (ADR-0027)

alter table image_assets
  add column origen image_origen not null default 'commons'; -- legacy rows are Commons pointers (ADR-0008)
alter table cities
  add column origen image_origen not null default 'commons'; -- same contract for the Ciudad hero (ADR-0027)

-- The bucket is PRIVATE on purpose: a public bucket's /object/public/ URL
-- skips policies entirely — the published-join below would be dead letter.
-- /object/{bucket}/{path} GETs (the only serving shape for propia) carry the
-- publishable anon key -> the anon role -> the policy; no key -> 401.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- Public read joins the owner row: obras/ objects are readable only while
-- their artwork is published (the public truth gate, ADR-0005); ciudades/
-- objects always are — creation IS the listing gate (ADR-0024). The uuid
-- guard keeps an invalid id from erroring the policy instead of failing it.
-- No INSERT/UPDATE/DELETE policies on purpose: Tablero writes ride the
-- server-side secret key like every editorial write (never direct client
-- writes); removed/ replaced objects are best-effort deleted by the actions —
-- an orphan is a GC concern, never a leak (orphan = unpublished bytes at most).
create policy "public reads published media" on storage.objects
  for select to anon, authenticated
  using (
    bucket_id = 'media'
    and (
      (storage.foldername(name))[1] = 'ciudades'
      or (
        (storage.foldername(name))[1] = 'obras'
        and (storage.foldername(name))[2] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
        and exists (
          select 1 from public.artworks a
          where a.id::text = (storage.foldername(name))[2]
            and a.story_status = 'published'
        )
      )
    )
  );
