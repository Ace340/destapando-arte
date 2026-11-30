-- Las dos Fridas unblocked (Patrick, 2026-11-29). The story-only block was
-- Patrick's legal call of 2026-10-06 (ADR-0003); today he reverses it for THIS
-- artwork only: rights_status 'clear' re-opens every image door — the Tablero
-- upload form, a Commons hotlink or a propia upload (ADR-0027), and the mobile
-- display hero (the palette-gradient stays as fallback only). No doctrine
-- change: ADR-0003's rule stands for any future rights-blocked work; the DB
-- gates (indexing, reference floor) resume normal operation for this row.
update artworks
set rights_status = 'clear',
    updated_at = now()
where slug = 'las-dos-fridas';
