-- C02 · Dependencia funcional mínima para materializar la experiencia comercial.
-- Sólo columnas de presentación pública. No crea Storage, no altera autoridad,
-- no introduce matrículas, inscripción ni cobros académicos (H07 DISCOVERY_ONLY).

alter table business.businesses
  add column if not exists tagline text check (tagline is null or length(trim(tagline)) <= 120),
  add column if not exists cover_url text check (cover_url is null or (length(cover_url) <= 2000 and (cover_url like 'https://%' or cover_url like '/%'))),
  add column if not exists location_label text check (location_label is null or length(trim(location_label)) <= 120),
  add column if not exists public_phone text check (public_phone is null or length(trim(public_phone)) <= 40),
  add column if not exists public_whatsapp text check (public_whatsapp is null or length(trim(public_whatsapp)) <= 40),
  add column if not exists public_instagram text check (public_instagram is null or length(trim(public_instagram)) <= 80);

alter table team.professional_profiles
  add column if not exists photo_url text check (photo_url is null or (length(photo_url) <= 2000 and (photo_url like 'https://%' or photo_url like '/%'))),
  add column if not exists work_url text check (work_url is null or (length(work_url) <= 2000 and (work_url like 'https://%' or work_url like '/%'))),
  add column if not exists work_label text check (work_label is null or length(trim(work_label)) <= 80);
