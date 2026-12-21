-- H10 · TP24 · Retirada y GC diferido idempotente.
-- RETIRED conserva la metadata histórica (derivada/saneado) aunque los bytes
-- se eliminen del bucket; sólo READY exige derivada vigente y STAGED prohíbe.
alter table media.assets drop constraint if exists media_ready_requires_derived;
alter table media.assets add constraint media_ready_requires_derived check (
  (status = 'READY' and derived_key is not null and derived_bytes is not null and exif_sanitized and finalized_at is not null)
  or (status = 'STAGED' and derived_key is null)
  or status = 'RETIRED'
);
alter table media.assets add column if not exists retired_at timestamptz;
alter table media.assets add column if not exists garbage_collected_at timestamptz;
create index if not exists media_assets_gc on media.assets(status, created_at) where garbage_collected_at is null;
