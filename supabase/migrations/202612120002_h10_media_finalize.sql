-- H10 · TP23 · Metadata de la derivada optimizada y finalización durable.
-- Expand-only: columnas nullable; el original privado nunca se expone.

alter table media.assets
  add column if not exists derived_key text,
  add column if not exists derived_bytes bigint check (derived_bytes is null or (derived_bytes > 0 and derived_bytes <= 5242880)),
  add column if not exists derived_width integer check (derived_width is null or derived_width > 0),
  add column if not exists derived_height integer check (derived_height is null or derived_height > 0),
  add column if not exists exif_sanitized boolean not null default false,
  add column if not exists finalized_at timestamptz;

-- READY implica derivada + EXIF saneado; STAGED no puede tener derivada.
alter table media.assets add constraint media_ready_requires_derived check (
  (status = 'READY' and derived_key is not null and derived_bytes is not null and exif_sanitized and finalized_at is not null)
  or (status <> 'READY' and derived_key is null)
);
