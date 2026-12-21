-- H10 · Identificador público estable por barbería (enlaces individuales).
-- El slug NO autoriza: sólo resuelve el negocio público del storefront.
-- Reglas: minúsculas a-z0-9 separadas por un guion, 3–60 chars, único,
-- estable (sólo se asigna en INSERT) e inmutable salvo operación explícita.

alter table business.businesses add column if not exists public_slug text;

-- Normalización única usada por backfill y por INSERT.
create or replace function business.slugify(value text) returns text
language sql immutable as $$
  select trim(both '-' from regexp_replace(
    lower(translate(coalesce(value, ''),
      'áàäâãéèëêíìïîóòöôõúùüûñçÁÀÄÂÃÉÈËÊÍÌÏÎÓÒÖÔÕÚÙÜÛÑÇ',
      'aaaaaeeeeiiiiooooouuuuncAAAAAEEEEIIIIOOOOOUUUUNC')),
    '[^a-z0-9]+', '-', 'g'))
$$;

-- Candidato único: base normalizada + sufijo numérico mínimo si colisiona.
-- Se invoca bajo advisory lock transaccional; el índice único es la garantía final.
create or replace function business.unique_public_slug(base text) returns text
language plpgsql as $$
declare
  root text := rtrim(left(base, 60), '-');
  candidate text := root;
  n int := 1;
begin
  while exists (select 1 from business.businesses b where b.public_slug = candidate) loop
    n := n + 1;
    candidate := rtrim(left(root, 60 - length('-' || n)), '-') || '-' || n;
  end loop;
  return candidate;
end $$;

create or replace function business.assign_public_slug() returns trigger
language plpgsql as $$
declare
  base text;
begin
  if new.public_slug is not null then
    new.public_slug := lower(trim(new.public_slug));
    if new.public_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or length(new.public_slug) not between 3 and 60 then
      raise exception 'public_slug inválido: %', new.public_slug using errcode = '23514';
    end if;
    if new.public_slug in ('nueva','nuevo','admin','api','staff','cliente','login') then
      raise exception 'public_slug reservado: %', new.public_slug using errcode = '23514';
    end if;
    return new;
  end if;

  perform pg_advisory_xact_lock(hashtext('business.public_slug'));
  base := business.slugify(new.display_name);
  if base = '' or length(base) < 3 then base := 'barberia-' || left(new.id::text, 8); end if;
  if base in ('nueva','nuevo','admin','api','staff','cliente','login') then base := base || '-barberia'; end if;
  new.public_slug := business.unique_public_slug(base);
  return new;
end $$;

-- El slug no cambia al renombrar el negocio; un cambio explícito requiere autorización.
create or replace function business.protect_public_slug() returns trigger
language plpgsql as $$
begin
  if new.public_slug is distinct from old.public_slug
     and coalesce(current_setting('business.allow_slug_change', true), 'off') <> 'on' then
    raise exception 'public_slug es inmutable; use business.allow_slug_change=on en una operación autorizada'
      using errcode = '23514';
  end if;
  return new;
end $$;

-- Backfill determinista de filas existentes (misma normalización y sufijos).
do $$
declare r record; base text;
begin
  perform pg_advisory_xact_lock(hashtext('business.public_slug'));
  for r in select id, display_name from business.businesses where public_slug is null order by created_at, id loop
    base := business.slugify(r.display_name);
    if base = '' or length(base) < 3 then base := 'barberia-' || left(r.id::text, 8); end if;
    if base in ('nueva','nuevo','admin','api','staff','cliente','login') then base := base || '-barberia'; end if;
    update business.businesses set public_slug = business.unique_public_slug(base) where id = r.id;
  end loop;
end $$;

alter table business.businesses
  alter column public_slug set not null,
  add constraint businesses_public_slug_format
    check (public_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(public_slug) between 3 and 60);

create unique index if not exists businesses_public_slug_key on business.businesses(public_slug);

drop trigger if exists assign_public_slug on business.businesses;
create trigger assign_public_slug before insert on business.businesses
for each row execute function business.assign_public_slug();

drop trigger if exists protect_public_slug on business.businesses;
create trigger protect_public_slug before update of public_slug on business.businesses
for each row execute function business.protect_public_slug();
