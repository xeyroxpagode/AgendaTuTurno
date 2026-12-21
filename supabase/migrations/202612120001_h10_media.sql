-- H10 · Media privada del negocio y del profesional (TP22).
-- Expand-only: no altera identidad ni catálogo; agrega metadata de assets,
-- portfolio de trabajos y referencias opcionales desde las entidades existentes.
-- Los BYTES viven en Supabase Storage (bucket privado), nunca en Postgres.

create schema if not exists media;
create schema if not exists portfolio;

create type media.asset_kind as enum ('COVER','PORTRAIT','WORK','SKU');
create type media.asset_status as enum ('STAGED','READY','RETIRED');

create table media.assets (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references business.businesses(id) on delete restrict,
  kind media.asset_kind not null,
  -- Propietario del recurso: el negocio (portada) o un profesional (retrato/trabajo).
  owner_kind text not null check (owner_kind in ('BUSINESS','STAFF')),
  staff_member_id uuid,
  -- Clave opaca del objeto en Storage; el bucket es privado.
  object_key text not null check (length(object_key) between 8 and 512),
  mime_type text not null check (mime_type in ('image/jpeg','image/png','image/webp')),
  bytes bigint not null check (bytes > 0 and bytes <= 5242880),
  width integer not null check (width > 0 and width <= 4096),
  height integer not null check (height > 0 and height <= 4096),
  checksum_sha256 text not null check (checksum_sha256 ~ '^[0-9a-f]{64}$'),
  alt_text text check (alt_text is null or length(alt_text) <= 200),
  status media.asset_status not null default 'STAGED',
  created_by_account_id uuid not null references iam.user_accounts(id) on delete restrict,
  revision bigint not null default 1 check (revision > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (business_id, id),
  unique (business_id, object_key),
  check (width * height <= 16000000),
  check ((owner_kind = 'BUSINESS' and staff_member_id is null)
      or (owner_kind = 'STAFF' and staff_member_id is not null)),
  foreign key (business_id, staff_member_id)
    references team.staff_members(business_id, id) on delete restrict
);
create index media_assets_owner on media.assets(business_id, owner_kind, staff_member_id, kind, status);
create index media_assets_quota on media.assets(business_id, created_at);

-- Un único asset vigente por slot único: portada del negocio y retrato por
-- profesional. La foto de SKU se limita por su columna única image_asset_id.
-- Los trabajos se limitan por conteo (6 publicados).
create unique index media_one_cover_per_business on media.assets(business_id) where kind='COVER' and status<>'RETIRED';
create unique index media_one_portrait_per_staff on media.assets(business_id, staff_member_id) where kind='PORTRAIT' and status<>'RETIRED';

create table portfolio.work_items (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references business.businesses(id) on delete restrict,
  staff_member_id uuid not null,
  asset_id uuid not null,
  service_id uuid,
  title text not null check (length(trim(title)) between 1 and 120),
  alt_text text not null check (length(trim(alt_text)) between 1 and 200),
  sort_order integer not null default 0 check (sort_order >= 0),
  published boolean not null default false,
  created_by_account_id uuid not null references iam.user_accounts(id) on delete restrict,
  revision bigint not null default 1 check (revision > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (business_id, id),
  unique (business_id, asset_id),
  foreign key (business_id, staff_member_id)
    references team.staff_members(business_id, id) on delete restrict,
  foreign key (business_id, asset_id)
    references media.assets(business_id, id) on delete restrict,
  foreign key (business_id, service_id)
    references catalog.services(business_id, id) on delete restrict
);
create index portfolio_work_items_staff on portfolio.work_items(business_id, staff_member_id, published, sort_order);
-- Orden estable por profesional entre publicados.
create unique index portfolio_published_order on portfolio.work_items(business_id, staff_member_id, sort_order) where published;

-- Referencias opcionales desde entidades existentes (expand-only, nullable).
alter table business.businesses add column if not exists cover_asset_id uuid;
alter table business.businesses add constraint businesses_cover_asset_fk
  foreign key (id, cover_asset_id) references media.assets(business_id, id) on delete restrict;
alter table team.professional_profiles add column if not exists portrait_asset_id uuid;
alter table team.professional_profiles add constraint professional_profiles_portrait_asset_fk
  foreign key (business_id, portrait_asset_id) references media.assets(business_id, id) on delete restrict;
alter table inventory.items add column if not exists image_asset_id uuid;
alter table inventory.items add constraint inventory_items_image_asset_fk
  foreign key (business_id, image_asset_id) references media.assets(business_id, id) on delete restrict;

-- Seguridad: sin acceso directo de anon/authenticated; la API decide autoridad.
revoke all on schema media, portfolio from anon, authenticated;
revoke all on all tables in schema media, portfolio from anon, authenticated;
grant usage on schema media, portfolio to service_role;
grant all on all tables in schema media, portfolio to service_role;

alter table media.assets enable row level security;
alter table portfolio.work_items enable row level security;

-- Storage privado: el bucket no se expone a anon/authenticated; la API firma URLs.
-- En bases QA aisladas (sin el esquema storage de la plataforma) el paso se omite
-- y se ejecuta contra Supabase real (local principal o Cloud) al desplegar.
do $$
begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('media', 'media', false, 5242880, array['image/jpeg','image/png','image/webp'])
    on conflict (id) do nothing;
  end if;
end
$$;
