


SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;


CREATE SCHEMA IF NOT EXISTS "absence";


ALTER SCHEMA "absence" OWNER TO "postgres";


CREATE SCHEMA IF NOT EXISTS "attendance";


ALTER SCHEMA "attendance" OWNER TO "postgres";


CREATE SCHEMA IF NOT EXISTS "availability";


ALTER SCHEMA "availability" OWNER TO "postgres";


CREATE SCHEMA IF NOT EXISTS "booking";


ALTER SCHEMA "booking" OWNER TO "postgres";


CREATE SCHEMA IF NOT EXISTS "business";


ALTER SCHEMA "business" OWNER TO "postgres";


CREATE SCHEMA IF NOT EXISTS "cash";


ALTER SCHEMA "cash" OWNER TO "postgres";


CREATE SCHEMA IF NOT EXISTS "catalog";


ALTER SCHEMA "catalog" OWNER TO "postgres";


CREATE SCHEMA IF NOT EXISTS "checkout";


ALTER SCHEMA "checkout" OWNER TO "postgres";


CREATE SCHEMA IF NOT EXISTS "clients";


ALTER SCHEMA "clients" OWNER TO "postgres";


CREATE SCHEMA IF NOT EXISTS "corrections";


ALTER SCHEMA "corrections" OWNER TO "postgres";


CREATE SCHEMA IF NOT EXISTS "courses";


ALTER SCHEMA "courses" OWNER TO "postgres";


CREATE SCHEMA IF NOT EXISTS "econ";


ALTER SCHEMA "econ" OWNER TO "postgres";


CREATE SCHEMA IF NOT EXISTS "iam";


ALTER SCHEMA "iam" OWNER TO "postgres";


CREATE SCHEMA IF NOT EXISTS "inventory";


ALTER SCHEMA "inventory" OWNER TO "postgres";


CREATE SCHEMA IF NOT EXISTS "money";


ALTER SCHEMA "money" OWNER TO "postgres";


CREATE SCHEMA IF NOT EXISTS "obligations";


ALTER SCHEMA "obligations" OWNER TO "postgres";


CREATE SCHEMA IF NOT EXISTS "orders";


ALTER SCHEMA "orders" OWNER TO "postgres";


COMMENT ON SCHEMA "public" IS 'standard public schema';



CREATE SCHEMA IF NOT EXISTS "sales";


ALTER SCHEMA "sales" OWNER TO "postgres";


CREATE SCHEMA IF NOT EXISTS "system";


ALTER SCHEMA "system" OWNER TO "postgres";


CREATE SCHEMA IF NOT EXISTS "team";


ALTER SCHEMA "team" OWNER TO "postgres";


CREATE EXTENSION IF NOT EXISTS "btree_gist" WITH SCHEMA "public";






CREATE EXTENSION IF NOT EXISTS "citext" WITH SCHEMA "public";






CREATE EXTENSION IF NOT EXISTS "pg_stat_statements" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "supabase_vault" WITH SCHEMA "vault";






CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA "extensions";






CREATE TYPE "availability"."allocation_source" AS ENUM (
    'RESERVATION',
    'OPERATIONAL_BLOCK',
    'COURSE_SESSION'
);


ALTER TYPE "availability"."allocation_source" OWNER TO "postgres";


CREATE TYPE "availability"."allocation_status" AS ENUM (
    'ACTIVE',
    'RELEASED'
);


ALTER TYPE "availability"."allocation_status" OWNER TO "postgres";


CREATE TYPE "availability"."conflict_status" AS ENUM (
    'OPEN',
    'RESOLVED'
);


ALTER TYPE "availability"."conflict_status" OWNER TO "postgres";


CREATE TYPE "business"."business_status" AS ENUM (
    'PROVISIONED',
    'ACTIVE',
    'SUSPENDED'
);


ALTER TYPE "business"."business_status" OWNER TO "postgres";


CREATE TYPE "catalog"."lifecycle" AS ENUM (
    'ACTIVE',
    'ARCHIVED'
);


ALTER TYPE "catalog"."lifecycle" OWNER TO "postgres";


CREATE TYPE "catalog"."publication" AS ENUM (
    'UNPUBLISHED',
    'PUBLISHED'
);


ALTER TYPE "catalog"."publication" OWNER TO "postgres";


CREATE TYPE "iam"."access_status" AS ENUM (
    'PENDING_ACTIVATION',
    'ACTIVE',
    'SUSPENDED',
    'REVOKED'
);


ALTER TYPE "iam"."access_status" OWNER TO "postgres";


CREATE TYPE "iam"."account_status" AS ENUM (
    'PENDING',
    'ACTIVE',
    'LOCKED',
    'RECOVERY',
    'DISABLED'
);


ALTER TYPE "iam"."account_status" OWNER TO "postgres";


CREATE TYPE "iam"."client_identity_status" AS ENUM (
    'PENDING_MFA',
    'RECOVERY_SETUP_REQUIRED',
    'ACTIVE',
    'RECOVERY_REQUIRED',
    'RESTRICTED'
);


ALTER TYPE "iam"."client_identity_status" OWNER TO "postgres";


CREATE TYPE "iam"."client_recovery_operation_status" AS ENUM (
    'PENDING',
    'RUNNING',
    'SUCCESS',
    'FAILED',
    'UNKNOWN_RECONCILIATION_REQUIRED'
);


ALTER TYPE "iam"."client_recovery_operation_status" OWNER TO "postgres";


CREATE TYPE "iam"."delivery_status" AS ENUM (
    'QUEUED',
    'SENDING',
    'SENT',
    'FAILED'
);


ALTER TYPE "iam"."delivery_status" OWNER TO "postgres";


CREATE TYPE "iam"."invitation_status" AS ENUM (
    'PENDING',
    'ACCEPTED',
    'REVOKED',
    'EXPIRED',
    'SUPERSEDED'
);


ALTER TYPE "iam"."invitation_status" OWNER TO "postgres";


CREATE TYPE "iam"."role_code" AS ENUM (
    'OWNER',
    'RECEPTIONIST',
    'BARBER'
);


ALTER TYPE "iam"."role_code" OWNER TO "postgres";


CREATE TYPE "system"."operation_status" AS ENUM (
    'STARTED',
    'SUCCEEDED',
    'FAILED',
    'UNKNOWN'
);


ALTER TYPE "system"."operation_status" OWNER TO "postgres";


CREATE TYPE "team"."effective_unavailability_source" AS ENUM (
    'APPLIED_ABSENCE',
    'OPERATIONAL_BLOCK'
);


ALTER TYPE "team"."effective_unavailability_source" OWNER TO "postgres";


CREATE TYPE "team"."employment_status" AS ENUM (
    'ONBOARDING',
    'ACTIVE',
    'INACTIVE'
);


ALTER TYPE "team"."employment_status" OWNER TO "postgres";


CREATE TYPE "team"."professional_status" AS ENUM (
    'ACTIVE',
    'INACTIVE'
);


ALTER TYPE "team"."professional_status" OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "absence"."reject_event_mutation"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
begin
  raise exception 'absence events are append-only (attempted %)', TG_OP using errcode = '55000';
end;
$$;


ALTER FUNCTION "absence"."reject_event_mutation"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "attendance"."reject_event_mutation"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
begin
  raise exception 'attendance events are append-only (attempted %)', TG_OP using errcode = '55000';
end;
$$;


ALTER FUNCTION "attendance"."reject_event_mutation"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "availability"."assert_course_allocation_integrity"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
begin
  if new.source_type = 'COURSE_SESSION' and new.status = 'ACTIVE' then
    if to_regclass('courses.course_sessions') is not null then
      if not exists (
        select 1 from courses.course_sessions s
        where s.id = new.source_id
          and s.business_id = new.business_id
          and s.instructor_staff_member_id = new.staff_member_id
          and s.status in ('CONFIRMED', 'RESCHEDULED')
      ) then
        raise exception 'COURSE_SESSION allocation has no confirmed session'
          using errcode = '23514';
      end if;
    end if;
  end if;
  return new;
end $$;


ALTER FUNCTION "availability"."assert_course_allocation_integrity"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "availability"."course_session_absence_conflicts"("p_business_id" "uuid", "p_staff_member_id" "uuid", "p_local_date" "date", "p_start_minute" integer, "p_end_minute" integer) RETURNS TABLE("id" "uuid", "reason_code" "text", "local_date" "date")
    LANGUAGE "sql" STABLE
    AS $$
  select u.id, u.source_type::text, u.local_date
  from team.staff_effective_unavailability u
  where u.business_id = p_business_id
    and u.staff_member_id = p_staff_member_id
    and u.released_at is null
    and u.local_date = p_local_date
    and u.start_minute < p_end_minute
    and p_start_minute < u.end_minute;
$$;


ALTER FUNCTION "availability"."course_session_absence_conflicts"("p_business_id" "uuid", "p_staff_member_id" "uuid", "p_local_date" "date", "p_start_minute" integer, "p_end_minute" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "availability"."create_business_guard"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
  insert into availability.business_guards(business_id) values (new.id)
  on conflict do nothing;
  return new;
end;
$$;


ALTER FUNCTION "availability"."create_business_guard"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "booking"."assert_reservation_allocation_integrity"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
declare
  reservation booking.reservations%ROWTYPE;
  allocation availability.resource_allocations%ROWTYPE;
  active_count bigint;
begin
  if TG_TABLE_NAME = 'reservations' then
    if TG_OP = 'DELETE' then
      raise exception 'reservations cannot be deleted' using errcode = '55000';
    end if;
    reservation := NEW;
    if reservation.status = 'CONFIRMED' then
      select count(*) into active_count
        from availability.resource_allocations a
       where a.business_id = reservation.business_id
         and a.source_type = 'RESERVATION'
         and a.source_id = reservation.id
         and a.status = 'ACTIVE';
      if active_count <> 1 then
        raise exception 'CONFIRMED reservation % requires exactly one ACTIVE Allocation (found %)', reservation.id, active_count
          using errcode = '23514';
      end if;
      select * into allocation
        from availability.resource_allocations a
       where a.business_id = reservation.business_id
         and a.source_type = 'RESERVATION'
         and a.source_id = reservation.id
         and a.status = 'ACTIVE';
      if allocation.staff_member_id <> reservation.staff_member_id
         or allocation.occupied_start_at <> reservation.occupied_starts_at
         or allocation.occupied_end_at   <> reservation.occupied_ends_at
         or allocation.visible_start_at  <> reservation.starts_at
         or allocation.visible_end_at    <> reservation.ends_at
         or allocation.local_date        <> reservation.business_local_date then
        raise exception 'Allocation for reservation % does not match Business/Staff/interval/local_date', reservation.id
          using errcode = '23514';
      end if;
    elsif reservation.status in ('CANCELLED','NO_SHOW') then
      select count(*) into active_count
        from availability.resource_allocations a
       where a.business_id = reservation.business_id
         and a.source_type = 'RESERVATION'
         and a.source_id = reservation.id
         and a.status = 'ACTIVE';
      if active_count <> 0 then
        raise exception '% reservation % must not retain ACTIVE Allocations (found %)', reservation.status, reservation.id, active_count
          using errcode = '23514';
      end if;
    end if;
    return NEW;
  else
    -- availability.resource_allocations
    if TG_OP = 'DELETE' then
      raise exception 'resource_allocations cannot be deleted' using errcode = '55000';
    end if;
    allocation := NEW;
    if allocation.source_type = 'RESERVATION' and allocation.status = 'ACTIVE' then
      select * into reservation
        from booking.reservations r
       where r.business_id = allocation.business_id
         and r.id = allocation.source_id;
      if not found or reservation.status <> 'CONFIRMED'
         or reservation.staff_member_id <> allocation.staff_member_id
         or reservation.occupied_starts_at <> allocation.occupied_start_at
         or reservation.occupied_ends_at   <> allocation.occupied_end_at then
        raise exception 'ACTIVE RESERVATION Allocation % requires a matching CONFIRMED reservation', allocation.id
          using errcode = '23514';
      end if;
    end if;
    return NEW;
  end if;
end;
$$;


ALTER FUNCTION "booking"."assert_reservation_allocation_integrity"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "booking"."reject_event_mutation"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
begin
  raise exception 'reservation_events is append-only' using errcode = '55000';
end;
$$;


ALTER FUNCTION "booking"."reject_event_mutation"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "business"."reject_booking_policy_version_update"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
begin
  raise exception 'Booking Policy versions are immutable' using errcode = '55000';
end;
$$;


ALTER FUNCTION "business"."reject_booking_policy_version_update"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "cash"."guard_closed_session"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
begin
  if old.status = 'CLOSED' then
    raise exception 'Una sesión de caja cerrada es inmutable' using errcode = '23514';
  end if;
  return new;
end $$;


ALTER FUNCTION "cash"."guard_closed_session"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "cash"."guard_movement_immutability"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
begin
  raise exception 'Los movimientos de caja son append-only' using errcode = '23514';
end $$;


ALTER FUNCTION "cash"."guard_movement_immutability"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "cash"."guard_movement_into_closed_session"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
declare session_status text;
begin
  select status into session_status from cash.cash_sessions
   where business_id = new.business_id and id = new.cash_session_id;
  if session_status is null then
    raise exception 'La sesión de caja no existe en este negocio' using errcode = '23503';
  end if;
  if session_status <> 'OPEN' then
    raise exception 'La sesión de caja está cerrada: no admite movimientos' using errcode = '23514';
  end if;
  return new;
end $$;


ALTER FUNCTION "cash"."guard_movement_into_closed_session"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "catalog"."reject_terms_update"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
begin
  raise exception 'Commercial Terms versions are immutable' using errcode = '55000';
end;
$$;


ALTER FUNCTION "catalog"."reject_terms_update"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "checkout"."guard_status_regression"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
begin
  if old.status = 'DELIVERED' and new.status <> 'DELIVERED' and new.status <> 'RESOLVED' then
    raise exception 'Un checkout entregado no vuelve a un estado previo' using errcode = '23514';
  end if;
  if old.status = 'DELIVERY_PENDING' and new.status = 'DELIVERED' and new.money_operation_id is null then
    raise exception 'No se puede entregar sin dinero confirmado' using errcode = '23514';
  end if;
  return new;
end $$;


ALTER FUNCTION "checkout"."guard_status_regression"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "corrections"."guard_immutability"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
begin
  -- La transición PENDING → APPLIED ocurre DENTRO de la misma transacción
  -- de creación, una vez que el efecto de la corrección fue confirmado.
  -- Es la materialización del hecho, no una reescritura de historia.
  if tg_op='UPDATE' and old.status='PENDING' and new.status='APPLIED'
     and (new.business_id,new.operation_id,new.type,new.target_type,new.target_id,
          new.reason,new.evidence_reference,new.before_snapshot,new.actor_account_id,new.created_at)
         is not distinct from
         (old.business_id,old.operation_id,old.type,old.target_type,old.target_id,
          old.reason,old.evidence_reference,old.before_snapshot,old.actor_account_id,old.created_at) then
    return new;
  end if;
  raise exception 'Las correcciones conservan la historia: son append-only' using errcode = '23514';
end $$;


ALTER FUNCTION "corrections"."guard_immutability"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "courses"."assert_session_allocation_integrity"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
begin
  if new.status in ('CONFIRMED', 'RESCHEDULED') then
    if not exists (
      select 1 from availability.resource_allocations a
      where a.business_id = new.business_id
        and a.source_type = 'COURSE_SESSION'
        and a.source_id = new.id
        and a.staff_member_id = new.instructor_staff_member_id
        and a.status = 'ACTIVE'
        and a.occupied_start_at = new.occupied_start_at
        and a.occupied_end_at = new.occupied_end_at
    ) then
      raise exception 'CONFIRMED session without active allocation'
        using errcode = '23514';
    end if;
  elsif new.status in ('SCHEDULED', 'CANCELLED', 'COMPLETED') then
    if exists (
      select 1 from availability.resource_allocations a
      where a.business_id = new.business_id
        and a.source_type = 'COURSE_SESSION'
        and a.source_id = new.id
        and a.status = 'ACTIVE'
    ) then
      raise exception 'Non-active session retains an active allocation'
        using errcode = '23514';
    end if;
  end if;
  return new;
end $$;


ALTER FUNCTION "courses"."assert_session_allocation_integrity"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "courses"."reject_event_mutation"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
begin
  raise exception 'Course events are append-only' using errcode = '23514';
end $$;


ALTER FUNCTION "courses"."reject_event_mutation"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "econ"."reject_settlement_mutation"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
begin
  if tg_op = 'DELETE' then
    raise exception 'CLOSED_SNAPSHOT is immutable' using errcode = '23514';
  end if;

  if (to_jsonb(new) - array['status','payable_obligation_id','receivable_obligation_id'])
       is distinct from (to_jsonb(old) - array['status','payable_obligation_id','receivable_obligation_id'])
     or (old.status = 'ADJUSTED' and new.status <> 'ADJUSTED')
     or (old.payable_obligation_id is not null and new.payable_obligation_id is distinct from old.payable_obligation_id)
     or (old.receivable_obligation_id is not null and new.receivable_obligation_id is distinct from old.receivable_obligation_id) then
    raise exception 'CLOSED_SNAPSHOT is immutable' using errcode = '23514';
  end if;

  if (new.payable_obligation_id is distinct from old.payable_obligation_id and not exists (
        select 1 from obligations.expense_obligations o where o.business_id=new.business_id and o.id=new.payable_obligation_id
          and o.settlement_id=new.id and o.operation_id=new.operation_id and o.kind='PAYABLE'
          and o.amount_minor=new.total_payable_minor
      )) or (new.receivable_obligation_id is distinct from old.receivable_obligation_id and not exists (
        select 1 from obligations.expense_obligations o where o.business_id=new.business_id and o.id=new.receivable_obligation_id
          and o.settlement_id=new.id and o.operation_id=new.operation_id and o.kind='RECEIVABLE'
          and o.amount_minor=new.total_receivable_minor
      )) then
    raise exception 'Settlement obligation must be traceable to the original close' using errcode = '23514';
  end if;
  return new;
end $$;


ALTER FUNCTION "econ"."reject_settlement_mutation"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "iam"."valid_owner_count"("target_business" "uuid") RETURNS bigint
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
  select count(*) from iam.role_assignments ra
  join team.staff_members sm on sm.id = ra.staff_member_id and sm.business_id = ra.business_id
  join iam.user_accounts ua on ua.person_id = sm.person_id
  where ra.business_id = target_business and ra.role = 'OWNER' and ra.revoked_at is null
    and ra.effective_at is not null and sm.employment_status = 'ACTIVE'
    and sm.access_status = 'ACTIVE' and ua.status = 'ACTIVE' and ua.auth_user_id is not null
$$;


ALTER FUNCTION "iam"."valid_owner_count"("target_business" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "inventory"."guard_commitment"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
declare physical_units bigint; reserved_units bigint;
begin
 perform pg_advisory_xact_lock(hashtextextended(new.business_id::text,404));
 if tg_op='UPDATE' then
   if old.state in ('RELEASED','DELIVERED') and new.state='ACTIVE' then raise exception 'Terminal commitment cannot reactivate' using errcode='23514'; end if;
   if old.state='DELIVERED' and new is distinct from old then raise exception 'Delivered commitment is immutable' using errcode='23514'; end if;
   if (new.business_id,new.sku,new.location_id,new.quantity,new.source_reference,new.operation_id) is distinct from (old.business_id,old.sku,old.location_id,old.quantity,old.source_reference,old.operation_id) then raise exception 'Commitment identity is immutable' using errcode='23514'; end if;
 end if;
 if new.state='ACTIVE' and tg_op='INSERT' then
   select coalesce(sum(physical),0) into physical_units from inventory.positions where business_id=new.business_id and sku=new.sku and location_id=new.location_id and purpose='SALE';
   select coalesce(sum(quantity),0) into reserved_units from inventory.commitments where business_id=new.business_id and sku=new.sku and location_id=new.location_id and state='ACTIVE';
   if physical_units-reserved_units<new.quantity then raise exception 'Insufficient sellable stock' using errcode='23514'; end if;
 end if;
 return new;
end $$;


ALTER FUNCTION "inventory"."guard_commitment"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "inventory"."guard_count"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
declare p inventory.positions;
begin
 perform pg_advisory_xact_lock(hashtextextended(new.business_id::text,404));
 select * into p from inventory.positions where business_id=new.business_id and sku=new.sku and location_id=new.location_id and purpose=new.purpose;
 if new.reference_version<>coalesce(p.version,0) or new.reference_quantity<>coalesce(p.physical,0) then raise exception 'Count reference must match current position' using errcode='23514'; end if;
 return new;
end $$;


ALTER FUNCTION "inventory"."guard_count"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "inventory"."guard_item_dimensions"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
begin
 perform pg_advisory_xact_lock(hashtextextended(new.business_id::text,404));
 if tg_op='UPDATE' then
   if (new.business_id,new.id,new.sku,new.parent_id,new.unit) is distinct from (old.business_id,old.id,old.sku,old.parent_id,old.unit) then raise exception 'Item stock identity is immutable' using errcode='23514'; end if;
   if new.use<>'MIXED' and exists(select 1 from inventory.positions where business_id=new.business_id and sku=new.sku and purpose<>new.use and physical<>0) then raise exception 'Reallocate physical partitions before changing item use' using errcode='23514'; end if;
 end if;
 return new;
end $$;


ALTER FUNCTION "inventory"."guard_item_dimensions"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "inventory"."guard_location_history"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
begin
 perform pg_advisory_xact_lock(hashtextextended(old.business_id::text,404));
 if (new.business_id,new.id) is distinct from (old.business_id,old.id) then raise exception 'Location identity is immutable' using errcode='23514'; end if;
 if new.staff_member_id is distinct from old.staff_member_id and exists(select 1 from inventory.entries where business_id=old.business_id and location_id=old.id) then raise exception 'Historical physical attribution is immutable' using errcode='23514'; end if;
 return new;
end $$;


ALTER FUNCTION "inventory"."guard_location_history"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "inventory"."guard_projection"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
begin
 if pg_trigger_depth()<2 then raise exception 'Positions are projections of entries' using errcode='23514'; end if;
 return coalesce(new,old);
end $$;


ALTER FUNCTION "inventory"."guard_projection"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "inventory"."immutable"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
begin raise exception 'Inventory history is append-only' using errcode='23514'; end $$;


ALTER FUNCTION "inventory"."immutable"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "inventory"."project_entry"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
declare p inventory.positions; item_use text; op_status text;
begin
 -- Same lock as application commands; covers direct SQL and missing positions.
 perform pg_advisory_xact_lock(hashtextextended(new.business_id::text,404));
 select use into item_use from inventory.items where business_id=new.business_id and sku=new.sku;
 if (item_use='SALE' and new.purpose<>'SALE') or (item_use='INTERNAL' and new.purpose<>'INTERNAL') then
   raise exception 'Invalid use partition' using errcode='23514';
 end if;
 select o.status::text into op_status from inventory.movements m join system.operation_attempts o on o.operation_id=m.operation_id where m.id=new.movement_id;
 if op_status<>'STARTED' then raise exception 'Cannot append to a completed operation' using errcode='23514'; end if;
 insert into inventory.positions(business_id,sku,location_id,purpose) values(new.business_id,new.sku,new.location_id,new.purpose) on conflict do nothing;
 select * into p from inventory.positions where business_id=new.business_id and sku=new.sku and location_id=new.location_id and purpose=new.purpose for update;
 if new.position_version<>p.version+1 then raise exception 'Stale position version' using errcode='23514'; end if;
 update inventory.positions set physical=physical+new.delta,version=version+1 where business_id=new.business_id and sku=new.sku and location_id=new.location_id and purpose=new.purpose;
 return new;
end $$;


ALTER FUNCTION "inventory"."project_entry"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "inventory"."validate_adjustment"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
declare c inventory.counts; count_delta bigint;
begin
 select * into c from inventory.counts where business_id=new.business_id and id=new.count_id;
 count_delta=c.observed-c.reference_quantity;
 if (count_delta=0)<>(new.movement_id is null) then raise exception 'Adjustment effect must match count difference' using errcode='23514'; end if;
 if count_delta<>0 and not exists(select 1 from inventory.movements m join inventory.entries e on e.movement_id=m.id where m.id=new.movement_id and m.kind='ADJUSTMENT' and m.source_reference=c.id::text and e.sku=c.sku and e.location_id=c.location_id and e.purpose=c.purpose and e.delta=count_delta and e.position_version=c.reference_version+1) then raise exception 'Adjustment must use the observed position and version' using errcode='23514'; end if;
 return null;
end $$;


ALTER FUNCTION "inventory"."validate_adjustment"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "inventory"."validate_consumption"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
begin
 if not exists(select 1 from inventory.movements where id=new.movement_id and kind='CONSUMPTION') then raise exception 'Invalid consumption movement' using errcode='23514'; end if;
 if new.attendance_id is not null and not exists(select 1 from attendance.attendances where business_id=new.business_id and id=new.attendance_id and status in ('COMPLETED','PARTIAL','INTERRUPTED') and attended_by_staff_member_id=new.used_by_staff_member_id and revision=new.attendance_revision) then raise exception 'Invalid attendance reference' using errcode='23514'; end if;
 return null;
end $$;


ALTER FUNCTION "inventory"."validate_consumption"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "inventory"."validate_movement"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
declare m inventory.movements; n integer; total bigint; invalid boolean;
begin
 select * into m from inventory.movements where id=new.id;
 select count(*),sum(delta) into n,total from inventory.entries where movement_id=m.id;
 if n=0 then raise exception 'Movement requires physical entries' using errcode='23514'; end if;
 if m.kind in ('TRANSFER','REALLOCATE') then
   if n<>2 or total<>0 then raise exception 'Transfer must conserve physical total' using errcode='23514'; end if;
   select count(distinct sku)<>1 or count(distinct location_id)<>(case when m.kind='TRANSFER' then 2 else 1 end)
     or count(distinct purpose)<>(case when m.kind='REALLOCATE' then 2 else 1 end) into invalid from inventory.entries where movement_id=m.id;
   if invalid then raise exception 'Invalid transfer dimensions' using errcode='23514'; end if;
 end if;
 if m.kind in ('OPENING','RECEIPT','RETURN') and exists(select 1 from inventory.entries where movement_id=m.id and delta<0) then raise exception 'Inbound sign' using errcode='23514'; end if;
 if m.kind in ('CONSUMPTION','LOSS','ISSUE','DELIVERY') and exists(select 1 from inventory.entries where movement_id=m.id and delta>0) then raise exception 'Outbound sign' using errcode='23514'; end if;
 if m.kind='CONSUMPTION' and (n<>1 or not exists(select 1 from inventory.consumptions where movement_id=m.id)) then raise exception 'Consumption requires exactly one physical effect and reference' using errcode='23514'; end if;
 if m.kind='CORRECTION' and exists(
   (select sku,location_id,purpose,-sum(delta) d from inventory.entries where movement_id=m.corrects_id group by sku,location_id,purpose
    except select sku,location_id,purpose,sum(delta) from inventory.entries where movement_id=m.id group by sku,location_id,purpose)
   union all
   (select sku,location_id,purpose,sum(delta) from inventory.entries where movement_id=m.id group by sku,location_id,purpose
    except select sku,location_id,purpose,-sum(delta) from inventory.entries where movement_id=m.corrects_id group by sku,location_id,purpose)
 ) then raise exception 'Correction must compensate original' using errcode='23514'; end if;
 if not exists(select 1 from system.operation_attempts where operation_id=m.operation_id and status='SUCCEEDED' and actor_account_id=m.actor_account_id) then raise exception 'Movement requires confirmed matching operation' using errcode='23514'; end if;
 if not exists(select 1 from system.audit_events where operation_id=m.operation_id and business_id=m.business_id) then raise exception 'Movement requires audit' using errcode='23514'; end if;
 return null;
end $$;


ALTER FUNCTION "inventory"."validate_movement"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "inventory"."validate_physical_event"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
declare e record; prior integer;
begin
 for e in select en.*,p.physical from inventory.entries en join inventory.positions p using(business_id,sku,location_id,purpose) where en.movement_id=new.id loop
   if new.kind='OPENING' then
     select count(*) into prior from inventory.entries where business_id=e.business_id and sku=e.sku and location_id=e.location_id and purpose=e.purpose and position_version<e.position_version;
     if prior<>0 then raise exception 'Opening requires a position without history' using errcode='23514'; end if;
   end if;
   if new.kind in ('CONSUMPTION','LOSS') and e.physical<0 and not new.discrepancy then raise exception 'Negative physical fact requires discrepancy' using errcode='23514'; end if;
   if new.kind in ('TRANSFER','REALLOCATE','ISSUE','DELIVERY') and e.delta<0 and e.physical<0 then raise exception 'Insufficient physical stock' using errcode='23514'; end if;
 end loop;
 if new.kind='RETURN' and new.source_reference is null then raise exception 'Physical return requires causal reference' using errcode='23514'; end if;
 if new.kind='ADJUSTMENT' and not exists(select 1 from inventory.adjustments where movement_id=new.id) then raise exception 'Adjustment requires a count' using errcode='23514'; end if;
 if new.kind='DELIVERY' and not exists(select 1 from inventory.commitments where delivery_movement_id=new.id and state='DELIVERED') then raise exception 'Delivery requires its commitment' using errcode='23514'; end if;
 return null;
end $$;


ALTER FUNCTION "inventory"."validate_physical_event"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "money"."check_new_refund_lineage"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
declare total bigint;
begin
  if new.kind <> 'REFUND' then return new; end if;
  select coalesce(sum(amount_minor),0) into total from money.refund_attributions
    where business_id=new.business_id and refund_id=new.id;
  if total <> new.amount_minor or exists (
    select 1 from money.refund_attributions a join money.money_allocations o
      on o.business_id=a.business_id and o.id=a.original_allocation_id
    where a.business_id=new.business_id and a.refund_id=new.id and o.money_operation_id<>new.refund_of_id
  ) then
    raise exception 'La devolución requiere distribución exacta sobre el cobro original' using errcode='23514';
  end if;
  select coalesce(sum(amount_minor),0) into total from money.money_components
    where business_id=new.business_id and money_operation_id=new.id and refund_of_component_id is not null;
  if total <> new.amount_minor or exists (select 1 from money.money_components
    where business_id=new.business_id and money_operation_id=new.id and refund_of_component_id is null) then
    raise exception 'La devolución requiere componentes originales explícitos' using errcode='23514';
  end if;
  return new;
end $$;


ALTER FUNCTION "money"."check_new_refund_lineage"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "money"."guard_allocation_immutability"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
begin
  raise exception 'Las asignaciones de dinero son inmutables' using errcode = '23514';
end $$;


ALTER FUNCTION "money"."guard_allocation_immutability"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "money"."guard_component_immutability"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
begin
  if tg_op = 'DELETE' then
    raise exception 'Los componentes de dinero no se borran' using errcode = '23514';
  end if;
  if (new.business_id, new.money_operation_id, new.position, new.method, new.amount_minor,
      new.tendered_minor, new.change_minor, new.currency)
     is distinct from
     (old.business_id, old.money_operation_id, old.position, old.method, old.amount_minor,
      old.tendered_minor, old.change_minor, old.currency) then
    raise exception 'El importe y el medio de un componente de dinero son inmutables' using errcode = '23514';
  end if;
  if old.outcome = 'CONFIRMED' and new.outcome <> 'CONFIRMED' then
    raise exception 'Un componente de dinero confirmado no se degrada' using errcode = '23514';
  end if;
  if old.outcome = 'UNKNOWN' and new.outcome = 'PENDING' then
    raise exception 'Un resultado desconocido no se degrada a pendiente' using errcode = '23514';
  end if;
  return new;
end $$;


ALTER FUNCTION "money"."guard_component_immutability"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "money"."guard_operation_immutability"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
begin
  if (new.kind, new.amount_minor, new.refund_of_id, new.currency, new.business_id)
     is distinct from
     (old.kind, old.amount_minor, old.refund_of_id, old.currency, old.business_id) then
    raise exception 'El importe y el origen de una operación de dinero son inmutables' using errcode = '23514';
  end if;
  if old.status = 'SUCCEEDED' and new.status <> 'SUCCEEDED' then
    raise exception 'Una operación de dinero confirmada no se degrada' using errcode = '23514';
  end if;
  if old.status = 'PROVEN_FAILED' and new.status <> 'PROVEN_FAILED' then
    raise exception 'Un fallo probado no se degrada' using errcode = '23514';
  end if;
  if new.confirmed_minor < 0 then
    raise exception 'El dinero confirmado no puede ser negativo' using errcode = '23514';
  end if;
  return new;
end $$;


ALTER FUNCTION "money"."guard_operation_immutability"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "money"."guard_refund_component_lineage"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
declare refund money.money_operations; source money.money_components;
begin
  if tg_op = 'UPDATE' then
    if new.refund_of_component_id is distinct from old.refund_of_component_id then
      raise exception 'El linaje del componente es inmutable' using errcode='23514';
    end if;
    return new;
  end if;
  if new.refund_of_component_id is null then return new; end if;
  select * into refund from money.money_operations where business_id=new.business_id and id=new.money_operation_id;
  select * into source from money.money_components where business_id=new.business_id and id=new.refund_of_component_id;
  if refund.kind <> 'REFUND' or source.money_operation_id is distinct from refund.refund_of_id
     or source.outcome <> 'CONFIRMED' or source.method <> new.method or new.outcome <> 'CONFIRMED' then
    raise exception 'El componente devuelto debe conservar origen confirmado y medio real' using errcode='23514';
  end if;
  if length(trim(coalesce(new.evidence_reference,''))) < 3 then
    raise exception 'Toda devolución requiere evidencia del reintegro' using errcode='23514';
  end if;
  if new.method <> 'CASH' and length(trim(coalesce(new.external_reference,''))) < 3 then
    raise exception 'La devolución externa requiere referencia operativa' using errcode='23514';
  end if;
  return new;
end $$;


ALTER FUNCTION "money"."guard_refund_component_lineage"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "obligations"."guard_payment_immutability"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
begin
  raise exception 'Los pagos de obligación son inmutables' using errcode = '23514';
end $$;


ALTER FUNCTION "obligations"."guard_payment_immutability"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "obligations"."guard_unknown_amount"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
begin
  if old.amount_state = 'UNKNOWN_AMOUNT' and new.status = 'SETTLED' then
    raise exception 'Una obligación de importe desconocido no puede marcarse como saldada' using errcode = '23514';
  end if;
  if old.amount_state = 'UNKNOWN_AMOUNT' and new.amount_minor is not null and old.status = 'SETTLED' then
    raise exception 'Una obligación de importe desconocido no puede pasar a saldada' using errcode = '23514';
  end if;
  return new;
end $$;


ALTER FUNCTION "obligations"."guard_unknown_amount"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "orders"."assert_complete_lines"("p_order_id" "uuid", "p_business_id" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE
    AS $$
  select (select count(*) from orders.order_lines
           where business_id = p_business_id and order_id = p_order_id) between 1 and 50
     and not exists (
       select 1 from orders.order_lines l
        where l.business_id = p_business_id
          and l.order_id = p_order_id
          and not exists (
            select 1 from inventory.commitments c
             where c.business_id = p_business_id
               and c.source_reference = 'order:' || p_order_id::text
               and c.sku = l.sku
               and c.location_id is not distinct from l.location_id
               and c.quantity = l.quantity
               and c.state = 'ACTIVE'));
$$;


ALTER FUNCTION "orders"."assert_complete_lines"("p_order_id" "uuid", "p_business_id" "uuid") OWNER TO "postgres";


COMMENT ON FUNCTION "orders"."assert_complete_lines"("p_order_id" "uuid", "p_business_id" "uuid") IS 'Q13: dentro de la Tx de order.confirm, toda línea debe tener su compromiso ACTIVO exacto. El resultado se revierte entero si falla una línea.';



CREATE OR REPLACE FUNCTION "orders"."assert_single_delivery"("p_order_id" "uuid", "p_business_id" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE
    AS $$
  select (select count(*) from inventory.movements m
           where m.business_id = p_business_id
             and m.kind = 'DELIVERY'
             and m.source_reference = 'order:' || p_order_id::text) = 1;
$$;


ALTER FUNCTION "orders"."assert_single_delivery"("p_order_id" "uuid", "p_business_id" "uuid") OWNER TO "postgres";


COMMENT ON FUNCTION "orders"."assert_single_delivery"("p_order_id" "uuid", "p_business_id" "uuid") IS 'Q39: exactamente un movimiento físico de entrega por pedido. Nunca entrega parcial.';



CREATE OR REPLACE FUNCTION "orders"."assert_single_sale"("p_order_id" "uuid", "p_business_id" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE
    AS $$
  select exists (
    select 1 from orders.product_orders o
      join sales.sales s on s.business_id = o.business_id and s.id = o.sale_id
     where o.business_id = p_business_id and o.id = p_order_id and s.source = 'DIRECT'
  );
$$;


ALTER FUNCTION "orders"."assert_single_sale"("p_order_id" "uuid", "p_business_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "orders"."guard_checkout_source"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $_$
begin
  -- Los checkouts H05 históricos usan `checkout:<id>` y NO se tocan.
  if new.source_reference is null or new.source_reference not like 'order:%' then
    return new;
  end if;
  -- Validar el formato ANTES de split_part para no convertir un valor
  -- arbitrario en UUID (evita excepción 22P02 y enumeración).
  if new.source_reference !~ '^order:[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89aAbB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$' then
    raise exception 'Invalid order source_reference format' using errcode='23514';
  end if;
  if not exists (
    select 1 from orders.product_orders o
     where o.business_id = new.business_id
       and o.id = split_part(new.source_reference, ':', 2)::uuid
  ) then
    raise exception 'Order source_reference does not belong to this business' using errcode='23514';
  end if;
  return new;
end $_$;


ALTER FUNCTION "orders"."guard_checkout_source"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "orders"."guard_confirmed_line"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
begin
  -- D13: corrección = cancelar + nueva solicitud; nunca edición silenciosa.
  if old.confirmed_at is not null then
    raise exception 'Confirmed order line is immutable' using errcode='23514';
  end if;
  return coalesce(new, old);
end $$;


ALTER FUNCTION "orders"."guard_confirmed_line"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "orders"."guard_delivered"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
declare
  mstatus text;
  exc     boolean;
begin
  if new.status <> 'DELIVERED' or new.status = old.status then return new; end if;
  if new.sale_id is null or new.checkout_id is null then
    raise exception 'DELIVERED requires Sale and Checkout' using errcode='23514';
  end if;

  select m.status::text into mstatus
    from money.money_operations m
    join checkout.checkouts c
      on c.business_id = m.business_id and c.money_operation_id = m.id
   where c.business_id = new.business_id and c.id = new.checkout_id;

  -- La excepción D22 NO se satisface con la mera existencia de un evento
  -- UNKNOWN: exige autorización registrada y verificable, hecho físico real
  -- y actor que la emitió (F01 §26, cierre P0-2 design).
  select exists (
    select 1 from system.audit_events e
     where e.business_id = new.business_id
       and e.resource_id = new.id
       and e.action = 'order.incident.exception_d22'
       and e.outcome = 'UNKNOWN'
       and e.changes ? 'authorizedBy'
       and e.changes ? 'deliveryMovementId'
       and e.changes ? 'moneyOperationId'
  ) into exc;

  if coalesce(mstatus,'') <> 'SUCCEEDED' and not coalesce(exc, false) then
    raise exception 'DELIVERED requires confirmed money or documented D22 incident' using errcode='23514';
  end if;
  return new;
end $$;


ALTER FUNCTION "orders"."guard_delivered"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "orders"."guard_transition"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
declare allowed text[];
begin
  if tg_op <> 'UPDATE' or new.status = old.status then return new; end if;
  allowed := case old.status
    when 'REQUESTED' then array['CONFIRMED','REJECTED','CANCELLED']
    when 'CONFIRMED' then array['PREPARING','CANCELLED']
    when 'PREPARING' then array['READY','CANCELLED']
    when 'READY'     then array['DELIVERED','CANCELLED']
    else array[]::text[] end;
  if not (new.status = any(allowed)) then
    raise exception 'Invalid order transition % -> %', old.status, new.status using errcode='23514';
  end if;
  if old.status in ('DELIVERED','REJECTED','CANCELLED') then
    raise exception 'Terminal order state is immutable' using errcode='23514';
  end if;
  -- CAS: toda mutación de estado incrementa exactamente una revisión.
  if new.revision <> old.revision + 1 then
    raise exception 'Stale order revision' using errcode='23514';
  end if;
  return new;
end $$;


ALTER FUNCTION "orders"."guard_transition"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."rls_auto_enable"() RETURNS "event_trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog'
    AS $$
DECLARE
  cmd record;
  tbl name;
BEGIN
  FOR cmd IN
    SELECT *
    FROM pg_event_trigger_ddl_commands()
    WHERE command_tag IN ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
      AND object_type IN ('table','partitioned table')
  LOOP
     IF cmd.schema_name IS NOT NULL AND cmd.schema_name IN ('public') AND cmd.schema_name NOT IN ('pg_catalog','information_schema') AND cmd.schema_name NOT LIKE 'pg_toast%' AND cmd.schema_name NOT LIKE 'pg_temp%' THEN
      BEGIN
        SELECT c.relname INTO tbl FROM pg_catalog.pg_class c WHERE c.oid = cmd.objid;
        EXECUTE format('alter table if exists %I.%I enable row level security', cmd.schema_name, tbl);
        RAISE LOG 'rls_auto_enable: enabled RLS on %', cmd.object_identity;
      EXCEPTION
        WHEN OTHERS THEN
          RAISE LOG 'rls_auto_enable: failed to enable RLS on %', cmd.object_identity;
      END;
     ELSE
        RAISE LOG 'rls_auto_enable: skip % (either system schema or not in enforced list: %.)', cmd.object_identity, cmd.schema_name;
     END IF;
  END LOOP;
END;
$$;


ALTER FUNCTION "public"."rls_auto_enable"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "sales"."guard_confirmed_sale"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
begin
  if old.status = 'CONFIRMED' then
    if (new.status <> 'CANCELLED' and new.status <> 'CONFIRMED') then
      raise exception 'Una venta confirmada sólo puede confirmarse o anularse' using errcode = '23514';
    end if;
    if new.total_minor is distinct from old.total_minor and new.status = 'CONFIRMED' then
      -- Un cambio de total es legítimo SOLO si existe una corrección
      -- trazable para esta venta en la misma transacción (D14/D26).
      if not exists (
        select 1 from corrections.corrections c
         where c.business_id = new.business_id and c.target_type = 'SALE'
           and c.target_id = new.id and c.status in ('PENDING','APPLIED')
      ) then
        raise exception 'El total de una venta confirmada se modifica sólo mediante una corrección trazable' using errcode = '23514';
      end if;
    end if;
    if new.status = 'CONFIRMED'
       and (new.currency is distinct from old.currency or new.source is distinct from old.source
            or new.attendance_id is distinct from old.attendance_id) then
      raise exception 'El origen causal y la moneda de una venta confirmada son inmutables' using errcode = '23514';
    end if;
  end if;
  if new.revision < old.revision then
    raise exception 'La revisión de una venta no retrocede' using errcode = '23514';
  end if;
  return new;
end $$;


ALTER FUNCTION "sales"."guard_confirmed_sale"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "sales"."guard_line_immutability"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
begin
  if tg_op = 'DELETE' then
    raise exception 'Las líneas de venta no se borran: se corrigen con trazabilidad' using errcode = '23514';
  end if;
  if (new.business_id, new.sale_id, new.revision, new.position, new.kind, new.service_id, new.sku,
      new.location_id, new.name, new.quantity, new.unit_price_minor, new.discount_minor,
      new.line_total_minor, new.currency, new.duration_minutes, new.snapshot_at)
     is distinct from
     (old.business_id, old.sale_id, old.revision, old.position, old.kind, old.service_id, old.sku,
      old.location_id, old.name, old.quantity, old.unit_price_minor, old.discount_minor,
      old.line_total_minor, old.currency, old.duration_minutes, old.snapshot_at) then
    raise exception 'El contenido comercial de una línea de venta es inmutable' using errcode = '23514';
  end if;
  if new.superseded_at is not null and old.superseded_at is not null then
    raise exception 'Una línea de venta superada no vuelve a estar vigente' using errcode = '23514';
  end if;
  return new;
end $$;


ALTER FUNCTION "sales"."guard_line_immutability"() OWNER TO "postgres";

SET default_tablespace = '';

SET default_table_access_method = "heap";


CREATE TABLE IF NOT EXISTS "absence"."absence_events" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "absence_request_id" "uuid" NOT NULL,
    "sequence" bigint NOT NULL,
    "event_type" "text" NOT NULL,
    "operation_id" "uuid" NOT NULL,
    "principal_type" "text" NOT NULL,
    "actor_account_id" "uuid",
    "staff_member_id" "uuid",
    "occurred_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "before_revision" bigint,
    "after_revision" bigint,
    "changes" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "reason_code" "text",
    CONSTRAINT "absence_events_event_type_check" CHECK (("event_type" = ANY (ARRAY['ABSENCE_REQUESTED'::"text", 'ABSENCE_APPROVED'::"text", 'ABSENCE_REJECTED'::"text", 'ABSENCE_WITHDRAWN'::"text", 'ABSENCE_APPLIED'::"text", 'ABSENCE_CONFLICT_DETECTED'::"text", 'ABSENCE_COMMITMENT_RESOLVED'::"text"]))),
    CONSTRAINT "absence_events_sequence_check" CHECK (("sequence" >= 1))
);


ALTER TABLE "absence"."absence_events" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "absence"."absence_requests" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "staff_member_id" "uuid" NOT NULL,
    "requested_by_account_id" "uuid" NOT NULL,
    "created_operation_id" "uuid" NOT NULL,
    "local_date" "date" NOT NULL,
    "start_minute" integer NOT NULL,
    "end_minute" integer NOT NULL,
    "reason" "text",
    "status" "text" DEFAULT 'PENDING'::"text" NOT NULL,
    "revision" bigint DEFAULT 1 NOT NULL,
    "approved_by_account_id" "uuid",
    "approved_at" timestamp with time zone,
    "reject_reason" "text",
    "applied_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "absence_requests_end_minute_check" CHECK ((("end_minute" > 0) AND ("end_minute" <= 1440))),
    CONSTRAINT "absence_requests_interval_check" CHECK (("start_minute" < "end_minute")),
    CONSTRAINT "absence_requests_revision_check" CHECK (("revision" >= 1)),
    CONSTRAINT "absence_requests_start_minute_check" CHECK ((("start_minute" >= 0) AND ("start_minute" < 1440))),
    CONSTRAINT "absence_requests_status_check" CHECK (("status" = ANY (ARRAY['PENDING'::"text", 'APPROVED'::"text", 'APPLIED'::"text", 'REJECTED'::"text", 'WITHDRAWN'::"text"])))
);


ALTER TABLE "absence"."absence_requests" OWNER TO "postgres";


COMMENT ON TABLE "absence"."absence_requests" IS 'H03.U06 CAP-03-07: solicitud de ausencia. PENDING no bloquea disponibilidad; APPLIED sí.';



CREATE TABLE IF NOT EXISTS "attendance"."attendance_corrections" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "attendance_id" "uuid" NOT NULL,
    "changed_by_account_id" "uuid" NOT NULL,
    "changed_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "before_snapshot" "jsonb" NOT NULL,
    "after_snapshot" "jsonb" NOT NULL,
    "reason" "text" NOT NULL,
    CONSTRAINT "attendance_corrections_reason_check" CHECK (("length"(TRIM(BOTH FROM "reason")) > 0))
);


ALTER TABLE "attendance"."attendance_corrections" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "attendance"."attendance_events" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "attendance_id" "uuid" NOT NULL,
    "sequence" bigint NOT NULL,
    "event_type" "text" NOT NULL,
    "operation_id" "uuid" NOT NULL,
    "principal_type" "text" NOT NULL,
    "actor_account_id" "uuid",
    "staff_member_id" "uuid",
    "occurred_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "before_revision" bigint,
    "after_revision" bigint,
    "changes" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "reason_code" "text",
    CONSTRAINT "attendance_events_event_type_check" CHECK (("event_type" = ANY (ARRAY['ATTENDANCE_REGISTERED'::"text", 'ATTENDANCE_WALKIN_REGISTERED'::"text", 'ATTENDANCE_COMPLETED'::"text", 'ATTENDANCE_PARTIAL'::"text", 'ATTENDANCE_INTERRUPTED'::"text", 'ATTENDANCE_CORRECTED'::"text"]))),
    CONSTRAINT "attendance_events_sequence_check" CHECK (("sequence" >= 1))
);


ALTER TABLE "attendance"."attendance_events" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "attendance"."attendances" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "reservation_id" "uuid",
    "staff_member_id" "uuid" NOT NULL,
    "attended_by_staff_member_id" "uuid" NOT NULL,
    "client_profile_id" "uuid",
    "walk_in" boolean DEFAULT false NOT NULL,
    "status" "text" DEFAULT 'IN_PROGRESS'::"text" NOT NULL,
    "started_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "finished_at" timestamp with time zone,
    "services_performed_snapshot" "jsonb",
    "contact_snapshot" "jsonb",
    "notes" "text",
    "revision" bigint DEFAULT 1 NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "attendances_requires_reservation_or_walk_in" CHECK ((("reservation_id" IS NOT NULL) OR "walk_in")),
    CONSTRAINT "attendances_revision_check" CHECK (("revision" >= 1)),
    CONSTRAINT "attendances_status_check" CHECK (("status" = ANY (ARRAY['IN_PROGRESS'::"text", 'COMPLETED'::"text", 'PARTIAL'::"text", 'INTERRUPTED'::"text"]))),
    CONSTRAINT "attendances_terminal_finished_check" CHECK (((("status" = 'IN_PROGRESS'::"text") AND ("finished_at" IS NULL)) OR (("status" <> 'IN_PROGRESS'::"text") AND ("finished_at" IS NOT NULL)))),
    CONSTRAINT "attendances_terminal_services_check" CHECK ((("status" = 'IN_PROGRESS'::"text") OR ("services_performed_snapshot" IS NOT NULL))),
    CONSTRAINT "attendances_walk_in_has_no_reservation" CHECK (((NOT "walk_in") OR ("reservation_id" IS NULL))),
    CONSTRAINT "attendances_walk_in_requires_contact" CHECK (((NOT "walk_in") OR ("contact_snapshot" IS NOT NULL)))
);


ALTER TABLE "attendance"."attendances" OWNER TO "postgres";


COMMENT ON TABLE "attendance"."attendances" IS 'H03.U06 CAP-03-08: prestacion real. Distinta de Reservation; walk-in legitimo con reservation_id NULL.';



CREATE TABLE IF NOT EXISTS "availability"."allocation_service_requirements" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "allocation_id" "uuid" NOT NULL,
    "service_id" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "availability"."allocation_service_requirements" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "availability"."business_guards" (
    "business_id" "uuid" NOT NULL,
    "revision" bigint DEFAULT 1 NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "business_guards_revision_check" CHECK (("revision" > 0))
);


ALTER TABLE "availability"."business_guards" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "availability"."commitment_conflicts" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "allocation_id" "uuid" NOT NULL,
    "reason_code" "text" NOT NULL,
    "source_operation_id" "uuid",
    "detected_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "status" "availability"."conflict_status" DEFAULT 'OPEN'::"availability"."conflict_status" NOT NULL,
    "resolved_at" timestamp with time zone,
    "resolution_reference" "text",
    CONSTRAINT "commitment_conflicts_check" CHECK (((("status" = 'OPEN'::"availability"."conflict_status") AND ("resolved_at" IS NULL)) OR ("status" = 'RESOLVED'::"availability"."conflict_status"))),
    CONSTRAINT "commitment_conflicts_reason_code_check" CHECK ((("length"("reason_code") >= 1) AND ("length"("reason_code") <= 100)))
);


ALTER TABLE "availability"."commitment_conflicts" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "availability"."resource_allocations" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "staff_member_id" "uuid" NOT NULL,
    "source_type" "availability"."allocation_source" NOT NULL,
    "source_id" "uuid" NOT NULL,
    "local_date" "date" NOT NULL,
    "visible_start_at" timestamp with time zone NOT NULL,
    "visible_end_at" timestamp with time zone NOT NULL,
    "occupied_start_at" timestamp with time zone NOT NULL,
    "occupied_end_at" timestamp with time zone NOT NULL,
    "occupied_range" "tstzrange" GENERATED ALWAYS AS ("tstzrange"("occupied_start_at", "occupied_end_at", '[)'::"text")) STORED,
    "status" "availability"."allocation_status" DEFAULT 'ACTIVE'::"availability"."allocation_status" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "released_at" timestamp with time zone,
    "release_reason" "text",
    CONSTRAINT "resource_allocations_check" CHECK (("visible_start_at" < "visible_end_at")),
    CONSTRAINT "resource_allocations_check1" CHECK (("occupied_start_at" < "occupied_end_at")),
    CONSTRAINT "resource_allocations_check2" CHECK (("occupied_start_at" <= "visible_start_at")),
    CONSTRAINT "resource_allocations_check3" CHECK (("visible_end_at" <= "occupied_end_at")),
    CONSTRAINT "resource_allocations_check4" CHECK (((("status" = 'ACTIVE'::"availability"."allocation_status") AND ("released_at" IS NULL)) OR (("status" = 'RELEASED'::"availability"."allocation_status") AND ("released_at" IS NOT NULL)))),
    CONSTRAINT "resource_allocations_release_reason_check" CHECK ((("release_reason" IS NULL) OR ("length"("release_reason") <= 500)))
);


ALTER TABLE "availability"."resource_allocations" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "booking"."guest_credentials" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "reservation_id" "uuid" NOT NULL,
    "token_digest" "text" NOT NULL,
    "generation" integer DEFAULT 1 NOT NULL,
    "status" "text" DEFAULT 'ACTIVE'::"text" NOT NULL,
    "issued_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "revoked_at" timestamp with time zone,
    "expires_at" timestamp with time zone,
    "last_used_at" timestamp with time zone,
    CONSTRAINT "guest_credentials_check" CHECK (((("status" = 'ACTIVE'::"text") AND ("revoked_at" IS NULL)) OR (("status" = 'REVOKED'::"text") AND ("revoked_at" IS NOT NULL)))),
    CONSTRAINT "guest_credentials_generation_check" CHECK (("generation" >= 1)),
    CONSTRAINT "guest_credentials_status_check" CHECK (("status" = ANY (ARRAY['ACTIVE'::"text", 'REVOKED'::"text"])))
);


ALTER TABLE "booking"."guest_credentials" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "booking"."guest_delivery_envelopes" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "operation_id" "uuid" NOT NULL,
    "reservation_id" "uuid" NOT NULL,
    "intent_proof_digest" "text" NOT NULL,
    "encrypted_payload" "bytea" NOT NULL,
    "key_version" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "expires_at" timestamp with time zone NOT NULL,
    "consumed_at" timestamp with time zone
);


ALTER TABLE "booking"."guest_delivery_envelopes" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "booking"."guest_recovery_cases" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "reservation_id" "uuid" NOT NULL,
    "requested_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "requested_by_staff_id" "uuid" NOT NULL,
    "verification_method" "text" NOT NULL,
    "evidence_reference" "text" NOT NULL,
    "verified_by_staff_id" "uuid",
    "verified_at" timestamp with time zone,
    "reason" "text" NOT NULL,
    "status" "text" DEFAULT 'REQUESTED'::"text" NOT NULL,
    "completed_at" timestamp with time zone,
    "audit_reference" "text",
    CONSTRAINT "guest_recovery_cases_check" CHECK (((("status" = 'COMPLETED'::"text") AND ("completed_at" IS NOT NULL)) OR ("status" <> 'COMPLETED'::"text"))),
    CONSTRAINT "guest_recovery_cases_check1" CHECK (((("status" = ANY (ARRAY['VERIFIED'::"text", 'COMPLETED'::"text"])) AND ("verified_by_staff_id" IS NOT NULL) AND ("verified_at" IS NOT NULL)) OR ("status" = ANY (ARRAY['REQUESTED'::"text", 'REJECTED'::"text"])))),
    CONSTRAINT "guest_recovery_cases_evidence_reference_check" CHECK (("length"(TRIM(BOTH FROM "evidence_reference")) > 0)),
    CONSTRAINT "guest_recovery_cases_reason_check" CHECK (("length"(TRIM(BOTH FROM "reason")) > 0)),
    CONSTRAINT "guest_recovery_cases_status_check" CHECK (("status" = ANY (ARRAY['REQUESTED'::"text", 'VERIFIED'::"text", 'COMPLETED'::"text", 'REJECTED'::"text"])))
);


ALTER TABLE "booking"."guest_recovery_cases" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "booking"."reservation_events" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "reservation_id" "uuid" NOT NULL,
    "sequence" bigint NOT NULL,
    "event_type" "text" NOT NULL,
    "operation_id" "uuid" NOT NULL,
    "principal_type" "text" NOT NULL,
    "actor_account_id" "uuid",
    "staff_member_id" "uuid",
    "occurred_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "before_revision" bigint,
    "after_revision" bigint,
    "changes" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "reason_code" "text",
    "audit_reference" "text",
    CONSTRAINT "reservation_events_audit_reference_check" CHECK ((("audit_reference" IS NULL) OR ("length"("audit_reference") <= 200))),
    CONSTRAINT "reservation_events_principal_type_check" CHECK (("principal_type" = ANY (ARRAY['STAFF'::"text", 'CLIENT'::"text", 'GUEST_INTENT'::"text", 'GUEST_RESERVATION'::"text"]))),
    CONSTRAINT "reservation_events_reason_code_check" CHECK ((("reason_code" IS NULL) OR ("length"("reason_code") <= 120))),
    CONSTRAINT "reservation_events_sequence_check" CHECK (("sequence" >= 1))
);


ALTER TABLE "booking"."reservation_events" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "booking"."reservation_items" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "reservation_id" "uuid" NOT NULL,
    "position" integer NOT NULL,
    "service_id" "uuid" NOT NULL,
    "service_name_snapshot" "text" NOT NULL,
    "terms_version_id" "uuid" NOT NULL,
    "duration_minutes" integer NOT NULL,
    "pre_buffer_minutes" integer NOT NULL,
    "post_buffer_minutes" integer NOT NULL,
    "price_minor" bigint NOT NULL,
    "currency" "text" NOT NULL,
    "conditions_snapshot" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "reservation_items_currency_check" CHECK (("currency" = 'ARS'::"text")),
    CONSTRAINT "reservation_items_duration_minutes_check" CHECK (("duration_minutes" > 0)),
    CONSTRAINT "reservation_items_position_check" CHECK (("position" >= 1)),
    CONSTRAINT "reservation_items_post_buffer_minutes_check" CHECK (("post_buffer_minutes" >= 0)),
    CONSTRAINT "reservation_items_pre_buffer_minutes_check" CHECK (("pre_buffer_minutes" >= 0)),
    CONSTRAINT "reservation_items_price_minor_check" CHECK (("price_minor" >= 0)),
    CONSTRAINT "reservation_items_service_name_snapshot_check" CHECK (("length"(TRIM(BOTH FROM "service_name_snapshot")) > 0))
);


ALTER TABLE "booking"."reservation_items" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "booking"."reservations" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "revision" bigint DEFAULT 1 NOT NULL,
    "status" "text" NOT NULL,
    "owner_type" "text" NOT NULL,
    "owner_account_id" "uuid",
    "client_profile_id" "uuid",
    "contact_snapshot" "jsonb" NOT NULL,
    "staff_member_id" "uuid" NOT NULL,
    "policy_version_id" "uuid" NOT NULL,
    "policy_snapshot" "jsonb" NOT NULL,
    "commercial_total_minor" bigint NOT NULL,
    "currency" "text" NOT NULL,
    "current_allocation_id" "uuid",
    "starts_at" timestamp with time zone NOT NULL,
    "ends_at" timestamp with time zone NOT NULL,
    "occupied_starts_at" timestamp with time zone NOT NULL,
    "occupied_ends_at" timestamp with time zone NOT NULL,
    "business_local_date" "date" NOT NULL,
    "business_timezone_snapshot" "text" NOT NULL,
    "created_operation_id" "uuid" NOT NULL,
    "cancelled_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "no_show_at" timestamp with time zone,
    CONSTRAINT "booking_reservations_no_show_consistency" CHECK (((("status" = 'NO_SHOW'::"text") AND ("no_show_at" IS NOT NULL)) OR (("status" <> 'NO_SHOW'::"text") AND ("no_show_at" IS NULL)))),
    CONSTRAINT "booking_reservations_status_check" CHECK (("status" = ANY (ARRAY['CONFIRMED'::"text", 'CANCELLED'::"text", 'NO_SHOW'::"text"]))),
    CONSTRAINT "booking_reservations_status_consistency" CHECK (((("status" = 'CONFIRMED'::"text") AND ("cancelled_at" IS NULL)) OR (("status" = 'CANCELLED'::"text") AND ("cancelled_at" IS NOT NULL)) OR (("status" = 'NO_SHOW'::"text") AND ("cancelled_at" IS NULL)))),
    CONSTRAINT "reservations_check" CHECK (("ends_at" > "starts_at")),
    CONSTRAINT "reservations_check1" CHECK (("occupied_starts_at" <= "starts_at")),
    CONSTRAINT "reservations_check2" CHECK (("ends_at" <= "occupied_ends_at")),
    CONSTRAINT "reservations_check3" CHECK (("occupied_starts_at" < "occupied_ends_at")),
    CONSTRAINT "reservations_check4" CHECK (((("owner_type" = 'CLIENT'::"text") AND ("owner_account_id" IS NOT NULL)) OR (("owner_type" = 'GUEST'::"text") AND ("owner_account_id" IS NULL)))),
    CONSTRAINT "reservations_commercial_total_minor_check" CHECK (("commercial_total_minor" >= 0)),
    CONSTRAINT "reservations_currency_check" CHECK (("currency" = 'ARS'::"text")),
    CONSTRAINT "reservations_owner_type_check" CHECK (("owner_type" = ANY (ARRAY['CLIENT'::"text", 'GUEST'::"text"]))),
    CONSTRAINT "reservations_revision_check" CHECK (("revision" >= 1))
);


ALTER TABLE "booking"."reservations" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "business"."booking_policy_states" (
    "business_id" "uuid" NOT NULL,
    "current_version_id" "uuid" NOT NULL,
    "revision" bigint DEFAULT 1 NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "booking_policy_states_revision_check" CHECK (("revision" > 0))
);


ALTER TABLE "business"."booking_policy_states" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "business"."booking_policy_versions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "version_number" bigint NOT NULL,
    "public_booking_enabled" boolean NOT NULL,
    "horizon_calendar_dates" integer NOT NULL,
    "min_lead_minutes" integer NOT NULL,
    "start_step_minutes" integer NOT NULL,
    "cancel_cutoff_minutes" integer NOT NULL,
    "reschedule_cutoff_minutes" integer NOT NULL,
    "effective_from" timestamp with time zone DEFAULT "now"() NOT NULL,
    "created_by" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "booking_policy_versions_cancel_cutoff_minutes_check" CHECK (("cancel_cutoff_minutes" >= 0)),
    CONSTRAINT "booking_policy_versions_horizon_calendar_dates_check" CHECK ((("horizon_calendar_dates" >= 1) AND ("horizon_calendar_dates" <= 366))),
    CONSTRAINT "booking_policy_versions_min_lead_minutes_check" CHECK (("min_lead_minutes" >= 0)),
    CONSTRAINT "booking_policy_versions_reschedule_cutoff_minutes_check" CHECK (("reschedule_cutoff_minutes" >= 0)),
    CONSTRAINT "booking_policy_versions_start_step_minutes_check" CHECK ((("start_step_minutes" >= 1) AND ("start_step_minutes" <= 1440))),
    CONSTRAINT "booking_policy_versions_version_number_check" CHECK (("version_number" > 0))
);


ALTER TABLE "business"."booking_policy_versions" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "business"."business_date_exception_intervals" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "exception_id" "uuid" NOT NULL,
    "start_minute" integer NOT NULL,
    "end_minute" integer NOT NULL,
    CONSTRAINT "business_date_exception_intervals_check" CHECK (("start_minute" < "end_minute")),
    CONSTRAINT "business_date_exception_intervals_end_minute_check" CHECK ((("end_minute" >= 1) AND ("end_minute" <= 1440))),
    CONSTRAINT "business_date_exception_intervals_start_minute_check" CHECK ((("start_minute" >= 0) AND ("start_minute" <= 1439)))
);


ALTER TABLE "business"."business_date_exception_intervals" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "business"."business_date_exceptions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "local_date" "date" NOT NULL,
    "revision" bigint DEFAULT 1 NOT NULL,
    "reason" "text",
    "created_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "business_date_exceptions_reason_check" CHECK ((("reason" IS NULL) OR ("length"("reason") <= 500))),
    CONSTRAINT "business_date_exceptions_revision_check" CHECK (("revision" > 0))
);


ALTER TABLE "business"."business_date_exceptions" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "business"."business_hours_configs" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "revision" bigint DEFAULT 1 NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "business_hours_configs_revision_check" CHECK (("revision" > 0))
);


ALTER TABLE "business"."business_hours_configs" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "business"."business_hours_intervals" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "config_id" "uuid" NOT NULL,
    "weekday" integer NOT NULL,
    "start_minute" integer NOT NULL,
    "end_minute" integer NOT NULL,
    CONSTRAINT "business_hours_intervals_check" CHECK (("start_minute" < "end_minute")),
    CONSTRAINT "business_hours_intervals_end_minute_check" CHECK ((("end_minute" >= 1) AND ("end_minute" <= 1440))),
    CONSTRAINT "business_hours_intervals_start_minute_check" CHECK ((("start_minute" >= 0) AND ("start_minute" <= 1439))),
    CONSTRAINT "business_hours_intervals_weekday_check" CHECK ((("weekday" >= 1) AND ("weekday" <= 7)))
);


ALTER TABLE "business"."business_hours_intervals" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "business"."businesses" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "provisioning_key" "text" NOT NULL,
    "display_name" "text" NOT NULL,
    "timezone" "text" NOT NULL,
    "status" "business"."business_status" DEFAULT 'PROVISIONED'::"business"."business_status" NOT NULL,
    "version" bigint DEFAULT 1 NOT NULL,
    "authorization_revision" bigint DEFAULT 1 NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "businesses_authorization_revision_check" CHECK (("authorization_revision" > 0)),
    CONSTRAINT "businesses_version_check" CHECK (("version" > 0))
);


ALTER TABLE "business"."businesses" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "cash"."cash_movements" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "cash_session_id" "uuid" NOT NULL,
    "type" "text" NOT NULL,
    "amount_minor" bigint NOT NULL,
    "reason" "text" NOT NULL,
    "money_operation_id" "uuid",
    "correction_id" "uuid",
    "actor_account_id" "uuid" NOT NULL,
    "operation_id" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "cash_movements_amount_minor_check" CHECK (("amount_minor" > 0)),
    CONSTRAINT "cash_movements_money_link_check" CHECK ((("type" <> ALL (ARRAY['SALE_CASH'::"text", 'CHANGE'::"text"])) OR ("money_operation_id" IS NOT NULL))),
    CONSTRAINT "cash_movements_reason_check" CHECK ((("length"(TRIM(BOTH FROM "reason")) >= 3) AND ("length"(TRIM(BOTH FROM "reason")) <= 500))),
    CONSTRAINT "cash_movements_type_check" CHECK (("type" = ANY (ARRAY['INCOME'::"text", 'EXPENSE'::"text", 'CHANGE'::"text", 'SALE_CASH'::"text"])))
);


ALTER TABLE "cash"."cash_movements" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "cash"."cash_sessions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "cashbox_id" "uuid" NOT NULL,
    "status" "text" DEFAULT 'OPEN'::"text" NOT NULL,
    "opened_by_account_id" "uuid" NOT NULL,
    "opened_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "opening_amount_minor" bigint DEFAULT 0 NOT NULL,
    "closed_at" timestamp with time zone,
    "closed_by_account_id" "uuid",
    "counted_amount_minor" bigint,
    "expected_amount_minor" bigint,
    "difference_minor" bigint,
    "closure_reason" "text",
    "snapshot" "jsonb",
    "revision" bigint DEFAULT 1 NOT NULL,
    "operation_id" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "cash_sessions_closed_consistency" CHECK ((("status" = 'CLOSED'::"text") = ("closed_at" IS NOT NULL))),
    CONSTRAINT "cash_sessions_closed_requires_count" CHECK ((("status" <> 'CLOSED'::"text") OR (("counted_amount_minor" IS NOT NULL) AND ("expected_amount_minor" IS NOT NULL) AND ("snapshot" IS NOT NULL)))),
    CONSTRAINT "cash_sessions_difference_exact" CHECK ((("difference_minor" IS NULL) OR ("counted_amount_minor" IS NULL) OR ("difference_minor" = ("counted_amount_minor" - "expected_amount_minor")))),
    CONSTRAINT "cash_sessions_difference_requires_reason" CHECK ((("difference_minor" IS NULL) OR ("difference_minor" = 0) OR (("closure_reason" IS NOT NULL) AND (("length"(TRIM(BOTH FROM "closure_reason")) >= 3) AND ("length"(TRIM(BOTH FROM "closure_reason")) <= 500))))),
    CONSTRAINT "cash_sessions_open_has_no_count" CHECK ((("status" <> 'OPEN'::"text") OR (("counted_amount_minor" IS NULL) AND ("closed_at" IS NULL)))),
    CONSTRAINT "cash_sessions_opening_amount_minor_check" CHECK (("opening_amount_minor" >= 0)),
    CONSTRAINT "cash_sessions_revision_check" CHECK (("revision" > 0)),
    CONSTRAINT "cash_sessions_status_check" CHECK (("status" = ANY (ARRAY['OPEN'::"text", 'CLOSED'::"text"])))
);


ALTER TABLE "cash"."cash_sessions" OWNER TO "postgres";


COMMENT ON TABLE "cash"."cash_sessions" IS 'H05 CAP-05-04: sesión de una caja física identificada. Una sesión abierta por caja. El cierre es inmutable y conserva snapshot.';



CREATE TABLE IF NOT EXISTS "cash"."cashboxes" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "name" "text" NOT NULL,
    "active" boolean DEFAULT true NOT NULL,
    "revision" bigint DEFAULT 1 NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "cashboxes_name_check" CHECK ((("length"(TRIM(BOTH FROM "name")) >= 1) AND ("length"(TRIM(BOTH FROM "name")) <= 80))),
    CONSTRAINT "cashboxes_revision_check" CHECK (("revision" > 0))
);


ALTER TABLE "cash"."cashboxes" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "catalog"."service_categories" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "name" "text" NOT NULL,
    "lifecycle" "catalog"."lifecycle" DEFAULT 'ACTIVE'::"catalog"."lifecycle" NOT NULL,
    "revision" bigint DEFAULT 1 NOT NULL,
    "archived_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "service_categories_name_check" CHECK ((("length"(TRIM(BOTH FROM "name")) >= 1) AND ("length"(TRIM(BOTH FROM "name")) <= 80))),
    CONSTRAINT "service_categories_revision_check" CHECK (("revision" > 0))
);


ALTER TABLE "catalog"."service_categories" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "catalog"."service_terms_versions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "service_id" "uuid" NOT NULL,
    "version_number" bigint NOT NULL,
    "price_minor" bigint NOT NULL,
    "currency" "text" NOT NULL,
    "duration_minutes" integer NOT NULL,
    "pre_buffer_minutes" integer DEFAULT 0 NOT NULL,
    "post_buffer_minutes" integer DEFAULT 0 NOT NULL,
    "conditions" "text",
    "effective_from" timestamp with time zone DEFAULT "now"() NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "service_terms_versions_conditions_check" CHECK ((("conditions" IS NULL) OR ("length"("conditions") <= 2000))),
    CONSTRAINT "service_terms_versions_currency_check" CHECK (("currency" = 'ARS'::"text")),
    CONSTRAINT "service_terms_versions_duration_minutes_check" CHECK (("duration_minutes" > 0)),
    CONSTRAINT "service_terms_versions_post_buffer_minutes_check" CHECK (("post_buffer_minutes" >= 0)),
    CONSTRAINT "service_terms_versions_pre_buffer_minutes_check" CHECK (("pre_buffer_minutes" >= 0)),
    CONSTRAINT "service_terms_versions_price_minor_check" CHECK (("price_minor" >= 0)),
    CONSTRAINT "service_terms_versions_version_number_check" CHECK (("version_number" > 0))
);


ALTER TABLE "catalog"."service_terms_versions" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "catalog"."services" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "name" "text" NOT NULL,
    "description" "text",
    "category_id" "uuid",
    "current_terms_version_id" "uuid",
    "lifecycle" "catalog"."lifecycle" DEFAULT 'ACTIVE'::"catalog"."lifecycle" NOT NULL,
    "publication" "catalog"."publication" DEFAULT 'UNPUBLISHED'::"catalog"."publication" NOT NULL,
    "revision" bigint DEFAULT 1 NOT NULL,
    "archived_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "services_check" CHECK ((("lifecycle" <> 'ARCHIVED'::"catalog"."lifecycle") OR ("publication" = 'UNPUBLISHED'::"catalog"."publication"))),
    CONSTRAINT "services_check1" CHECK ((("lifecycle" = 'ARCHIVED'::"catalog"."lifecycle") = ("archived_at" IS NOT NULL))),
    CONSTRAINT "services_description_check" CHECK ((("description" IS NULL) OR ("length"("description") <= 2000))),
    CONSTRAINT "services_name_check" CHECK ((("length"(TRIM(BOTH FROM "name")) >= 1) AND ("length"(TRIM(BOTH FROM "name")) <= 120))),
    CONSTRAINT "services_revision_check" CHECK (("revision" > 0))
);


ALTER TABLE "catalog"."services" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "checkout"."checkouts" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "operation_id" "uuid" NOT NULL,
    "sale_id" "uuid" NOT NULL,
    "money_operation_id" "uuid",
    "cash_session_id" "uuid",
    "status" "text" DEFAULT 'PENDING'::"text" NOT NULL,
    "total_minor" bigint NOT NULL,
    "confirmed_minor" bigint DEFAULT 0 NOT NULL,
    "source_reference" "text" NOT NULL,
    "incident_reason" "text",
    "revision" bigint DEFAULT 1 NOT NULL,
    "actor_account_id" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "checkouts_confirmed_minor_check" CHECK (("confirmed_minor" >= 0)),
    CONSTRAINT "checkouts_delivered_requires_money" CHECK ((("status" <> 'DELIVERED'::"text") OR ("money_operation_id" IS NOT NULL))),
    CONSTRAINT "checkouts_incident_requires_reason" CHECK ((("status" <> 'DELIVERY_PENDING'::"text") OR (("incident_reason" IS NOT NULL) AND (("length"(TRIM(BOTH FROM "incident_reason")) >= 3) AND ("length"(TRIM(BOTH FROM "incident_reason")) <= 500))))),
    CONSTRAINT "checkouts_revision_check" CHECK (("revision" > 0)),
    CONSTRAINT "checkouts_source_reference_check" CHECK ((("length"(TRIM(BOTH FROM "source_reference")) >= 3) AND ("length"(TRIM(BOTH FROM "source_reference")) <= 200))),
    CONSTRAINT "checkouts_status_check" CHECK (("status" = ANY (ARRAY['PENDING'::"text", 'MONEY_CONFIRMED'::"text", 'DELIVERED'::"text", 'DELIVERY_PENDING'::"text", 'RESOLVED'::"text", 'FAILED'::"text", 'UNKNOWN'::"text"]))),
    CONSTRAINT "checkouts_total_minor_check" CHECK (("total_minor" >= 0))
);


ALTER TABLE "checkout"."checkouts" OWNER TO "postgres";


COMMENT ON TABLE "checkout"."checkouts" IS 'H05 CAP-05-06: coordinación recuperable Sale+Money+Cash+Inventory. No es un ledger adicional.';



CREATE TABLE IF NOT EXISTS "clients"."client_account_links" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "client_profile_id" "uuid" NOT NULL,
    "account_id" "uuid" NOT NULL,
    "auth_method" "text" NOT NULL,
    "evidence_reference" "text" NOT NULL,
    "authority_id" "uuid" NOT NULL,
    "authority_name" "text" NOT NULL,
    "linked_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "revoked_at" timestamp with time zone,
    "audit_reference" "text" NOT NULL,
    CONSTRAINT "client_account_links_auth_method_check" CHECK (("auth_method" = ANY (ARRAY['staff-verified'::"text", 'document'::"text", 'pending-u02'::"text"])))
);


ALTER TABLE "clients"."client_account_links" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "clients"."client_contacts" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "client_profile_id" "uuid" NOT NULL,
    "type" "text" NOT NULL,
    "value" "text" NOT NULL,
    "normalized_value" "text" NOT NULL,
    "label" "text",
    "is_primary" boolean DEFAULT false NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "client_contacts_type_check" CHECK (("type" = ANY (ARRAY['telefono'::"text", 'email'::"text", 'whatsapp'::"text"])))
);


ALTER TABLE "clients"."client_contacts" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "clients"."client_notes" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "client_profile_id" "uuid" NOT NULL,
    "text" "text" NOT NULL,
    "author_id" "uuid" NOT NULL,
    "author_name" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "replaces_note_id" "uuid",
    CONSTRAINT "client_notes_text_check" CHECK (("length"(TRIM(BOTH FROM "text")) > 0))
);


ALTER TABLE "clients"."client_notes" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "clients"."client_profiles" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "name" "text" NOT NULL,
    "first_name" "text",
    "last_name" "text",
    "lifecycle_state" "text" DEFAULT 'active'::"text" NOT NULL,
    "revision" bigint DEFAULT 1 NOT NULL,
    "idempotency_key" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "client_profiles_lifecycle_check" CHECK (("lifecycle_state" = ANY (ARRAY['active'::"text", 'archived'::"text"]))),
    CONSTRAINT "client_profiles_name_check" CHECK (("length"(TRIM(BOTH FROM "name")) > 0)),
    CONSTRAINT "client_profiles_revision_check" CHECK (("revision" >= 1))
);


ALTER TABLE "clients"."client_profiles" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "clients"."order_credentials" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "order_id" "uuid" NOT NULL,
    "token_digest" "text" NOT NULL,
    "generation" integer DEFAULT 1 NOT NULL,
    "status" "text" DEFAULT 'ACTIVE'::"text" NOT NULL,
    "expires_at" timestamp with time zone,
    "issued_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "revoked_at" timestamp with time zone,
    "revoked_reason" "text",
    "reissued_from_id" "uuid",
    "revision" bigint DEFAULT 1 NOT NULL,
    CONSTRAINT "order_credentials_generation_check" CHECK (("generation" > 0)),
    CONSTRAINT "order_credentials_reason_check" CHECK ((("revoked_at" IS NULL) = ("revoked_reason" IS NULL))),
    CONSTRAINT "order_credentials_revision_check" CHECK (("revision" > 0)),
    CONSTRAINT "order_credentials_revoked_check" CHECK ((("status" = 'ACTIVE'::"text") = ("revoked_at" IS NULL))),
    CONSTRAINT "order_credentials_status_check" CHECK (("status" = ANY (ARRAY['ACTIVE'::"text", 'REVOKED'::"text", 'EXPIRED'::"text"])))
);


ALTER TABLE "clients"."order_credentials" OWNER TO "postgres";


COMMENT ON TABLE "clients"."order_credentials" IS 'H03/H06: credencial por recurso. El token en claro nunca se persiste; solo su digest SHA-256 base64url.';



CREATE TABLE IF NOT EXISTS "corrections"."corrections" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "operation_id" "uuid" NOT NULL,
    "type" "text" NOT NULL,
    "target_type" "text" NOT NULL,
    "target_id" "uuid" NOT NULL,
    "status" "text" DEFAULT 'PENDING'::"text" NOT NULL,
    "reason" "text" NOT NULL,
    "evidence_reference" "text",
    "before_snapshot" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "after_snapshot" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "actor_account_id" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "corrections_cash_targets_cash" CHECK ((("type" <> 'CASH'::"text") OR ("target_type" = 'CASH_SESSION'::"text"))),
    CONSTRAINT "corrections_commercial_targets_sale" CHECK ((("type" <> 'COMMERCIAL'::"text") OR ("target_type" = 'SALE'::"text"))),
    CONSTRAINT "corrections_monetary_not_physical" CHECK ((("type" <> 'MONETARY'::"text") OR ("target_type" = 'MONEY_OPERATION'::"text"))),
    CONSTRAINT "corrections_physical_targets_inventory" CHECK ((("type" <> 'PHYSICAL'::"text") OR ("target_type" = 'INVENTORY_MOVEMENT'::"text"))),
    CONSTRAINT "corrections_reason_check" CHECK ((("length"(TRIM(BOTH FROM "reason")) >= 3) AND ("length"(TRIM(BOTH FROM "reason")) <= 500))),
    CONSTRAINT "corrections_status_check" CHECK (("status" = ANY (ARRAY['PENDING'::"text", 'APPLIED'::"text", 'REJECTED'::"text"]))),
    CONSTRAINT "corrections_target_type_check" CHECK (("target_type" = ANY (ARRAY['SALE'::"text", 'MONEY_OPERATION'::"text", 'CASH_SESSION'::"text", 'INVENTORY_MOVEMENT'::"text"]))),
    CONSTRAINT "corrections_type_check" CHECK (("type" = ANY (ARRAY['COMMERCIAL'::"text", 'MONETARY'::"text", 'CASH'::"text", 'PHYSICAL'::"text"])))
);


ALTER TABLE "corrections"."corrections" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "courses"."course_events" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "course_id" "uuid" NOT NULL,
    "event_type" "text" NOT NULL,
    "actor_account_id" "uuid" NOT NULL,
    "operation_id" "uuid",
    "changes" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "courses"."course_events" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "courses"."course_session_events" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "session_id" "uuid" NOT NULL,
    "event_type" "text" NOT NULL,
    "actor_account_id" "uuid" NOT NULL,
    "operation_id" "uuid",
    "changes" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "courses"."course_session_events" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "courses"."course_sessions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "course_id" "uuid" NOT NULL,
    "instructor_staff_member_id" "uuid" NOT NULL,
    "local_date" "date" NOT NULL,
    "timezone" "text" NOT NULL,
    "visible_start_at" timestamp with time zone,
    "occupied_start_at" timestamp with time zone NOT NULL,
    "occupied_end_at" timestamp with time zone NOT NULL,
    "status" "text" DEFAULT 'SCHEDULED'::"text" NOT NULL,
    "revision" integer DEFAULT 1 NOT NULL,
    "operation_id" "uuid",
    "confirmed_by_account_id" "uuid",
    "confirmed_at" timestamp with time zone,
    "completed_by_account_id" "uuid",
    "completed_at" timestamp with time zone,
    "cancelled_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "local_start_minute" integer,
    "duration_minutes" integer,
    CONSTRAINT "course_sessions_check" CHECK (("occupied_end_at" > "occupied_start_at")),
    CONSTRAINT "course_sessions_check1" CHECK ((("visible_start_at" IS NULL) OR ("visible_start_at" <= "occupied_start_at"))),
    CONSTRAINT "course_sessions_duration_check" CHECK ((("duration_minutes" IS NULL) OR (("duration_minutes" >= 15) AND ("duration_minutes" <= 480)))),
    CONSTRAINT "course_sessions_local_minute_check" CHECK ((("local_start_minute" IS NULL) OR (("local_start_minute" >= 0) AND ("local_start_minute" <= 1439)))),
    CONSTRAINT "course_sessions_revision_check" CHECK (("revision" > 0)),
    CONSTRAINT "course_sessions_status_check" CHECK (("status" = ANY (ARRAY['SCHEDULED'::"text", 'CONFIRMED'::"text", 'RESCHEDULED'::"text", 'CANCELLED'::"text", 'COMPLETED'::"text"])))
);


ALTER TABLE "courses"."course_sessions" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "courses"."courses" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "title" "text" NOT NULL,
    "summary" "text",
    "description" "text",
    "contact_channel" "text",
    "contact_value" "text",
    "status" "text" DEFAULT 'DRAFT'::"text" NOT NULL,
    "revision" integer DEFAULT 1 NOT NULL,
    "published_at" timestamp with time zone,
    "created_by_account_id" "uuid" NOT NULL,
    "operation_id" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "courses_contact_channel_check" CHECK (("contact_channel" = ANY (ARRAY['PHONE'::"text", 'EMAIL'::"text", 'WHATSAPP'::"text", 'NONE'::"text"]))),
    CONSTRAINT "courses_revision_check" CHECK (("revision" > 0)),
    CONSTRAINT "courses_status_check" CHECK (("status" = ANY (ARRAY['DRAFT'::"text", 'PUBLISHED'::"text", 'UNPUBLISHED'::"text", 'CANCELLED'::"text"]))),
    CONSTRAINT "courses_title_check" CHECK ((("length"(TRIM(BOTH FROM "title")) >= 1) AND ("length"(TRIM(BOTH FROM "title")) <= 200)))
);


ALTER TABLE "courses"."courses" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "econ"."agreement_versions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "agreement_id" "uuid" NOT NULL,
    "version" integer NOT NULL,
    "modality" "text" NOT NULL,
    "commission_base" "text",
    "bps" integer,
    "fixed_amount_minor" bigint,
    "rent_amount_minor" bigint,
    "valid_from" timestamp with time zone NOT NULL,
    "valid_to" timestamp with time zone NOT NULL,
    "terms_hash" "text" NOT NULL,
    "status" "text" DEFAULT 'ACTIVE'::"text" NOT NULL,
    "created_by_account_id" "uuid" NOT NULL,
    "operation_id" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "period_cadence" "jsonb",
    CONSTRAINT "agreement_period_cadence_shape" CHECK ((("period_cadence" IS NULL) OR (("jsonb_typeof"("period_cadence") = 'object'::"text") AND ("period_cadence" ?& ARRAY['unit'::"text", 'interval'::"text", 'anchorDate'::"text"]) AND (("period_cadence" ->> 'unit'::"text") = ANY (ARRAY['DAYS'::"text", 'MONTHS'::"text"])) AND ("jsonb_typeof"(("period_cadence" -> 'interval'::"text")) = 'number'::"text") AND ("jsonb_typeof"(("period_cadence" -> 'anchorDate'::"text")) = 'string'::"text")))),
    CONSTRAINT "agreement_versions_bps_check" CHECK ((("bps" IS NULL) OR (("bps" >= 0) AND ("bps" <= 10000)))),
    CONSTRAINT "agreement_versions_check" CHECK (("valid_to" > "valid_from")),
    CONSTRAINT "agreement_versions_commission_base_check" CHECK (("commission_base" = ANY (ARRAY['REALIZED'::"text", 'COLLECTED'::"text"]))),
    CONSTRAINT "agreement_versions_fixed_amount_minor_check" CHECK ((("fixed_amount_minor" IS NULL) OR ("fixed_amount_minor" >= 0))),
    CONSTRAINT "agreement_versions_modality_check" CHECK (("modality" = ANY (ARRAY['COMMISSION'::"text", 'FIXED'::"text", 'CHAIR_RENT'::"text", 'MIXED'::"text"]))),
    CONSTRAINT "agreement_versions_rent_amount_minor_check" CHECK ((("rent_amount_minor" IS NULL) OR ("rent_amount_minor" >= 0))),
    CONSTRAINT "agreement_versions_status_check" CHECK (("status" = ANY (ARRAY['ACTIVE'::"text", 'CANCELLED'::"text"]))),
    CONSTRAINT "agreement_versions_version_check" CHECK (("version" > 0))
);


ALTER TABLE "econ"."agreement_versions" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "econ"."agreements" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "staff_member_id" "uuid" NOT NULL,
    "status" "text" DEFAULT 'ACTIVE'::"text" NOT NULL,
    "created_by_account_id" "uuid" NOT NULL,
    "operation_id" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "agreements_status_check" CHECK (("status" = ANY (ARRAY['ACTIVE'::"text", 'CANCELLED'::"text"])))
);


ALTER TABLE "econ"."agreements" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "econ"."estimates" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "staff_member_id" "uuid" NOT NULL,
    "period_start" timestamp with time zone NOT NULL,
    "period_end" timestamp with time zone NOT NULL,
    "agreement_version_id" "uuid",
    "terms_hash" "text",
    "source_fingerprint" "text" NOT NULL,
    "total_payable_minor" bigint DEFAULT 0 NOT NULL,
    "total_receivable_minor" bigint DEFAULT 0 NOT NULL,
    "lines" "jsonb" DEFAULT '[]'::"jsonb" NOT NULL,
    "state" "text" DEFAULT 'NOT_CONFIGURED'::"text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "estimates_state_check" CHECK (("state" = ANY (ARRAY['NOT_CONFIGURED'::"text", 'OPEN_ESTIMATE'::"text"])))
);


ALTER TABLE "econ"."estimates" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "econ"."settlement_adjustments" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "settlement_id" "uuid" NOT NULL,
    "amount_minor" bigint NOT NULL,
    "reason" "text" NOT NULL,
    "source_type" "text",
    "source_id" "uuid",
    "created_by_account_id" "uuid" NOT NULL,
    "operation_id" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "obligation_kind" "text",
    CONSTRAINT "settlement_adjustments_amount_minor_check" CHECK (("amount_minor" <> 0)),
    CONSTRAINT "settlement_adjustments_obligation_kind_check" CHECK (("obligation_kind" = ANY (ARRAY['PAYABLE'::"text", 'RECEIVABLE'::"text"])))
);


ALTER TABLE "econ"."settlement_adjustments" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "econ"."settlement_sources" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "settlement_id" "uuid" NOT NULL,
    "source_type" "text" NOT NULL,
    "source_id" "uuid" NOT NULL,
    "component" "text" NOT NULL,
    "amount_minor" bigint NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "econ"."settlement_sources" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "econ"."settlements" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "staff_member_id" "uuid" NOT NULL,
    "period_start" timestamp with time zone NOT NULL,
    "period_end" timestamp with time zone NOT NULL,
    "status" "text" DEFAULT 'CLOSED_SNAPSHOT'::"text" NOT NULL,
    "currency" "text" DEFAULT 'ARS'::"text" NOT NULL,
    "agreement_version_id" "uuid",
    "terms_hash" "text" NOT NULL,
    "source_fingerprint" "text" NOT NULL,
    "total_payable_minor" bigint NOT NULL,
    "total_receivable_minor" bigint NOT NULL,
    "snapshot" "jsonb" NOT NULL,
    "payable_obligation_id" "uuid",
    "receivable_obligation_id" "uuid",
    "closed_by_account_id" "uuid" NOT NULL,
    "closed_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "operation_id" "uuid",
    CONSTRAINT "settlements_status_check" CHECK (("status" = ANY (ARRAY['CLOSED_SNAPSHOT'::"text", 'ADJUSTED'::"text"])))
);


ALTER TABLE "econ"."settlements" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "iam"."access_sessions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "account_id" "uuid" NOT NULL,
    "business_id" "uuid" NOT NULL,
    "staff_member_id" "uuid" NOT NULL,
    "active_role_assignment_id" "uuid",
    "context_revision" bigint DEFAULT 0 NOT NULL,
    "auth_session_id" "text",
    "user_agent_hash" "text",
    "ip_hash" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "last_seen_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "expires_at" timestamp with time zone NOT NULL,
    "revoked_at" timestamp with time zone,
    "revoked_reason" "text"
);


ALTER TABLE "iam"."access_sessions" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "iam"."account_invitations" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "staff_member_id" "uuid" NOT NULL,
    "email" "public"."citext" NOT NULL,
    "token_hash" "text" NOT NULL,
    "status" "iam"."invitation_status" DEFAULT 'PENDING'::"iam"."invitation_status" NOT NULL,
    "delivery_status" "iam"."delivery_status" DEFAULT 'QUEUED'::"iam"."delivery_status" NOT NULL,
    "expires_at" timestamp with time zone NOT NULL,
    "accepted_by_account_id" "uuid",
    "accepted_at" timestamp with time zone,
    "revoked_at" timestamp with time zone,
    "supersedes_id" "uuid",
    "delivery_error_code" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "iam"."account_invitations" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "iam"."account_recovery_cases" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "account_id" "uuid" NOT NULL,
    "business_id" "uuid" NOT NULL,
    "authorized_operator" "text" NOT NULL,
    "authorization_reference" "text" NOT NULL,
    "evidence_references" "jsonb" NOT NULL,
    "reason" "text" NOT NULL,
    "status" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "completed_at" timestamp with time zone,
    CONSTRAINT "account_recovery_cases_status_check" CHECK (("status" = ANY (ARRAY['OPEN'::"text", 'APPROVED'::"text", 'REJECTED'::"text", 'COMPLETED'::"text"])))
);


ALTER TABLE "iam"."account_recovery_cases" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "iam"."account_security_states" (
    "account_id" "uuid" NOT NULL,
    "compromised_at" timestamp with time zone,
    "recovery_required" boolean DEFAULT false NOT NULL,
    "sessions_valid_after" timestamp with time zone DEFAULT '-infinity'::timestamp with time zone NOT NULL,
    "revision" bigint DEFAULT 1 NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "iam"."account_security_states" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "iam"."capability_grants" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "staff_member_id" "uuid" NOT NULL,
    "role_assignment_id" "uuid" NOT NULL,
    "capability" "text" NOT NULL,
    "scope" "jsonb" DEFAULT '{"type": "BUSINESS"}'::"jsonb" NOT NULL,
    "granted_by_account_id" "uuid" NOT NULL,
    "valid_from" timestamp with time zone DEFAULT "now"() NOT NULL,
    "expires_at" timestamp with time zone,
    "revoked_at" timestamp with time zone,
    "revoked_by_account_id" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "capability_grants_check" CHECK ((("expires_at" IS NULL) OR ("expires_at" > "valid_from")))
);


ALTER TABLE "iam"."capability_grants" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "iam"."client_access_sessions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "account_id" "uuid" NOT NULL,
    "provider_session_id" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "last_seen_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "expires_at" timestamp with time zone NOT NULL,
    "revoked_at" timestamp with time zone,
    "revoked_reason" "text",
    "security_revision_at_creation" bigint NOT NULL,
    CONSTRAINT "client_access_sessions_expiry_check" CHECK (("expires_at" > "created_at")),
    CONSTRAINT "client_access_sessions_provider_session_id_check" CHECK (("length"("provider_session_id") > 0)),
    CONSTRAINT "client_access_sessions_revocation_check" CHECK (((("revoked_at" IS NULL) AND ("revoked_reason" IS NULL)) OR (("revoked_at" IS NOT NULL) AND ("revoked_reason" IS NOT NULL)))),
    CONSTRAINT "client_access_sessions_security_revision_at_creation_check" CHECK (("security_revision_at_creation" > 0))
);


ALTER TABLE "iam"."client_access_sessions" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "iam"."client_identity_states" (
    "account_id" "uuid" NOT NULL,
    "status" "iam"."client_identity_status" DEFAULT 'PENDING_MFA'::"iam"."client_identity_status" NOT NULL,
    "verified_phone_e164" "text",
    "phone_verified_at" timestamp with time zone,
    "mfa_required" boolean DEFAULT true NOT NULL,
    "mfa_enrolled_at" timestamp with time zone,
    "recovery_codes_version" bigint DEFAULT 0 NOT NULL,
    "recovery_codes_acknowledged_at" timestamp with time zone,
    "revision" bigint DEFAULT 1 NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "client_identity_phone_shape" CHECK ((("verified_phone_e164" IS NULL) OR ("verified_phone_e164" ~ '^\+[1-9][0-9]{7,14}$'::"text"))),
    CONSTRAINT "client_identity_phone_timestamp" CHECK ((("verified_phone_e164" IS NULL) = ("phone_verified_at" IS NULL))),
    CONSTRAINT "client_identity_states_mfa_required_check" CHECK ("mfa_required"),
    CONSTRAINT "client_identity_states_recovery_codes_version_check" CHECK (("recovery_codes_version" >= 0)),
    CONSTRAINT "client_identity_states_revision_check" CHECK (("revision" > 0))
);


ALTER TABLE "iam"."client_identity_states" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "iam"."client_operations" (
    "operation_id" "uuid" NOT NULL,
    "auth_user_id" "uuid" NOT NULL,
    "account_id" "uuid",
    "provider_session_id" "text",
    "command_name" "text" NOT NULL,
    "request_fingerprint" "text" NOT NULL,
    "status" "text" NOT NULL,
    "response_status" integer,
    "safe_response" "jsonb",
    "error_code" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "completed_at" timestamp with time zone,
    CONSTRAINT "client_operations_status_check" CHECK (("status" = ANY (ARRAY['STARTED'::"text", 'SUCCEEDED'::"text", 'FAILED'::"text", 'UNKNOWN'::"text"]))),
    CONSTRAINT "client_operations_terminal_check" CHECK (((("status" = 'STARTED'::"text") AND ("completed_at" IS NULL)) OR (("status" <> 'STARTED'::"text") AND ("completed_at" IS NOT NULL))))
);


ALTER TABLE "iam"."client_operations" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "iam"."client_phone_change_states" (
    "account_id" "uuid" NOT NULL,
    "expected_identity_revision" bigint NOT NULL,
    "requested_phone_hash" "text" NOT NULL,
    "started_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "expires_at" timestamp with time zone NOT NULL,
    "confirmed_at" timestamp with time zone,
    CONSTRAINT "client_phone_change_expiry_check" CHECK (("expires_at" > "started_at")),
    CONSTRAINT "client_phone_change_states_expected_identity_revision_check" CHECK (("expected_identity_revision" > 0))
);


ALTER TABLE "iam"."client_phone_change_states" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "iam"."client_recovery_codes" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "account_id" "uuid" NOT NULL,
    "code_hash" "text" NOT NULL,
    "salt" "text" NOT NULL,
    "batch_version" bigint NOT NULL,
    "issued_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "used_at" timestamp with time zone,
    "revoked_at" timestamp with time zone,
    CONSTRAINT "client_recovery_codes_batch_version_check" CHECK (("batch_version" > 0)),
    CONSTRAINT "client_recovery_codes_terminal_check" CHECK ((("used_at" IS NULL) OR ("revoked_at" IS NULL)))
);


ALTER TABLE "iam"."client_recovery_codes" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "iam"."client_recovery_operations" (
    "id" "uuid" NOT NULL,
    "account_id" "uuid" NOT NULL,
    "provider_session_id" "text" NOT NULL,
    "status" "iam"."client_recovery_operation_status" DEFAULT 'PENDING'::"iam"."client_recovery_operation_status" NOT NULL,
    "started_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "expires_at" timestamp with time zone NOT NULL,
    "resolved_at" timestamp with time zone,
    "safe_result_code" "text",
    "audit_reference" "uuid",
    CONSTRAINT "client_recovery_operations_expiry_check" CHECK (("expires_at" > "started_at")),
    CONSTRAINT "client_recovery_operations_provider_session_id_check" CHECK (("length"("provider_session_id") > 0)),
    CONSTRAINT "client_recovery_operations_resolution_check" CHECK (((("status" = ANY (ARRAY['PENDING'::"iam"."client_recovery_operation_status", 'RUNNING'::"iam"."client_recovery_operation_status"])) AND ("resolved_at" IS NULL)) OR (("status" = ANY (ARRAY['SUCCESS'::"iam"."client_recovery_operation_status", 'FAILED'::"iam"."client_recovery_operation_status", 'UNKNOWN_RECONCILIATION_REQUIRED'::"iam"."client_recovery_operation_status"])) AND ("resolved_at" IS NOT NULL))))
);


ALTER TABLE "iam"."client_recovery_operations" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "iam"."client_security_events" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "account_id" "uuid",
    "auth_user_id" "uuid",
    "event_type" "text" NOT NULL,
    "outcome" "text" NOT NULL,
    "occurred_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "operation_reference" "uuid",
    "metadata" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    CONSTRAINT "client_security_events_event_type_check" CHECK (("length"(TRIM(BOTH FROM "event_type")) > 0)),
    CONSTRAINT "client_security_events_metadata_object" CHECK (("jsonb_typeof"("metadata") = 'object'::"text")),
    CONSTRAINT "client_security_events_outcome_check" CHECK (("outcome" = ANY (ARRAY['SUCCEEDED'::"text", 'DENIED'::"text", 'FAILED'::"text", 'UNKNOWN'::"text"])))
);


ALTER TABLE "iam"."client_security_events" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "iam"."credential_operations" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "account_id" "uuid" NOT NULL,
    "kind" "text" NOT NULL,
    "status" "system"."operation_status" DEFAULT 'STARTED'::"system"."operation_status" NOT NULL,
    "external_reference_hash" "text",
    "requested_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "completed_at" timestamp with time zone,
    "result_code" "text",
    CONSTRAINT "credential_operations_kind_check" CHECK (("kind" = ANY (ARRAY['PASSWORD_RESET'::"text", 'PASSWORD_CHANGE'::"text", 'EMAIL_CHANGE'::"text", 'COMPROMISE_RECOVERY'::"text"])))
);


ALTER TABLE "iam"."credential_operations" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "iam"."persons" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "first_name" "text" NOT NULL,
    "last_name" "text",
    "phone" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "persons_first_name_check" CHECK (("length"(TRIM(BOTH FROM "first_name")) > 0))
);


ALTER TABLE "iam"."persons" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "iam"."role_assignments" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "staff_member_id" "uuid" NOT NULL,
    "role" "iam"."role_code" NOT NULL,
    "effective_at" timestamp with time zone,
    "revoked_at" timestamp with time zone,
    "assigned_by_account_id" "uuid",
    "revoked_by_account_id" "uuid",
    "revision" bigint DEFAULT 1 NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "iam"."role_assignments" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "iam"."staff_role_states" (
    "business_id" "uuid" NOT NULL,
    "staff_member_id" "uuid" NOT NULL,
    "authorization_revision" bigint DEFAULT 1 NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "iam"."staff_role_states" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "iam"."user_accounts" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "person_id" "uuid" NOT NULL,
    "auth_user_id" "uuid",
    "verified_email" "public"."citext",
    "status" "iam"."account_status" DEFAULT 'PENDING'::"iam"."account_status" NOT NULL,
    "security_revision" bigint DEFAULT 1 NOT NULL,
    "credentials_changed_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "iam"."user_accounts" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "iam"."user_context_preferences" (
    "account_id" "uuid" NOT NULL,
    "business_id" "uuid" NOT NULL,
    "role_assignment_id" "uuid" NOT NULL,
    "revision" bigint DEFAULT 1 NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "iam"."user_context_preferences" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "inventory"."adjustments" (
    "business_id" "uuid" NOT NULL,
    "count_id" "uuid" NOT NULL,
    "movement_id" "uuid",
    "operation_id" "uuid" NOT NULL
);


ALTER TABLE "inventory"."adjustments" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "inventory"."commitments" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "source_reference" "text" NOT NULL,
    "sku" "text" NOT NULL,
    "location_id" "uuid" NOT NULL,
    "quantity" integer NOT NULL,
    "state" "text" DEFAULT 'ACTIVE'::"text" NOT NULL,
    "revision" bigint DEFAULT 1 NOT NULL,
    "operation_id" "uuid" NOT NULL,
    "delivery_movement_id" "uuid",
    CONSTRAINT "commitments_check" CHECK ((("state" = 'DELIVERED'::"text") = ("delivery_movement_id" IS NOT NULL))),
    CONSTRAINT "commitments_quantity_check" CHECK ((("quantity" >= 1) AND ("quantity" <= 1000000000))),
    CONSTRAINT "commitments_state_check" CHECK (("state" = ANY (ARRAY['ACTIVE'::"text", 'RELEASED'::"text", 'DELIVERED'::"text"])))
);


ALTER TABLE "inventory"."commitments" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "inventory"."consumptions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "movement_id" "uuid" NOT NULL,
    "operation_id" "uuid" NOT NULL,
    "attendance_id" "uuid",
    "attendance_revision" bigint,
    "used_by_staff_member_id" "uuid" NOT NULL,
    CONSTRAINT "consumptions_check" CHECK ((("attendance_id" IS NULL) = ("attendance_revision" IS NULL)))
);


ALTER TABLE "inventory"."consumptions" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "inventory"."counts" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "sku" "text" NOT NULL,
    "location_id" "uuid" NOT NULL,
    "purpose" "text" NOT NULL,
    "observed" integer NOT NULL,
    "reference_quantity" integer NOT NULL,
    "reference_version" bigint NOT NULL,
    "observed_at" timestamp with time zone NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "actor_account_id" "uuid" NOT NULL,
    "operation_id" "uuid" NOT NULL,
    "reason" "text" NOT NULL,
    "previous_count_id" "uuid",
    CONSTRAINT "counts_observed_check" CHECK ((("observed" >= 0) AND ("observed" <= 1000000000))),
    CONSTRAINT "counts_purpose_check" CHECK (("purpose" = ANY (ARRAY['SALE'::"text", 'INTERNAL'::"text"]))),
    CONSTRAINT "counts_reason_check" CHECK (("length"(TRIM(BOTH FROM "reason")) >= 3)),
    CONSTRAINT "counts_reference_version_check" CHECK (("reference_version" >= 0))
);


ALTER TABLE "inventory"."counts" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "inventory"."entries" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "movement_id" "uuid" NOT NULL,
    "sku" "text" NOT NULL,
    "location_id" "uuid" NOT NULL,
    "purpose" "text" NOT NULL,
    "delta" integer NOT NULL,
    "position_version" bigint NOT NULL,
    CONSTRAINT "entries_delta_check" CHECK ((("delta" <> 0) AND (("delta" >= '-1000000000'::integer) AND ("delta" <= 1000000000)))),
    CONSTRAINT "entries_position_version_check" CHECK (("position_version" > 0)),
    CONSTRAINT "entries_purpose_check" CHECK (("purpose" = ANY (ARRAY['SALE'::"text", 'INTERNAL'::"text"])))
);


ALTER TABLE "inventory"."entries" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "inventory"."items" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "sku" "text" NOT NULL,
    "name" "text" NOT NULL,
    "description" "text" DEFAULT ''::"text" NOT NULL,
    "category" "text" DEFAULT ''::"text" NOT NULL,
    "use" "text" NOT NULL,
    "unit" "text" DEFAULT 'unidad'::"text" NOT NULL,
    "parent_id" "uuid",
    "active" boolean DEFAULT true NOT NULL,
    "published" boolean DEFAULT false NOT NULL,
    "price_minor" integer,
    "cost_minor" integer,
    "image_url" "text",
    "revision" bigint DEFAULT 1 NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "items_check" CHECK (("parent_id" IS DISTINCT FROM "id")),
    CONSTRAINT "items_check1" CHECK ((("use" = 'INTERNAL'::"text") OR ("price_minor" IS NOT NULL))),
    CONSTRAINT "items_check2" CHECK (((NOT "published") OR ("active" AND ("use" <> 'INTERNAL'::"text")))),
    CONSTRAINT "items_cost_minor_check" CHECK ((("cost_minor" >= 0) AND ("cost_minor" <= 1000000000))),
    CONSTRAINT "items_name_check" CHECK ((("length"(TRIM(BOTH FROM "name")) >= 1) AND ("length"(TRIM(BOTH FROM "name")) <= 120))),
    CONSTRAINT "items_price_minor_check" CHECK ((("price_minor" >= 1) AND ("price_minor" <= 1000000000))),
    CONSTRAINT "items_revision_check" CHECK ((("revision" >= 1) AND ("revision" <= '9007199254740991'::bigint))),
    CONSTRAINT "items_sku_check" CHECK (("sku" ~ '^[A-Z0-9._-]{1,64}$'::"text")),
    CONSTRAINT "items_unit_check" CHECK (("unit" = 'unidad'::"text")),
    CONSTRAINT "items_use_check" CHECK (("use" = ANY (ARRAY['SALE'::"text", 'INTERNAL'::"text", 'MIXED'::"text"])))
);


ALTER TABLE "inventory"."items" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "inventory"."location_access" (
    "business_id" "uuid" NOT NULL,
    "location_id" "uuid" NOT NULL,
    "staff_member_id" "uuid" NOT NULL
);


ALTER TABLE "inventory"."location_access" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "inventory"."locations" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "name" "text" NOT NULL,
    "staff_member_id" "uuid",
    "active" boolean DEFAULT true NOT NULL,
    "revision" bigint DEFAULT 1 NOT NULL,
    CONSTRAINT "locations_name_check" CHECK ((("length"(TRIM(BOTH FROM "name")) >= 1) AND ("length"(TRIM(BOTH FROM "name")) <= 100))),
    CONSTRAINT "locations_revision_check" CHECK (("revision" > 0))
);


ALTER TABLE "inventory"."locations" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "inventory"."minimums" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "sku" "text" NOT NULL,
    "location_id" "uuid",
    "quantity" integer NOT NULL,
    "revision" bigint DEFAULT 1 NOT NULL,
    CONSTRAINT "minimums_quantity_check" CHECK ((("quantity" >= 0) AND ("quantity" <= 1000000000)))
);


ALTER TABLE "inventory"."minimums" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "inventory"."movements" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "kind" "text" NOT NULL,
    "operation_id" "uuid" NOT NULL,
    "actor_account_id" "uuid" NOT NULL,
    "reason" "text" NOT NULL,
    "effective_at" timestamp with time zone NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "source_reference" "text",
    "corrects_id" "uuid",
    "discrepancy" boolean DEFAULT false NOT NULL,
    CONSTRAINT "movements_check" CHECK ((("kind" = 'CORRECTION'::"text") = ("corrects_id" IS NOT NULL))),
    CONSTRAINT "movements_kind_check" CHECK (("kind" = ANY (ARRAY['OPENING'::"text", 'RECEIPT'::"text", 'CONSUMPTION'::"text", 'LOSS'::"text", 'RETURN'::"text", 'TRANSFER'::"text", 'REALLOCATE'::"text", 'ISSUE'::"text", 'ADJUSTMENT'::"text", 'CORRECTION'::"text", 'DELIVERY'::"text"]))),
    CONSTRAINT "movements_reason_check" CHECK ((("length"(TRIM(BOTH FROM "reason")) >= 3) AND ("length"(TRIM(BOTH FROM "reason")) <= 1000)))
);


ALTER TABLE "inventory"."movements" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "inventory"."positions" (
    "business_id" "uuid" NOT NULL,
    "sku" "text" NOT NULL,
    "location_id" "uuid" NOT NULL,
    "purpose" "text" NOT NULL,
    "physical" integer DEFAULT 0 NOT NULL,
    "version" bigint DEFAULT 0 NOT NULL,
    CONSTRAINT "positions_physical_check" CHECK ((("physical" >= '-1000000000'::integer) AND ("physical" <= 1000000000))),
    CONSTRAINT "positions_purpose_check" CHECK (("purpose" = ANY (ARRAY['SALE'::"text", 'INTERNAL'::"text"]))),
    CONSTRAINT "positions_version_check" CHECK ((("version" >= 0) AND ("version" <= '9007199254740991'::bigint)))
);


ALTER TABLE "inventory"."positions" OWNER TO "postgres";


CREATE OR REPLACE VIEW "inventory"."reconstructed_positions" AS
 SELECT "business_id",
    "sku",
    "location_id",
    "purpose",
    "sum"("delta") AS "physical",
    "max"("position_version") AS "version"
   FROM "inventory"."entries"
  GROUP BY "business_id", "sku", "location_id", "purpose";


ALTER VIEW "inventory"."reconstructed_positions" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "money"."money_allocations" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "money_operation_id" "uuid" NOT NULL,
    "target_type" "text" NOT NULL,
    "target_id" "uuid" NOT NULL,
    "amount_minor" bigint NOT NULL,
    "actor_account_id" "uuid" NOT NULL,
    "operation_id" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "money_allocations_amount_minor_check" CHECK (("amount_minor" > 0)),
    CONSTRAINT "money_allocations_target_type_check" CHECK (("target_type" = ANY (ARRAY['SALE'::"text", 'OBLIGATION'::"text"]))),
    CONSTRAINT "money_allocations_within_confirmed" CHECK (("amount_minor" > 0))
);


ALTER TABLE "money"."money_allocations" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "money"."money_components" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "money_operation_id" "uuid" NOT NULL,
    "position" integer NOT NULL,
    "method" "text" NOT NULL,
    "outcome" "text" NOT NULL,
    "amount_minor" bigint NOT NULL,
    "tendered_minor" bigint,
    "change_minor" bigint DEFAULT 0 NOT NULL,
    "accredited" boolean,
    "external_reference" "text",
    "evidence_reference" "text",
    "currency" "text" DEFAULT 'ARS'::"text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "refund_of_component_id" "uuid",
    CONSTRAINT "money_components_accredited_needs_reference" CHECK ((("method" <> 'TRANSFER'::"text") OR (NOT "accredited") OR (("external_reference" IS NOT NULL) AND ("length"(TRIM(BOTH FROM "external_reference")) > 0)))),
    CONSTRAINT "money_components_amount_minor_check" CHECK (("amount_minor" > 0)),
    CONSTRAINT "money_components_card_outcome" CHECK ((("method" <> 'CARD'::"text") OR ("outcome" = ANY (ARRAY['CONFIRMED'::"text", 'UNKNOWN'::"text"])))),
    CONSTRAINT "money_components_cash_outcome_valid" CHECK ((("method" <> 'CASH'::"text") OR ("outcome" = ANY (ARRAY['CONFIRMED'::"text", 'PENDING'::"text", 'UNKNOWN'::"text"])))),
    CONSTRAINT "money_components_cash_shape" CHECK ((("method" <> 'CASH'::"text") OR (("tendered_minor" IS NOT NULL) AND (("tendered_minor" - "change_minor") = "amount_minor") AND ("change_minor" >= 0)))),
    CONSTRAINT "money_components_change_minor_check" CHECK (("change_minor" >= 0)),
    CONSTRAINT "money_components_currency_check" CHECK (("currency" = 'ARS'::"text")),
    CONSTRAINT "money_components_method_check" CHECK (("method" = ANY (ARRAY['CASH'::"text", 'TRANSFER'::"text", 'CARD'::"text"]))),
    CONSTRAINT "money_components_non_cash_shape" CHECK ((("method" = 'CASH'::"text") OR (("tendered_minor" IS NULL) AND ("change_minor" = 0)))),
    CONSTRAINT "money_components_outcome_check" CHECK (("outcome" = ANY (ARRAY['CONFIRMED'::"text", 'PENDING'::"text", 'UNKNOWN'::"text"]))),
    CONSTRAINT "money_components_position_check" CHECK (("position" >= 1)),
    CONSTRAINT "money_components_transfer_outcome" CHECK ((("method" <> 'TRANSFER'::"text") OR ("accredited" AND ("outcome" = 'CONFIRMED'::"text")) OR ((NOT "accredited") AND ("outcome" = 'PENDING'::"text"))))
);


ALTER TABLE "money"."money_components" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "money"."money_operations" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "operation_id" "uuid" NOT NULL,
    "kind" "text" DEFAULT 'PAYMENT'::"text" NOT NULL,
    "status" "text" DEFAULT 'PROCESSING'::"text" NOT NULL,
    "sale_id" "uuid",
    "obligation_id" "uuid",
    "refund_of_id" "uuid",
    "amount_minor" bigint NOT NULL,
    "confirmed_minor" bigint DEFAULT 0 NOT NULL,
    "change_minor" bigint DEFAULT 0 NOT NULL,
    "currency" "text" DEFAULT 'ARS'::"text" NOT NULL,
    "payer_name" "text",
    "receiver_staff_member_id" "uuid",
    "economic_holder_name" "text",
    "note" "text",
    "revision" bigint DEFAULT 1 NOT NULL,
    "actor_account_id" "uuid" NOT NULL,
    "resolved_at" timestamp with time zone,
    "resolved_by_account_id" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "money_operation_confirmed_within_amount" CHECK (("confirmed_minor" <= "amount_minor")),
    CONSTRAINT "money_operation_failed_has_no_confirmed" CHECK ((("status" <> 'PROVEN_FAILED'::"text") OR ("confirmed_minor" = 0))),
    CONSTRAINT "money_operation_refund_confirmed_non_negative" CHECK ((("kind" <> 'REFUND'::"text") OR ("confirmed_minor" >= 0))),
    CONSTRAINT "money_operation_refund_requires_origin" CHECK ((("kind" = 'REFUND'::"text") = ("refund_of_id" IS NOT NULL))),
    CONSTRAINT "money_operations_amount_minor_check" CHECK (("amount_minor" > 0)),
    CONSTRAINT "money_operations_change_minor_check" CHECK (("change_minor" >= 0)),
    CONSTRAINT "money_operations_confirmed_minor_check" CHECK (("confirmed_minor" >= 0)),
    CONSTRAINT "money_operations_currency_check" CHECK (("currency" = 'ARS'::"text")),
    CONSTRAINT "money_operations_kind_check" CHECK (("kind" = ANY (ARRAY['PAYMENT'::"text", 'REFUND'::"text"]))),
    CONSTRAINT "money_operations_revision_check" CHECK (("revision" > 0)),
    CONSTRAINT "money_operations_status_check" CHECK (("status" = ANY (ARRAY['PROCESSING'::"text", 'SUCCEEDED'::"text", 'PROVEN_FAILED'::"text", 'UNKNOWN'::"text"])))
);


ALTER TABLE "money"."money_operations" OWNER TO "postgres";


COMMENT ON TABLE "money"."money_operations" IS 'H05 CAP-05-02: dinero real registrado una sola vez por operation_id. confirmed_minor es la suma exacta de los componentes CONFIRMED.';



CREATE TABLE IF NOT EXISTS "money"."money_reconciliations" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "cash_session_id" "uuid" NOT NULL,
    "expected_amount_minor" bigint NOT NULL,
    "observed_amount_minor" bigint NOT NULL,
    "difference_minor" bigint NOT NULL,
    "reason" "text" NOT NULL,
    "actor_account_id" "uuid" NOT NULL,
    "operation_id" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "money_reconciliations_difference_exact" CHECK (("difference_minor" = ("observed_amount_minor" - "expected_amount_minor"))),
    CONSTRAINT "money_reconciliations_expected_amount_minor_check" CHECK (("expected_amount_minor" >= 0)),
    CONSTRAINT "money_reconciliations_observed_amount_minor_check" CHECK (("observed_amount_minor" >= 0)),
    CONSTRAINT "money_reconciliations_reason_check" CHECK ((("length"(TRIM(BOTH FROM "reason")) >= 3) AND ("length"(TRIM(BOTH FROM "reason")) <= 500)))
);


ALTER TABLE "money"."money_reconciliations" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "money"."refund_attributions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "refund_id" "uuid" NOT NULL,
    "original_allocation_id" "uuid",
    "amount_minor" bigint NOT NULL,
    CONSTRAINT "refund_attributions_amount_minor_check" CHECK ((("amount_minor" >= 1) AND ("amount_minor" <= 1000000000)))
);


ALTER TABLE "money"."refund_attributions" OWNER TO "postgres";


COMMENT ON COLUMN "money"."refund_attributions"."original_allocation_id" IS 'NULL declara explícitamente devolución de saldo no asignado; no significa origen desconocido.';



CREATE TABLE IF NOT EXISTS "obligations"."expense_obligations" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "operation_id" "uuid" NOT NULL,
    "kind" "text" NOT NULL,
    "title" "text" NOT NULL,
    "counterparty_name" "text" NOT NULL,
    "amount_minor" bigint,
    "amount_state" "text" DEFAULT 'KNOWN'::"text" NOT NULL,
    "currency" "text" DEFAULT 'ARS'::"text" NOT NULL,
    "due_date" "date",
    "status" "text" DEFAULT 'OPEN'::"text" NOT NULL,
    "revision" bigint DEFAULT 1 NOT NULL,
    "note" "text",
    "cancelled_at" timestamp with time zone,
    "actor_account_id" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "settlement_id" "uuid",
    CONSTRAINT "expense_obligations_amount_state_check" CHECK (("amount_state" = ANY (ARRAY['KNOWN'::"text", 'UNKNOWN_AMOUNT'::"text"]))),
    CONSTRAINT "expense_obligations_counterparty_name_check" CHECK ((("length"(TRIM(BOTH FROM "counterparty_name")) >= 1) AND ("length"(TRIM(BOTH FROM "counterparty_name")) <= 160))),
    CONSTRAINT "expense_obligations_currency_check" CHECK (("currency" = 'ARS'::"text")),
    CONSTRAINT "expense_obligations_kind_check" CHECK (("kind" = ANY (ARRAY['PAYABLE'::"text", 'RECEIVABLE'::"text"]))),
    CONSTRAINT "expense_obligations_revision_check" CHECK (("revision" > 0)),
    CONSTRAINT "expense_obligations_status_check" CHECK (("status" = ANY (ARRAY['OPEN'::"text", 'PARTIAL'::"text", 'SETTLED'::"text", 'CANCELLED'::"text"]))),
    CONSTRAINT "expense_obligations_title_check" CHECK ((("length"(TRIM(BOTH FROM "title")) >= 1) AND ("length"(TRIM(BOTH FROM "title")) <= 160))),
    CONSTRAINT "obligations_amount_api_range" CHECK (("amount_minor" <= '9007199254740991'::bigint)),
    CONSTRAINT "obligations_amount_state_exact" CHECK ((("amount_state" = 'UNKNOWN_AMOUNT'::"text") = ("amount_minor" IS NULL))),
    CONSTRAINT "obligations_cancelled_consistency" CHECK ((("status" = 'CANCELLED'::"text") = ("cancelled_at" IS NOT NULL))),
    CONSTRAINT "obligations_known_amount_positive" CHECK ((("amount_minor" IS NULL) OR ("amount_minor" > 0) OR (("amount_minor" = 0) AND ("status" = 'SETTLED'::"text")))),
    CONSTRAINT "obligations_unknown_not_settled" CHECK ((("amount_state" <> 'UNKNOWN_AMOUNT'::"text") OR ("status" <> 'SETTLED'::"text")))
);


ALTER TABLE "obligations"."expense_obligations" OWNER TO "postgres";


COMMENT ON TABLE "obligations"."expense_obligations" IS 'H05 CAP-05-05: gasto u obligación. UNKNOWN_AMOUNT ≠ cero: el importe desconocido es NULL.';



CREATE TABLE IF NOT EXISTS "obligations"."obligation_payments" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "obligation_id" "uuid" NOT NULL,
    "money_operation_id" "uuid" NOT NULL,
    "amount_minor" bigint NOT NULL,
    "kind" "text" DEFAULT 'PAYMENT'::"text" NOT NULL,
    "actor_account_id" "uuid" NOT NULL,
    "operation_id" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "obligation_payments_amount_minor_check" CHECK (("amount_minor" > 0)),
    CONSTRAINT "obligation_payments_kind_check" CHECK (("kind" = ANY (ARRAY['PAYMENT'::"text", 'SETTLEMENT'::"text"])))
);


ALTER TABLE "obligations"."obligation_payments" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "system"."audit_events" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid",
    "actor_account_id" "uuid",
    "operation_id" "uuid",
    "action" "text" NOT NULL,
    "capability" "text",
    "scope" "jsonb",
    "resource_type" "text" NOT NULL,
    "resource_id" "uuid",
    "outcome" "text" NOT NULL,
    "changes" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "occurred_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "audit_events_outcome_check" CHECK (("outcome" = ANY (ARRAY['SUCCEEDED'::"text", 'DENIED'::"text", 'FAILED'::"text", 'UNKNOWN'::"text"])))
);


ALTER TABLE "system"."audit_events" OWNER TO "postgres";


CREATE OR REPLACE VIEW "orders"."order_delivery_receipts" AS
 SELECT "id",
    "business_id",
    "resource_id" AS "orderId",
    ("changes" ->> 'receiverKind'::"text") AS "receiverKind",
    ("changes" ->> 'receiverName'::"text") AS "receiverName",
    ("changes" ->> 'verificationMethod'::"text") AS "verificationMethod",
    "actor_account_id" AS "verifiedByAccountId",
    ("changes" ->> 'saleId'::"text") AS "saleId",
    ("changes" ->> 'checkoutId'::"text") AS "checkoutId",
    ("changes" ->> 'deliveryMovementId'::"text") AS "deliveryMovementId",
    "operation_id" AS "operationId",
    "occurred_at" AS "createdAt"
   FROM "system"."audit_events" "e"
  WHERE (("resource_type" = 'PRODUCT_ORDER'::"text") AND ("action" = ANY (ARRAY['order.delivered'::"text", 'order.delivered_to_third_party'::"text"])));


ALTER VIEW "orders"."order_delivery_receipts" OWNER TO "postgres";


CREATE OR REPLACE VIEW "orders"."order_incidents" AS
 SELECT "id",
    "business_id",
    "resource_id" AS "orderId",
    ("changes" ->> 'kind'::"text") AS "kind",
    COALESCE(("changes" ->> 'status'::"text"), 'OPEN'::"text") AS "status",
    ("changes" ->> 'moneyOperationId'::"text") AS "moneyOperationId",
    ("changes" ->> 'deliveryMovementId'::"text") AS "deliveryMovementId",
    ("changes" ->> 'authorityAccountId'::"text") AS "authorityAccountId",
    ("changes" ->> 'reason'::"text") AS "reason",
    "changes" AS "evidence",
    "operation_id" AS "operationId",
    "occurred_at" AS "createdAt"
   FROM "system"."audit_events" "e"
  WHERE (("resource_type" = 'PRODUCT_ORDER'::"text") AND ("action" ~~ 'order.incident.%'::"text"));


ALTER VIEW "orders"."order_incidents" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "orders"."order_lines" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "order_id" "uuid" NOT NULL,
    "position" integer NOT NULL,
    "sku" "text" NOT NULL,
    "location_id" "uuid",
    "name_snapshot" "text" NOT NULL,
    "category_snapshot" "text" DEFAULT ''::"text" NOT NULL,
    "image_url_snapshot" "text",
    "quantity" integer NOT NULL,
    "unit_price_minor" integer NOT NULL,
    "currency" "text" DEFAULT 'ARS'::"text" NOT NULL,
    "conditions_snapshot" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "confirmed_price_minor" integer,
    "confirmed_quantity" integer,
    "confirmed_at" timestamp with time zone,
    "revision" bigint DEFAULT 1 NOT NULL,
    CONSTRAINT "order_lines_confirmed_price_check" CHECK ((("confirmed_price_minor" IS NULL) = ("confirmed_at" IS NULL))),
    CONSTRAINT "order_lines_confirmed_quantity_check" CHECK ((("confirmed_quantity" IS NULL) = ("confirmed_at" IS NULL))),
    CONSTRAINT "order_lines_currency_check" CHECK (("currency" = 'ARS'::"text")),
    CONSTRAINT "order_lines_name_snapshot_check" CHECK ((("length"(TRIM(BOTH FROM "name_snapshot")) >= 1) AND ("length"(TRIM(BOTH FROM "name_snapshot")) <= 200))),
    CONSTRAINT "order_lines_position_check" CHECK ((("position" >= 1) AND ("position" <= 50))),
    CONSTRAINT "order_lines_quantity_check" CHECK ((("quantity" >= 1) AND ("quantity" <= 1000000000))),
    CONSTRAINT "order_lines_revision_check" CHECK ((("revision" >= 1) AND ("revision" <= '9007199254740991'::bigint))),
    CONSTRAINT "order_lines_unit_price_minor_check" CHECK ((("unit_price_minor" >= 1) AND ("unit_price_minor" <= 1000000000)))
);


ALTER TABLE "orders"."order_lines" OWNER TO "postgres";


COMMENT ON TABLE "orders"."order_lines" IS 'H06: lineas con precio historico. `location_id` nullable: el catalogo publico no revela ubicaciones; H04 resuelve la ubicacion vendible al confirmar.';



CREATE OR REPLACE VIEW "orders"."order_transitions" AS
 SELECT "id",
    "business_id",
    "resource_id" AS "orderId",
    ("changes" ->> 'fromStatus'::"text") AS "fromStatus",
    ("changes" ->> 'toStatus'::"text") AS "toStatus",
    "operation_id" AS "operationId",
    "actor_account_id" AS "actorAccountId",
    "changes",
    "occurred_at"
   FROM "system"."audit_events" "e"
  WHERE (("resource_type" = 'PRODUCT_ORDER'::"text") AND ("action" ~~ 'order.%'::"text") AND ("changes" ? 'toStatus'::"text"));


ALTER VIEW "orders"."order_transitions" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "orders"."product_orders" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "operation_id" "uuid" NOT NULL,
    "status" "text" DEFAULT 'REQUESTED'::"text" NOT NULL,
    "customer_kind" "text" NOT NULL,
    "client_profile_id" "uuid",
    "customer_account_id" "uuid",
    "credential_id" "uuid",
    "sale_id" "uuid",
    "checkout_id" "uuid",
    "currency" "text" DEFAULT 'ARS'::"text" NOT NULL,
    "requested_snapshot" "jsonb" NOT NULL,
    "confirmed_snapshot" "jsonb",
    "total_requested_minor" integer NOT NULL,
    "total_confirmed_minor" integer,
    "rejection_reason" "text",
    "cancellation_reason" "text",
    "revision" bigint DEFAULT 1 NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "created_by_account_id" "uuid",
    CONSTRAINT "product_orders_cancellation_reason_check" CHECK ((("status" <> 'CANCELLED'::"text") OR (("cancellation_reason" IS NOT NULL) AND (("length"(TRIM(BOTH FROM "cancellation_reason")) >= 3) AND ("length"(TRIM(BOTH FROM "cancellation_reason")) <= 500))))),
    CONSTRAINT "product_orders_currency_check" CHECK (("currency" = 'ARS'::"text")),
    CONSTRAINT "product_orders_customer_consistency_check" CHECK (((("customer_kind" = 'CLIENT'::"text") AND ("client_profile_id" IS NOT NULL) AND ("credential_id" IS NULL)) OR (("customer_kind" = 'GUEST'::"text") AND ("client_profile_id" IS NULL) AND ("customer_account_id" IS NULL)))),
    CONSTRAINT "product_orders_customer_kind_check" CHECK (("customer_kind" = ANY (ARRAY['CLIENT'::"text", 'GUEST'::"text"]))),
    CONSTRAINT "product_orders_rejection_reason_check" CHECK ((("status" <> 'REJECTED'::"text") OR (("rejection_reason" IS NOT NULL) AND (("length"(TRIM(BOTH FROM "rejection_reason")) >= 3) AND ("length"(TRIM(BOTH FROM "rejection_reason")) <= 500))))),
    CONSTRAINT "product_orders_revision_check" CHECK ((("revision" >= 1) AND ("revision" <= '9007199254740991'::bigint))),
    CONSTRAINT "product_orders_snapshot_check" CHECK (((("status" = ANY (ARRAY['CONFIRMED'::"text", 'PREPARING'::"text", 'READY'::"text", 'DELIVERED'::"text"])) = ("confirmed_snapshot" IS NOT NULL)) OR ("status" = 'CANCELLED'::"text"))),
    CONSTRAINT "product_orders_status_check" CHECK (("status" = ANY (ARRAY['REQUESTED'::"text", 'CONFIRMED'::"text", 'PREPARING'::"text", 'READY'::"text", 'DELIVERED'::"text", 'REJECTED'::"text", 'CANCELLED'::"text"]))),
    CONSTRAINT "product_orders_total_requested_minor_check" CHECK (("total_requested_minor" > 0))
);


ALTER TABLE "orders"."product_orders" OWNER TO "postgres";


COMMENT ON TABLE "orders"."product_orders" IS 'H06: intencion comercial de retiro, sin stock prometido, sin pago online y sin TTL. La fuente de verdad del pedido es su snapshot.';



COMMENT ON CONSTRAINT "product_orders_snapshot_check" ON "orders"."product_orders" IS 'M4: CONFIRMED..DELIVERED exigen snapshot; REQUESTED/REJECTED no lo tienen; CANCELLED puede conservarlo como historia.';



CREATE TABLE IF NOT EXISTS "sales"."sale_lines" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "sale_id" "uuid" NOT NULL,
    "revision" bigint DEFAULT 1 NOT NULL,
    "position" integer NOT NULL,
    "kind" "text" NOT NULL,
    "service_id" "uuid",
    "sku" "text",
    "location_id" "uuid",
    "name" "text" NOT NULL,
    "quantity" integer NOT NULL,
    "unit_price_minor" bigint NOT NULL,
    "discount_minor" bigint DEFAULT 0 NOT NULL,
    "line_total_minor" bigint NOT NULL,
    "currency" "text" DEFAULT 'ARS'::"text" NOT NULL,
    "duration_minutes" integer,
    "snapshot_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "superseded_at" timestamp with time zone,
    CONSTRAINT "sale_lines_currency_check" CHECK (("currency" = 'ARS'::"text")),
    CONSTRAINT "sale_lines_discount_minor_check" CHECK (("discount_minor" >= 0)),
    CONSTRAINT "sale_lines_discount_within_base_check" CHECK (("discount_minor" <= ("unit_price_minor" * "quantity"))),
    CONSTRAINT "sale_lines_kind_check" CHECK (("kind" = ANY (ARRAY['SERVICE'::"text", 'PRODUCT'::"text"]))),
    CONSTRAINT "sale_lines_line_total_minor_check" CHECK (("line_total_minor" >= 0)),
    CONSTRAINT "sale_lines_name_check" CHECK ((("length"(TRIM(BOTH FROM "name")) >= 1) AND ("length"(TRIM(BOTH FROM "name")) <= 120))),
    CONSTRAINT "sale_lines_position_check" CHECK (("position" >= 1)),
    CONSTRAINT "sale_lines_product_kind_check" CHECK ((("kind" <> 'PRODUCT'::"text") OR (("sku" IS NOT NULL) AND ("location_id" IS NOT NULL)))),
    CONSTRAINT "sale_lines_quantity_check" CHECK ((("quantity" >= 1) AND ("quantity" <= 1000000))),
    CONSTRAINT "sale_lines_revision_check" CHECK (("revision" > 0)),
    CONSTRAINT "sale_lines_service_kind_check" CHECK ((("kind" <> 'SERVICE'::"text") OR ("length"(TRIM(BOTH FROM "name")) > 0))),
    CONSTRAINT "sale_lines_total_exact_check" CHECK (("line_total_minor" = (("unit_price_minor" * "quantity") - "discount_minor"))),
    CONSTRAINT "sale_lines_unit_price_minor_check" CHECK (("unit_price_minor" >= 0))
);


ALTER TABLE "sales"."sale_lines" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "sales"."sales" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "operation_id" "uuid" NOT NULL,
    "status" "text" DEFAULT 'DRAFT'::"text" NOT NULL,
    "source" "text" NOT NULL,
    "attendance_id" "uuid",
    "contact_snapshot" "jsonb",
    "currency" "text" DEFAULT 'ARS'::"text" NOT NULL,
    "total_minor" bigint DEFAULT 0 NOT NULL,
    "revision" bigint DEFAULT 1 NOT NULL,
    "confirmed_at" timestamp with time zone,
    "cancelled_at" timestamp with time zone,
    "cancellation_reason" "text",
    "note" "text",
    "actor_account_id" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "sales_cancelled_consistency" CHECK ((("status" = 'CANCELLED'::"text") = ("cancelled_at" IS NOT NULL))),
    CONSTRAINT "sales_cancelled_requires_reason" CHECK ((("status" <> 'CANCELLED'::"text") OR (("cancellation_reason" IS NOT NULL) AND (("length"(TRIM(BOTH FROM "cancellation_reason")) >= 3) AND ("length"(TRIM(BOTH FROM "cancellation_reason")) <= 500))))),
    CONSTRAINT "sales_confirmed_consistency" CHECK ((("status" <> 'CONFIRMED'::"text") OR ("confirmed_at" IS NOT NULL))),
    CONSTRAINT "sales_confirmed_has_total" CHECK ((("status" <> 'CONFIRMED'::"text") OR ("total_minor" > 0))),
    CONSTRAINT "sales_currency_check" CHECK (("currency" = 'ARS'::"text")),
    CONSTRAINT "sales_revision_check" CHECK (("revision" > 0)),
    CONSTRAINT "sales_source_attendance_check" CHECK ((("source" = 'ATTENDANCE'::"text") = ("attendance_id" IS NOT NULL))),
    CONSTRAINT "sales_source_check" CHECK (("source" = ANY (ARRAY['ATTENDANCE'::"text", 'WALK_IN'::"text", 'DIRECT'::"text"]))),
    CONSTRAINT "sales_status_check" CHECK (("status" = ANY (ARRAY['DRAFT'::"text", 'CONFIRMED'::"text", 'CANCELLED'::"text"]))),
    CONSTRAINT "sales_total_minor_check" CHECK (("total_minor" >= 0)),
    CONSTRAINT "sales_walk_in_requires_contact" CHECK ((("source" <> 'WALK_IN'::"text") OR ("contact_snapshot" IS NOT NULL)))
);


ALTER TABLE "sales"."sales" OWNER TO "postgres";


COMMENT ON TABLE "sales"."sales" IS 'H05 CAP-05-01: venta comercial de servicios y/o productos. Saldo DERIVADO de money.money_allocations; nunca un saldo canónico editable.';



CREATE TABLE IF NOT EXISTS "system"."operation_attempts" (
    "operation_id" "uuid" NOT NULL,
    "business_id" "uuid",
    "actor_account_id" "uuid",
    "command_name" "text" NOT NULL,
    "request_hash" "text" NOT NULL,
    "status" "system"."operation_status" DEFAULT 'STARTED'::"system"."operation_status" NOT NULL,
    "response_status" integer,
    "response_body" "jsonb",
    "error_code" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "completed_at" timestamp with time zone,
    "principal_kind" "text" DEFAULT 'STAFF'::"text" NOT NULL,
    "principal_ref" "text",
    CONSTRAINT "operation_attempts_principal_kind_check" CHECK (("principal_kind" = ANY (ARRAY['STAFF'::"text", 'CLIENT'::"text", 'GUEST_INTENT'::"text", 'GUEST_RESERVATION'::"text"])))
);


ALTER TABLE "system"."operation_attempts" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "team"."professional_profiles" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "staff_member_id" "uuid" NOT NULL,
    "status" "team"."professional_status" DEFAULT 'ACTIVE'::"team"."professional_status" NOT NULL,
    "professional_display_name" "text",
    "bio" "text",
    "public_title" "text",
    "revision" bigint DEFAULT 1 NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "professional_bio_length" CHECK ((("bio" IS NULL) OR ((("length"("bio") >= 1) AND ("length"("bio") <= 500)) AND ("bio" = TRIM(BOTH FROM "bio"))))),
    CONSTRAINT "professional_display_name_length" CHECK ((("professional_display_name" IS NULL) OR ((("length"("professional_display_name") >= 1) AND ("length"("professional_display_name") <= 80)) AND ("professional_display_name" = TRIM(BOTH FROM "professional_display_name"))))),
    CONSTRAINT "professional_profiles_revision_check" CHECK (("revision" >= 1)),
    CONSTRAINT "professional_public_title_length" CHECK ((("public_title" IS NULL) OR ((("length"("public_title") >= 1) AND ("length"("public_title") <= 80)) AND ("public_title" = TRIM(BOTH FROM "public_title")))))
);


ALTER TABLE "team"."professional_profiles" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "team"."staff_date_exception_intervals" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "exception_id" "uuid" NOT NULL,
    "start_minute" integer NOT NULL,
    "end_minute" integer NOT NULL,
    CONSTRAINT "staff_date_exception_intervals_check" CHECK (("start_minute" < "end_minute")),
    CONSTRAINT "staff_date_exception_intervals_end_minute_check" CHECK ((("end_minute" >= 1) AND ("end_minute" <= 1440))),
    CONSTRAINT "staff_date_exception_intervals_start_minute_check" CHECK ((("start_minute" >= 0) AND ("start_minute" <= 1439)))
);


ALTER TABLE "team"."staff_date_exception_intervals" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "team"."staff_date_exceptions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "staff_member_id" "uuid" NOT NULL,
    "local_date" "date" NOT NULL,
    "revision" bigint DEFAULT 1 NOT NULL,
    "reason" "text",
    "created_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "staff_date_exceptions_reason_check" CHECK ((("reason" IS NULL) OR ("length"("reason") <= 500))),
    CONSTRAINT "staff_date_exceptions_revision_check" CHECK (("revision" > 0))
);


ALTER TABLE "team"."staff_date_exceptions" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "team"."staff_effective_unavailability" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "staff_member_id" "uuid" NOT NULL,
    "source_type" "team"."effective_unavailability_source" NOT NULL,
    "source_id" "uuid" NOT NULL,
    "local_date" "date" NOT NULL,
    "start_minute" integer NOT NULL,
    "end_minute" integer NOT NULL,
    "applied_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "released_at" timestamp with time zone,
    CONSTRAINT "staff_effective_unavailability_check" CHECK (("start_minute" < "end_minute")),
    CONSTRAINT "staff_effective_unavailability_end_minute_check" CHECK ((("end_minute" >= 1) AND ("end_minute" <= 1440))),
    CONSTRAINT "staff_effective_unavailability_start_minute_check" CHECK ((("start_minute" >= 0) AND ("start_minute" <= 1439)))
);


ALTER TABLE "team"."staff_effective_unavailability" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "team"."staff_members" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "person_id" "uuid" NOT NULL,
    "employment_status" "team"."employment_status" DEFAULT 'ONBOARDING'::"team"."employment_status" NOT NULL,
    "access_status" "iam"."access_status" DEFAULT 'PENDING_ACTIVATION'::"iam"."access_status" NOT NULL,
    "revision" bigint DEFAULT 1 NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "staff_members_revision_check" CHECK (("revision" > 0))
);


ALTER TABLE "team"."staff_members" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "team"."staff_relationship_periods" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "staff_member_id" "uuid" NOT NULL,
    "started_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "ended_at" timestamp with time zone,
    "ended_reason" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "staff_relationship_periods_check" CHECK ((("ended_at" IS NULL) OR ("ended_at" >= "started_at")))
);


ALTER TABLE "team"."staff_relationship_periods" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "team"."staff_schedule_intervals" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "weekly_schedule_id" "uuid" NOT NULL,
    "weekday" integer NOT NULL,
    "start_minute" integer NOT NULL,
    "end_minute" integer NOT NULL,
    CONSTRAINT "staff_schedule_intervals_check" CHECK (("start_minute" < "end_minute")),
    CONSTRAINT "staff_schedule_intervals_end_minute_check" CHECK ((("end_minute" >= 1) AND ("end_minute" <= 1440))),
    CONSTRAINT "staff_schedule_intervals_start_minute_check" CHECK ((("start_minute" >= 0) AND ("start_minute" <= 1439))),
    CONSTRAINT "staff_schedule_intervals_weekday_check" CHECK ((("weekday" >= 1) AND ("weekday" <= 7)))
);


ALTER TABLE "team"."staff_schedule_intervals" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "team"."staff_service_assignments" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "staff_service_set_id" "uuid" NOT NULL,
    "service_id" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "team"."staff_service_assignments" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "team"."staff_service_sets" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "staff_member_id" "uuid" NOT NULL,
    "revision" bigint DEFAULT 1 NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "staff_service_sets_revision_check" CHECK (("revision" >= 1))
);


ALTER TABLE "team"."staff_service_sets" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "team"."staff_weekly_schedules" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "business_id" "uuid" NOT NULL,
    "staff_member_id" "uuid" NOT NULL,
    "revision" bigint DEFAULT 1 NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "staff_weekly_schedules_revision_check" CHECK (("revision" >= 1))
);


ALTER TABLE "team"."staff_weekly_schedules" OWNER TO "postgres";


ALTER TABLE ONLY "absence"."absence_events"
    ADD CONSTRAINT "absence_events_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "absence"."absence_events"
    ADD CONSTRAINT "absence_events_unique_sequence" UNIQUE ("business_id", "absence_request_id", "sequence");



ALTER TABLE ONLY "absence"."absence_requests"
    ADD CONSTRAINT "absence_requests_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "absence"."absence_requests"
    ADD CONSTRAINT "absence_requests_unique_business_id_id" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "attendance"."attendance_corrections"
    ADD CONSTRAINT "attendance_corrections_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "attendance"."attendance_corrections"
    ADD CONSTRAINT "attendance_corrections_unique_business_id_id" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "attendance"."attendance_events"
    ADD CONSTRAINT "attendance_events_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "attendance"."attendance_events"
    ADD CONSTRAINT "attendance_events_unique_sequence" UNIQUE ("business_id", "attendance_id", "sequence");



ALTER TABLE ONLY "attendance"."attendances"
    ADD CONSTRAINT "attendances_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "attendance"."attendances"
    ADD CONSTRAINT "attendances_unique_business_id_id" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "availability"."allocation_service_requirements"
    ADD CONSTRAINT "allocation_service_requiremen_business_id_allocation_id_ser_key" UNIQUE ("business_id", "allocation_id", "service_id");



ALTER TABLE ONLY "availability"."allocation_service_requirements"
    ADD CONSTRAINT "allocation_service_requirements_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "availability"."business_guards"
    ADD CONSTRAINT "business_guards_pkey" PRIMARY KEY ("business_id");



ALTER TABLE ONLY "availability"."commitment_conflicts"
    ADD CONSTRAINT "commitment_conflicts_business_id_allocation_id_reason_code__key" UNIQUE ("business_id", "allocation_id", "reason_code", "source_operation_id");



ALTER TABLE ONLY "availability"."commitment_conflicts"
    ADD CONSTRAINT "commitment_conflicts_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "availability"."resource_allocations"
    ADD CONSTRAINT "no_overlapping_active_allocations" EXCLUDE USING "gist" ("business_id" WITH =, "staff_member_id" WITH =, "occupied_range" WITH &&) WHERE (("status" = 'ACTIVE'::"availability"."allocation_status"));



ALTER TABLE ONLY "availability"."resource_allocations"
    ADD CONSTRAINT "resource_allocations_business_id_id_key" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "availability"."resource_allocations"
    ADD CONSTRAINT "resource_allocations_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "booking"."guest_credentials"
    ADD CONSTRAINT "guest_credentials_business_id_id_key" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "booking"."guest_credentials"
    ADD CONSTRAINT "guest_credentials_business_id_reservation_id_generation_key" UNIQUE ("business_id", "reservation_id", "generation");



ALTER TABLE ONLY "booking"."guest_credentials"
    ADD CONSTRAINT "guest_credentials_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "booking"."guest_credentials"
    ADD CONSTRAINT "guest_credentials_token_digest_key" UNIQUE ("token_digest");



ALTER TABLE ONLY "booking"."guest_delivery_envelopes"
    ADD CONSTRAINT "guest_delivery_envelopes_business_id_operation_id_key" UNIQUE ("business_id", "operation_id");



ALTER TABLE ONLY "booking"."guest_delivery_envelopes"
    ADD CONSTRAINT "guest_delivery_envelopes_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "booking"."guest_recovery_cases"
    ADD CONSTRAINT "guest_recovery_cases_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "booking"."reservation_events"
    ADD CONSTRAINT "reservation_events_business_id_reservation_id_sequence_key" UNIQUE ("business_id", "reservation_id", "sequence");



ALTER TABLE ONLY "booking"."reservation_events"
    ADD CONSTRAINT "reservation_events_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "booking"."reservation_items"
    ADD CONSTRAINT "reservation_items_business_id_reservation_id_position_key" UNIQUE ("business_id", "reservation_id", "position");



ALTER TABLE ONLY "booking"."reservation_items"
    ADD CONSTRAINT "reservation_items_business_id_reservation_id_service_id_key" UNIQUE ("business_id", "reservation_id", "service_id");



ALTER TABLE ONLY "booking"."reservation_items"
    ADD CONSTRAINT "reservation_items_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "booking"."reservations"
    ADD CONSTRAINT "reservations_business_id_id_key" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "booking"."reservations"
    ADD CONSTRAINT "reservations_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "business"."booking_policy_states"
    ADD CONSTRAINT "booking_policy_states_pkey" PRIMARY KEY ("business_id");



ALTER TABLE ONLY "business"."booking_policy_versions"
    ADD CONSTRAINT "booking_policy_versions_business_id_id_key" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "business"."booking_policy_versions"
    ADD CONSTRAINT "booking_policy_versions_business_id_version_number_key" UNIQUE ("business_id", "version_number");



ALTER TABLE ONLY "business"."booking_policy_versions"
    ADD CONSTRAINT "booking_policy_versions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "business"."business_date_exception_intervals"
    ADD CONSTRAINT "business_date_exception_intervals_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "business"."business_date_exceptions"
    ADD CONSTRAINT "business_date_exceptions_business_id_id_key" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "business"."business_date_exceptions"
    ADD CONSTRAINT "business_date_exceptions_business_id_local_date_key" UNIQUE ("business_id", "local_date");



ALTER TABLE ONLY "business"."business_date_exceptions"
    ADD CONSTRAINT "business_date_exceptions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "business"."business_hours_configs"
    ADD CONSTRAINT "business_hours_configs_business_id_id_key" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "business"."business_hours_configs"
    ADD CONSTRAINT "business_hours_configs_business_id_key" UNIQUE ("business_id");



ALTER TABLE ONLY "business"."business_hours_configs"
    ADD CONSTRAINT "business_hours_configs_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "business"."business_hours_intervals"
    ADD CONSTRAINT "business_hours_intervals_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "business"."businesses"
    ADD CONSTRAINT "businesses_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "business"."businesses"
    ADD CONSTRAINT "businesses_provisioning_key_key" UNIQUE ("provisioning_key");



ALTER TABLE ONLY "cash"."cash_movements"
    ADD CONSTRAINT "cash_movements_business_id_id_key" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "cash"."cash_movements"
    ADD CONSTRAINT "cash_movements_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "cash"."cash_sessions"
    ADD CONSTRAINT "cash_sessions_business_id_id_key" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "cash"."cash_sessions"
    ADD CONSTRAINT "cash_sessions_operation_id_key" UNIQUE ("operation_id");



ALTER TABLE ONLY "cash"."cash_sessions"
    ADD CONSTRAINT "cash_sessions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "cash"."cashboxes"
    ADD CONSTRAINT "cashboxes_business_id_id_key" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "cash"."cashboxes"
    ADD CONSTRAINT "cashboxes_business_id_name_key" UNIQUE ("business_id", "name");



ALTER TABLE ONLY "cash"."cashboxes"
    ADD CONSTRAINT "cashboxes_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "catalog"."service_categories"
    ADD CONSTRAINT "service_categories_business_id_id_key" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "catalog"."service_categories"
    ADD CONSTRAINT "service_categories_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "catalog"."service_terms_versions"
    ADD CONSTRAINT "service_terms_versions_business_id_id_key" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "catalog"."service_terms_versions"
    ADD CONSTRAINT "service_terms_versions_business_id_service_id_id_key" UNIQUE ("business_id", "service_id", "id");



ALTER TABLE ONLY "catalog"."service_terms_versions"
    ADD CONSTRAINT "service_terms_versions_business_id_service_id_version_numbe_key" UNIQUE ("business_id", "service_id", "version_number");



ALTER TABLE ONLY "catalog"."service_terms_versions"
    ADD CONSTRAINT "service_terms_versions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "catalog"."services"
    ADD CONSTRAINT "services_business_id_id_key" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "catalog"."services"
    ADD CONSTRAINT "services_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "checkout"."checkouts"
    ADD CONSTRAINT "checkouts_business_id_id_key" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "checkout"."checkouts"
    ADD CONSTRAINT "checkouts_business_id_source_reference_key" UNIQUE ("business_id", "source_reference");



ALTER TABLE ONLY "checkout"."checkouts"
    ADD CONSTRAINT "checkouts_operation_id_key" UNIQUE ("operation_id");



ALTER TABLE ONLY "checkout"."checkouts"
    ADD CONSTRAINT "checkouts_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "clients"."client_account_links"
    ADD CONSTRAINT "client_account_links_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "clients"."client_account_links"
    ADD CONSTRAINT "client_account_links_unique_key" UNIQUE ("business_id", "client_profile_id", "account_id");



ALTER TABLE ONLY "clients"."client_contacts"
    ADD CONSTRAINT "client_contacts_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "clients"."client_contacts"
    ADD CONSTRAINT "client_contacts_unique_exact_key" UNIQUE ("business_id", "client_profile_id", "type", "normalized_value");



ALTER TABLE ONLY "clients"."client_notes"
    ADD CONSTRAINT "client_notes_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "clients"."client_profiles"
    ADD CONSTRAINT "client_profiles_business_id_key" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "clients"."client_profiles"
    ADD CONSTRAINT "client_profiles_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "clients"."order_credentials"
    ADD CONSTRAINT "order_credentials_business_id_id_key" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "clients"."order_credentials"
    ADD CONSTRAINT "order_credentials_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "clients"."order_credentials"
    ADD CONSTRAINT "order_credentials_token_digest_key" UNIQUE ("token_digest");



ALTER TABLE ONLY "corrections"."corrections"
    ADD CONSTRAINT "corrections_business_id_id_key" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "corrections"."corrections"
    ADD CONSTRAINT "corrections_operation_id_key" UNIQUE ("operation_id");



ALTER TABLE ONLY "corrections"."corrections"
    ADD CONSTRAINT "corrections_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "courses"."course_events"
    ADD CONSTRAINT "course_events_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "courses"."course_session_events"
    ADD CONSTRAINT "course_session_events_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "courses"."course_sessions"
    ADD CONSTRAINT "course_sessions_business_id_id_key" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "courses"."course_sessions"
    ADD CONSTRAINT "course_sessions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "courses"."courses"
    ADD CONSTRAINT "courses_business_id_id_key" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "courses"."courses"
    ADD CONSTRAINT "courses_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "econ"."agreement_versions"
    ADD CONSTRAINT "agreement_versions_agreement_id_version_key" UNIQUE ("agreement_id", "version");



ALTER TABLE ONLY "econ"."agreement_versions"
    ADD CONSTRAINT "agreement_versions_business_id_id_key" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "econ"."agreement_versions"
    ADD CONSTRAINT "agreement_versions_no_overlap" EXCLUDE USING "gist" ("agreement_id" WITH =, "tstzrange"("valid_from", "valid_to", '[)'::"text") WITH &&) WHERE (("status" = 'ACTIVE'::"text"));



ALTER TABLE ONLY "econ"."agreement_versions"
    ADD CONSTRAINT "agreement_versions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "econ"."agreements"
    ADD CONSTRAINT "agreements_business_id_id_key" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "econ"."agreements"
    ADD CONSTRAINT "agreements_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "econ"."estimates"
    ADD CONSTRAINT "estimates_business_id_id_key" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "econ"."estimates"
    ADD CONSTRAINT "estimates_business_id_staff_member_id_period_start_period_e_key" UNIQUE ("business_id", "staff_member_id", "period_start", "period_end");



ALTER TABLE ONLY "econ"."estimates"
    ADD CONSTRAINT "estimates_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "econ"."settlement_adjustments"
    ADD CONSTRAINT "settlement_adjustments_business_id_id_key" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "econ"."settlement_adjustments"
    ADD CONSTRAINT "settlement_adjustments_business_id_operation_id_key" UNIQUE ("business_id", "operation_id");



ALTER TABLE ONLY "econ"."settlement_adjustments"
    ADD CONSTRAINT "settlement_adjustments_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "econ"."settlement_sources"
    ADD CONSTRAINT "settlement_sources_business_id_id_key" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "econ"."settlement_sources"
    ADD CONSTRAINT "settlement_sources_business_id_source_type_source_id_compon_key" UNIQUE ("business_id", "source_type", "source_id", "component");



ALTER TABLE ONLY "econ"."settlement_sources"
    ADD CONSTRAINT "settlement_sources_business_source_key" UNIQUE ("business_id", "source_type", "source_id");



ALTER TABLE ONLY "econ"."settlement_sources"
    ADD CONSTRAINT "settlement_sources_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "econ"."settlements"
    ADD CONSTRAINT "settlements_business_id_id_key" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "econ"."settlements"
    ADD CONSTRAINT "settlements_business_id_staff_member_id_period_start_period_key" UNIQUE ("business_id", "staff_member_id", "period_start", "period_end");



ALTER TABLE ONLY "econ"."settlements"
    ADD CONSTRAINT "settlements_period_no_overlap" EXCLUDE USING "gist" ("business_id" WITH =, "staff_member_id" WITH =, "tstzrange"("period_start", "period_end", '[)'::"text") WITH &&);



ALTER TABLE ONLY "econ"."settlements"
    ADD CONSTRAINT "settlements_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "iam"."access_sessions"
    ADD CONSTRAINT "access_sessions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "iam"."account_invitations"
    ADD CONSTRAINT "account_invitations_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "iam"."account_invitations"
    ADD CONSTRAINT "account_invitations_token_hash_key" UNIQUE ("token_hash");



ALTER TABLE ONLY "iam"."account_recovery_cases"
    ADD CONSTRAINT "account_recovery_cases_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "iam"."account_security_states"
    ADD CONSTRAINT "account_security_states_pkey" PRIMARY KEY ("account_id");



ALTER TABLE ONLY "iam"."capability_grants"
    ADD CONSTRAINT "capability_grants_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "iam"."client_access_sessions"
    ADD CONSTRAINT "client_access_sessions_account_provider_key" UNIQUE ("account_id", "provider_session_id");



ALTER TABLE ONLY "iam"."client_access_sessions"
    ADD CONSTRAINT "client_access_sessions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "iam"."client_identity_states"
    ADD CONSTRAINT "client_identity_states_pkey" PRIMARY KEY ("account_id");



ALTER TABLE ONLY "iam"."client_operations"
    ADD CONSTRAINT "client_operations_pkey" PRIMARY KEY ("operation_id");



ALTER TABLE ONLY "iam"."client_phone_change_states"
    ADD CONSTRAINT "client_phone_change_states_pkey" PRIMARY KEY ("account_id");



ALTER TABLE ONLY "iam"."client_recovery_codes"
    ADD CONSTRAINT "client_recovery_codes_hash_key" UNIQUE ("account_id", "code_hash");



ALTER TABLE ONLY "iam"."client_recovery_codes"
    ADD CONSTRAINT "client_recovery_codes_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "iam"."client_recovery_operations"
    ADD CONSTRAINT "client_recovery_operations_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "iam"."client_security_events"
    ADD CONSTRAINT "client_security_events_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "iam"."credential_operations"
    ADD CONSTRAINT "credential_operations_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "iam"."persons"
    ADD CONSTRAINT "persons_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "iam"."role_assignments"
    ADD CONSTRAINT "role_assignments_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "iam"."staff_role_states"
    ADD CONSTRAINT "staff_role_states_pkey" PRIMARY KEY ("business_id", "staff_member_id");



ALTER TABLE ONLY "iam"."user_accounts"
    ADD CONSTRAINT "user_accounts_auth_user_id_key" UNIQUE ("auth_user_id");



ALTER TABLE ONLY "iam"."user_accounts"
    ADD CONSTRAINT "user_accounts_person_id_key" UNIQUE ("person_id");



ALTER TABLE ONLY "iam"."user_accounts"
    ADD CONSTRAINT "user_accounts_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "iam"."user_accounts"
    ADD CONSTRAINT "user_accounts_verified_email_key" UNIQUE ("verified_email");



ALTER TABLE ONLY "iam"."user_context_preferences"
    ADD CONSTRAINT "user_context_preferences_pkey" PRIMARY KEY ("account_id", "business_id");



ALTER TABLE ONLY "inventory"."adjustments"
    ADD CONSTRAINT "adjustments_movement_id_key" UNIQUE ("movement_id");



ALTER TABLE ONLY "inventory"."adjustments"
    ADD CONSTRAINT "adjustments_operation_id_key" UNIQUE ("operation_id");



ALTER TABLE ONLY "inventory"."adjustments"
    ADD CONSTRAINT "adjustments_pkey" PRIMARY KEY ("count_id");



ALTER TABLE ONLY "inventory"."commitments"
    ADD CONSTRAINT "commitments_business_id_id_key" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "inventory"."commitments"
    ADD CONSTRAINT "commitments_business_id_source_reference_sku_location_id_key" UNIQUE ("business_id", "source_reference", "sku", "location_id");



ALTER TABLE ONLY "inventory"."commitments"
    ADD CONSTRAINT "commitments_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "inventory"."consumptions"
    ADD CONSTRAINT "consumptions_business_id_id_key" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "inventory"."consumptions"
    ADD CONSTRAINT "consumptions_movement_id_key" UNIQUE ("movement_id");



ALTER TABLE ONLY "inventory"."consumptions"
    ADD CONSTRAINT "consumptions_operation_id_key" UNIQUE ("operation_id");



ALTER TABLE ONLY "inventory"."consumptions"
    ADD CONSTRAINT "consumptions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "inventory"."counts"
    ADD CONSTRAINT "counts_business_id_id_key" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "inventory"."counts"
    ADD CONSTRAINT "counts_operation_id_key" UNIQUE ("operation_id");



ALTER TABLE ONLY "inventory"."counts"
    ADD CONSTRAINT "counts_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "inventory"."entries"
    ADD CONSTRAINT "entries_business_id_sku_location_id_purpose_position_versio_key" UNIQUE ("business_id", "sku", "location_id", "purpose", "position_version");



ALTER TABLE ONLY "inventory"."entries"
    ADD CONSTRAINT "entries_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "inventory"."items"
    ADD CONSTRAINT "items_business_id_id_key" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "inventory"."items"
    ADD CONSTRAINT "items_business_id_sku_key" UNIQUE ("business_id", "sku");



ALTER TABLE ONLY "inventory"."items"
    ADD CONSTRAINT "items_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "inventory"."location_access"
    ADD CONSTRAINT "location_access_pkey" PRIMARY KEY ("business_id", "location_id", "staff_member_id");



ALTER TABLE ONLY "inventory"."locations"
    ADD CONSTRAINT "locations_business_id_id_key" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "inventory"."locations"
    ADD CONSTRAINT "locations_business_id_name_key" UNIQUE ("business_id", "name");



ALTER TABLE ONLY "inventory"."locations"
    ADD CONSTRAINT "locations_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "inventory"."minimums"
    ADD CONSTRAINT "minimums_business_id_sku_location_id_key" UNIQUE NULLS NOT DISTINCT ("business_id", "sku", "location_id");



ALTER TABLE ONLY "inventory"."minimums"
    ADD CONSTRAINT "minimums_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "inventory"."movements"
    ADD CONSTRAINT "movements_business_id_id_key" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "inventory"."movements"
    ADD CONSTRAINT "movements_business_id_id_operation_id_key" UNIQUE ("business_id", "id", "operation_id");



ALTER TABLE ONLY "inventory"."movements"
    ADD CONSTRAINT "movements_corrects_id_key" UNIQUE ("corrects_id");



ALTER TABLE ONLY "inventory"."movements"
    ADD CONSTRAINT "movements_operation_id_key" UNIQUE ("operation_id");



ALTER TABLE ONLY "inventory"."movements"
    ADD CONSTRAINT "movements_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "inventory"."positions"
    ADD CONSTRAINT "positions_pkey" PRIMARY KEY ("business_id", "sku", "location_id", "purpose");



ALTER TABLE ONLY "money"."money_allocations"
    ADD CONSTRAINT "money_allocations_business_id_id_key" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "money"."money_allocations"
    ADD CONSTRAINT "money_allocations_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "money"."money_components"
    ADD CONSTRAINT "money_components_business_id_id_key" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "money"."money_components"
    ADD CONSTRAINT "money_components_business_id_money_operation_id_position_key" UNIQUE ("business_id", "money_operation_id", "position");



ALTER TABLE ONLY "money"."money_components"
    ADD CONSTRAINT "money_components_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "money"."money_operations"
    ADD CONSTRAINT "money_operations_business_id_id_key" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "money"."money_operations"
    ADD CONSTRAINT "money_operations_operation_id_key" UNIQUE ("operation_id");



ALTER TABLE ONLY "money"."money_operations"
    ADD CONSTRAINT "money_operations_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "money"."money_reconciliations"
    ADD CONSTRAINT "money_reconciliations_business_id_id_key" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "money"."money_reconciliations"
    ADD CONSTRAINT "money_reconciliations_operation_id_key" UNIQUE ("operation_id");



ALTER TABLE ONLY "money"."money_reconciliations"
    ADD CONSTRAINT "money_reconciliations_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "money"."refund_attributions"
    ADD CONSTRAINT "refund_attributions_business_id_refund_id_original_allocati_key" UNIQUE NULLS NOT DISTINCT ("business_id", "refund_id", "original_allocation_id");



ALTER TABLE ONLY "money"."refund_attributions"
    ADD CONSTRAINT "refund_attributions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "obligations"."expense_obligations"
    ADD CONSTRAINT "expense_obligations_business_id_id_key" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "obligations"."expense_obligations"
    ADD CONSTRAINT "expense_obligations_operation_kind_key" UNIQUE ("operation_id", "kind");



ALTER TABLE ONLY "obligations"."expense_obligations"
    ADD CONSTRAINT "expense_obligations_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "obligations"."obligation_payments"
    ADD CONSTRAINT "obligation_payments_business_id_id_key" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "obligations"."obligation_payments"
    ADD CONSTRAINT "obligation_payments_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "orders"."order_lines"
    ADD CONSTRAINT "order_lines_business_id_id_key" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "orders"."order_lines"
    ADD CONSTRAINT "order_lines_business_id_order_id_position_key" UNIQUE ("business_id", "order_id", "position");



ALTER TABLE ONLY "orders"."order_lines"
    ADD CONSTRAINT "order_lines_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "orders"."product_orders"
    ADD CONSTRAINT "product_orders_business_id_checkout_id_key" UNIQUE ("business_id", "checkout_id");



ALTER TABLE ONLY "orders"."product_orders"
    ADD CONSTRAINT "product_orders_business_id_id_key" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "orders"."product_orders"
    ADD CONSTRAINT "product_orders_business_id_operation_id_key" UNIQUE ("business_id", "operation_id");



ALTER TABLE ONLY "orders"."product_orders"
    ADD CONSTRAINT "product_orders_business_id_sale_id_key" UNIQUE ("business_id", "sale_id");



ALTER TABLE ONLY "orders"."product_orders"
    ADD CONSTRAINT "product_orders_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "sales"."sale_lines"
    ADD CONSTRAINT "sale_lines_business_id_id_key" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "sales"."sale_lines"
    ADD CONSTRAINT "sale_lines_business_id_sale_id_revision_position_key" UNIQUE ("business_id", "sale_id", "revision", "position");



ALTER TABLE ONLY "sales"."sale_lines"
    ADD CONSTRAINT "sale_lines_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "sales"."sales"
    ADD CONSTRAINT "sales_business_id_id_key" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "sales"."sales"
    ADD CONSTRAINT "sales_operation_id_key" UNIQUE ("operation_id");



ALTER TABLE ONLY "sales"."sales"
    ADD CONSTRAINT "sales_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "system"."audit_events"
    ADD CONSTRAINT "audit_events_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "system"."operation_attempts"
    ADD CONSTRAINT "operation_attempts_pkey" PRIMARY KEY ("operation_id");



ALTER TABLE ONLY "system"."operation_attempts"
    ADD CONSTRAINT "operation_business_identity" UNIQUE ("business_id", "operation_id");



ALTER TABLE ONLY "team"."professional_profiles"
    ADD CONSTRAINT "professional_profiles_business_id_key" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "team"."professional_profiles"
    ADD CONSTRAINT "professional_profiles_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "team"."professional_profiles"
    ADD CONSTRAINT "professional_profiles_staff_member_key" UNIQUE ("staff_member_id");



ALTER TABLE ONLY "team"."staff_date_exception_intervals"
    ADD CONSTRAINT "staff_date_exception_intervals_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "team"."staff_date_exceptions"
    ADD CONSTRAINT "staff_date_exceptions_business_id_id_key" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "team"."staff_date_exceptions"
    ADD CONSTRAINT "staff_date_exceptions_business_id_staff_member_id_local_dat_key" UNIQUE ("business_id", "staff_member_id", "local_date");



ALTER TABLE ONLY "team"."staff_date_exceptions"
    ADD CONSTRAINT "staff_date_exceptions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "team"."staff_effective_unavailability"
    ADD CONSTRAINT "staff_effective_unavailabilit_business_id_source_type_sourc_key" UNIQUE ("business_id", "source_type", "source_id", "local_date", "start_minute", "end_minute");



ALTER TABLE ONLY "team"."staff_effective_unavailability"
    ADD CONSTRAINT "staff_effective_unavailability_business_id_id_key" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "team"."staff_effective_unavailability"
    ADD CONSTRAINT "staff_effective_unavailability_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "team"."staff_members"
    ADD CONSTRAINT "staff_members_business_id_id_key" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "team"."staff_members"
    ADD CONSTRAINT "staff_members_business_id_person_id_key" UNIQUE ("business_id", "person_id");



ALTER TABLE ONLY "team"."staff_members"
    ADD CONSTRAINT "staff_members_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "team"."staff_relationship_periods"
    ADD CONSTRAINT "staff_relationship_periods_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "team"."staff_schedule_intervals"
    ADD CONSTRAINT "staff_schedule_intervals_business_id_key" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "team"."staff_schedule_intervals"
    ADD CONSTRAINT "staff_schedule_intervals_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "team"."staff_service_assignments"
    ADD CONSTRAINT "staff_service_assignments_business_set_service_key" UNIQUE ("business_id", "staff_service_set_id", "service_id");



ALTER TABLE ONLY "team"."staff_service_assignments"
    ADD CONSTRAINT "staff_service_assignments_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "team"."staff_service_sets"
    ADD CONSTRAINT "staff_service_sets_business_id_key" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "team"."staff_service_sets"
    ADD CONSTRAINT "staff_service_sets_business_staff_key" UNIQUE ("business_id", "staff_member_id");



ALTER TABLE ONLY "team"."staff_service_sets"
    ADD CONSTRAINT "staff_service_sets_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "team"."staff_weekly_schedules"
    ADD CONSTRAINT "staff_weekly_schedules_business_id_key" UNIQUE ("business_id", "id");



ALTER TABLE ONLY "team"."staff_weekly_schedules"
    ADD CONSTRAINT "staff_weekly_schedules_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "team"."staff_weekly_schedules"
    ADD CONSTRAINT "staff_weekly_schedules_staff_member_key" UNIQUE ("staff_member_id");



CREATE INDEX "absence_events_request" ON "absence"."absence_events" USING "btree" ("business_id", "absence_request_id", "sequence");



CREATE INDEX "absence_requests_requested_by" ON "absence"."absence_requests" USING "btree" ("business_id", "requested_by_account_id");



CREATE INDEX "absence_requests_staff_date" ON "absence"."absence_requests" USING "btree" ("business_id", "staff_member_id", "local_date");



CREATE INDEX "absence_requests_status" ON "absence"."absence_requests" USING "btree" ("business_id", "status");



CREATE INDEX "attendance_corrections_attendance" ON "attendance"."attendance_corrections" USING "btree" ("business_id", "attendance_id", "changed_at" DESC);



CREATE INDEX "attendance_events_attendance" ON "attendance"."attendance_events" USING "btree" ("business_id", "attendance_id", "sequence");



CREATE INDEX "attendances_business_status" ON "attendance"."attendances" USING "btree" ("business_id", "status", "started_at" DESC);



CREATE UNIQUE INDEX "attendances_one_terminal_per_reservation" ON "attendance"."attendances" USING "btree" ("business_id", "reservation_id") WHERE (("reservation_id" IS NOT NULL) AND ("status" = ANY (ARRAY['COMPLETED'::"text", 'PARTIAL'::"text", 'INTERRUPTED'::"text"])));



CREATE INDEX "attendances_reservation" ON "attendance"."attendances" USING "btree" ("business_id", "reservation_id");



CREATE INDEX "attendances_staff_started" ON "attendance"."attendances" USING "btree" ("business_id", "attended_by_staff_member_id", "started_at" DESC);



CREATE INDEX "commitment_conflicts_open" ON "availability"."commitment_conflicts" USING "btree" ("business_id", "status", "detected_at" DESC);



CREATE UNIQUE INDEX "one_active_allocation_per_source" ON "availability"."resource_allocations" USING "btree" ("business_id", "source_type", "source_id") WHERE ("status" = 'ACTIVE'::"availability"."allocation_status");



CREATE INDEX "resource_allocations_source" ON "availability"."resource_allocations" USING "btree" ("business_id", "source_type", "source_id");



CREATE INDEX "resource_allocations_staff_date" ON "availability"."resource_allocations" USING "btree" ("business_id", "staff_member_id", "local_date", "status");



CREATE INDEX "booking_reservation_events_operation" ON "booking"."reservation_events" USING "btree" ("business_id", "operation_id");



CREATE INDEX "booking_reservation_events_reservation" ON "booking"."reservation_events" USING "btree" ("business_id", "reservation_id", "sequence");



CREATE INDEX "booking_reservation_items_reservation" ON "booking"."reservation_items" USING "btree" ("business_id", "reservation_id");



CREATE INDEX "booking_reservations_business_date_status" ON "booking"."reservations" USING "btree" ("business_id", "business_local_date", "status");



CREATE INDEX "booking_reservations_business_status" ON "booking"."reservations" USING "btree" ("business_id", "status", "starts_at");



CREATE INDEX "booking_reservations_operation" ON "booking"."reservations" USING "btree" ("business_id", "created_operation_id");



CREATE INDEX "booking_reservations_owner" ON "booking"."reservations" USING "btree" ("business_id", "owner_account_id") WHERE ("owner_account_id" IS NOT NULL);



CREATE INDEX "booking_reservations_staff_date" ON "booking"."reservations" USING "btree" ("business_id", "staff_member_id", "business_local_date");



CREATE INDEX "booking_reservations_staff_date_status" ON "booking"."reservations" USING "btree" ("business_id", "staff_member_id", "business_local_date", "status");



CREATE INDEX "guest_credentials_lookup" ON "booking"."guest_credentials" USING "btree" ("business_id", "token_digest");



CREATE UNIQUE INDEX "guest_credentials_one_active_per_reservation" ON "booking"."guest_credentials" USING "btree" ("business_id", "reservation_id") WHERE ("status" = 'ACTIVE'::"text");



CREATE INDEX "guest_delivery_envelopes_expiry" ON "booking"."guest_delivery_envelopes" USING "btree" ("expires_at");



CREATE INDEX "guest_recovery_cases_reservation" ON "booking"."guest_recovery_cases" USING "btree" ("business_id", "reservation_id");



CREATE INDEX "business_date_exception_lookup" ON "business"."business_date_exception_intervals" USING "btree" ("business_id", "exception_id", "start_minute");



CREATE INDEX "business_hours_intervals_lookup" ON "business"."business_hours_intervals" USING "btree" ("business_id", "config_id", "weekday", "start_minute");



CREATE INDEX "cash_movements_money" ON "cash"."cash_movements" USING "btree" ("business_id", "money_operation_id") WHERE ("money_operation_id" IS NOT NULL);



CREATE INDEX "cash_movements_session" ON "cash"."cash_movements" USING "btree" ("business_id", "cash_session_id", "created_at");



CREATE UNIQUE INDEX "cash_one_open_session_per_cashbox" ON "cash"."cash_sessions" USING "btree" ("business_id", "cashbox_id") WHERE ("status" = 'OPEN'::"text");



CREATE INDEX "cash_sessions_business_recent" ON "cash"."cash_sessions" USING "btree" ("business_id", "opened_at" DESC, "id" DESC);



CREATE UNIQUE INDEX "catalog_active_category_name" ON "catalog"."service_categories" USING "btree" ("business_id", "lower"(TRIM(BOTH FROM "name"))) WHERE ("lifecycle" = 'ACTIVE'::"catalog"."lifecycle");



CREATE INDEX "catalog_categories_business_created" ON "catalog"."service_categories" USING "btree" ("business_id", "created_at" DESC, "id" DESC);



CREATE INDEX "catalog_services_category" ON "catalog"."services" USING "btree" ("business_id", "category_id", "publication", "lifecycle");



CREATE INDEX "catalog_services_list" ON "catalog"."services" USING "btree" ("business_id", "created_at" DESC, "id" DESC);



CREATE INDEX "catalog_terms_history" ON "catalog"."service_terms_versions" USING "btree" ("business_id", "service_id", "version_number" DESC);



CREATE INDEX "checkouts_business_recent" ON "checkout"."checkouts" USING "btree" ("business_id", "created_at" DESC, "id" DESC);



CREATE INDEX "checkouts_sale" ON "checkout"."checkouts" USING "btree" ("business_id", "sale_id");



CREATE INDEX "client_contacts_search_idx" ON "clients"."client_contacts" USING "btree" ("business_id", "normalized_value");



CREATE UNIQUE INDEX "order_credentials_one_active" ON "clients"."order_credentials" USING "btree" ("business_id", "order_id") WHERE ("status" = 'ACTIVE'::"text");



CREATE INDEX "order_credentials_order" ON "clients"."order_credentials" USING "btree" ("business_id", "order_id", "status");



CREATE INDEX "corrections_business_recent" ON "corrections"."corrections" USING "btree" ("business_id", "created_at" DESC, "id" DESC);



CREATE INDEX "corrections_target" ON "corrections"."corrections" USING "btree" ("business_id", "target_type", "target_id");



CREATE INDEX "course_events_lookup" ON "courses"."course_events" USING "btree" ("business_id", "course_id", "created_at");



CREATE INDEX "course_session_events_lookup" ON "courses"."course_session_events" USING "btree" ("business_id", "session_id", "created_at");



CREATE INDEX "course_sessions_instructor" ON "courses"."course_sessions" USING "btree" ("business_id", "instructor_staff_member_id", "occupied_start_at");



CREATE INDEX "course_sessions_lookup" ON "courses"."course_sessions" USING "btree" ("business_id", "course_id", "local_date");



CREATE INDEX "courses_business_status" ON "courses"."courses" USING "btree" ("business_id", "status");



CREATE INDEX "agreement_versions_effective_lookup" ON "econ"."agreement_versions" USING "btree" ("business_id", "agreement_id", "valid_from", "valid_to");



CREATE INDEX "estimates_lookup" ON "econ"."estimates" USING "btree" ("business_id", "staff_member_id", "period_start");



CREATE UNIQUE INDEX "one_active_agreement_per_staff" ON "econ"."agreements" USING "btree" ("business_id", "staff_member_id") WHERE ("status" = 'ACTIVE'::"text");



CREATE UNIQUE INDEX "settlement_adjustments_causal_source" ON "econ"."settlement_adjustments" USING "btree" ("business_id", "settlement_id", "source_type", "source_id") WHERE (("source_type" = ANY (ARRAY['REFUND'::"text", 'CORRECTION'::"text"])) AND ("source_id" IS NOT NULL));



CREATE INDEX "settlement_sources_lookup" ON "econ"."settlement_sources" USING "btree" ("business_id", "settlement_id");



CREATE INDEX "settlements_lookup" ON "econ"."settlements" USING "btree" ("business_id", "staff_member_id", "period_start");



CREATE UNIQUE INDEX "access_sessions_one_open_provider_session" ON "iam"."access_sessions" USING "btree" ("account_id", "business_id", "auth_session_id") WHERE (("revoked_at" IS NULL) AND ("auth_session_id" IS NOT NULL));



CREATE INDEX "active_owner_lookup" ON "iam"."role_assignments" USING "btree" ("business_id") WHERE (("role" = 'OWNER'::"iam"."role_code") AND ("revoked_at" IS NULL) AND ("effective_at" IS NOT NULL));



CREATE INDEX "active_sessions_by_account" ON "iam"."access_sessions" USING "btree" ("account_id") WHERE ("revoked_at" IS NULL);



CREATE INDEX "client_access_sessions_account_active_idx" ON "iam"."client_access_sessions" USING "btree" ("account_id", "last_seen_at" DESC) WHERE ("revoked_at" IS NULL);



CREATE INDEX "client_operations_identity_idx" ON "iam"."client_operations" USING "btree" ("auth_user_id", "created_at" DESC);



CREATE INDEX "client_recovery_codes_active_batch_idx" ON "iam"."client_recovery_codes" USING "btree" ("account_id", "batch_version") WHERE (("used_at" IS NULL) AND ("revoked_at" IS NULL));



CREATE INDEX "client_recovery_operations_account_idx" ON "iam"."client_recovery_operations" USING "btree" ("account_id", "started_at" DESC);



CREATE INDEX "client_security_events_account_time_idx" ON "iam"."client_security_events" USING "btree" ("account_id", "occurred_at" DESC);



CREATE UNIQUE INDEX "one_active_capability_grant" ON "iam"."capability_grants" USING "btree" ("role_assignment_id", "capability") WHERE ("revoked_at" IS NULL);



CREATE UNIQUE INDEX "one_active_staff_role" ON "iam"."role_assignments" USING "btree" ("staff_member_id", "role") WHERE ("revoked_at" IS NULL);



CREATE UNIQUE INDEX "one_pending_invitation_per_staff" ON "iam"."account_invitations" USING "btree" ("staff_member_id") WHERE ("status" = 'PENDING'::"iam"."invitation_status");



CREATE INDEX "inventory_active_commitments" ON "inventory"."commitments" USING "btree" ("business_id", "sku", "location_id") WHERE ("state" = 'ACTIVE'::"text");



CREATE INDEX "inventory_entry_history" ON "inventory"."entries" USING "btree" ("business_id", "sku", "movement_id");



CREATE INDEX "inventory_movements_recent" ON "inventory"."movements" USING "btree" ("business_id", "created_at" DESC, "id" DESC);



CREATE INDEX "money_allocations_operation" ON "money"."money_allocations" USING "btree" ("business_id", "money_operation_id");



CREATE INDEX "money_allocations_target" ON "money"."money_allocations" USING "btree" ("business_id", "target_type", "target_id");



CREATE UNIQUE INDEX "money_components_one_refund_origin" ON "money"."money_components" USING "btree" ("business_id", "money_operation_id", "refund_of_component_id") WHERE ("refund_of_component_id" IS NOT NULL);



CREATE INDEX "money_components_operation" ON "money"."money_components" USING "btree" ("business_id", "money_operation_id", "position");



CREATE INDEX "money_components_refund_origin" ON "money"."money_components" USING "btree" ("business_id", "refund_of_component_id") WHERE ("refund_of_component_id" IS NOT NULL);



CREATE INDEX "money_components_unconfirmed" ON "money"."money_components" USING "btree" ("business_id", "outcome") WHERE ("outcome" <> 'CONFIRMED'::"text");



CREATE INDEX "money_operations_business_recent" ON "money"."money_operations" USING "btree" ("business_id", "created_at" DESC, "id" DESC);



CREATE INDEX "money_operations_obligation" ON "money"."money_operations" USING "btree" ("business_id", "obligation_id") WHERE ("obligation_id" IS NOT NULL);



CREATE INDEX "money_operations_sale" ON "money"."money_operations" USING "btree" ("business_id", "sale_id") WHERE ("sale_id" IS NOT NULL);



CREATE INDEX "money_operations_unresolved" ON "money"."money_operations" USING "btree" ("business_id", "status") WHERE ("status" = ANY (ARRAY['PROCESSING'::"text", 'UNKNOWN'::"text"]));



CREATE INDEX "refund_attributions_origin" ON "money"."refund_attributions" USING "btree" ("business_id", "original_allocation_id");



CREATE INDEX "obligation_payments_obligation" ON "obligations"."obligation_payments" USING "btree" ("business_id", "obligation_id");



CREATE INDEX "obligations_business_recent" ON "obligations"."expense_obligations" USING "btree" ("business_id", "created_at" DESC, "id" DESC);



CREATE INDEX "obligations_business_status" ON "obligations"."expense_obligations" USING "btree" ("business_id", "status", "due_date");



CREATE INDEX "order_lines_order" ON "orders"."order_lines" USING "btree" ("business_id", "order_id", "position");



CREATE INDEX "product_orders_business_client" ON "orders"."product_orders" USING "btree" ("business_id", "client_profile_id", "created_at" DESC) WHERE ("client_profile_id" IS NOT NULL);



CREATE INDEX "product_orders_business_status" ON "orders"."product_orders" USING "btree" ("business_id", "status", "created_at" DESC, "id" DESC);



CREATE INDEX "product_orders_sale" ON "orders"."product_orders" USING "btree" ("business_id", "sale_id") WHERE ("sale_id" IS NOT NULL);



CREATE INDEX "sale_lines_current" ON "sales"."sale_lines" USING "btree" ("business_id", "sale_id") WHERE ("superseded_at" IS NULL);



CREATE INDEX "sale_lines_sale" ON "sales"."sale_lines" USING "btree" ("business_id", "sale_id", "revision", "position");



CREATE INDEX "sales_business_recent" ON "sales"."sales" USING "btree" ("business_id", "created_at" DESC, "id" DESC);



CREATE INDEX "sales_business_status" ON "sales"."sales" USING "btree" ("business_id", "status", "created_at" DESC);



CREATE UNIQUE INDEX "sales_one_sale_per_attendance" ON "sales"."sales" USING "btree" ("business_id", "attendance_id") WHERE ("attendance_id" IS NOT NULL);



CREATE INDEX "audit_business_time" ON "system"."audit_events" USING "btree" ("business_id", "occurred_at" DESC);



CREATE INDEX "operation_attempts_principal" ON "system"."operation_attempts" USING "btree" ("business_id", "principal_kind", "principal_ref");



CREATE UNIQUE INDEX "one_open_staff_period" ON "team"."staff_relationship_periods" USING "btree" ("staff_member_id") WHERE ("ended_at" IS NULL);



CREATE INDEX "professional_profiles_business_status_idx" ON "team"."professional_profiles" USING "btree" ("business_id", "status", "created_at" DESC, "id" DESC);



CREATE INDEX "staff_date_exception_lookup" ON "team"."staff_date_exception_intervals" USING "btree" ("business_id", "exception_id", "start_minute");



CREATE INDEX "staff_effective_unavailability_lookup" ON "team"."staff_effective_unavailability" USING "btree" ("business_id", "staff_member_id", "local_date") WHERE ("released_at" IS NULL);



CREATE INDEX "staff_schedule_intervals_lookup_idx" ON "team"."staff_schedule_intervals" USING "btree" ("business_id", "weekly_schedule_id", "weekday");



CREATE INDEX "staff_service_assignments_lookup_idx" ON "team"."staff_service_assignments" USING "btree" ("business_id", "staff_service_set_id", "service_id");



CREATE OR REPLACE TRIGGER "absence_events_immutable" BEFORE DELETE OR UPDATE ON "absence"."absence_events" FOR EACH ROW EXECUTE FUNCTION "absence"."reject_event_mutation"();



CREATE OR REPLACE TRIGGER "attendance_events_immutable" BEFORE DELETE OR UPDATE ON "attendance"."attendance_events" FOR EACH ROW EXECUTE FUNCTION "attendance"."reject_event_mutation"();



CREATE CONSTRAINT TRIGGER "allocations_no_delete" AFTER DELETE ON "availability"."resource_allocations" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "booking"."assert_reservation_allocation_integrity"();



CREATE CONSTRAINT TRIGGER "allocations_reservation_integrity" AFTER INSERT OR UPDATE ON "availability"."resource_allocations" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "booking"."assert_reservation_allocation_integrity"();



CREATE CONSTRAINT TRIGGER "course_allocation_integrity" AFTER INSERT OR UPDATE ON "availability"."resource_allocations" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "availability"."assert_course_allocation_integrity"();



CREATE OR REPLACE TRIGGER "reservation_events_immutable" BEFORE DELETE OR UPDATE ON "booking"."reservation_events" FOR EACH ROW EXECUTE FUNCTION "booking"."reject_event_mutation"();



CREATE CONSTRAINT TRIGGER "reservations_allocation_integrity" AFTER INSERT OR UPDATE ON "booking"."reservations" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "booking"."assert_reservation_allocation_integrity"();



CREATE CONSTRAINT TRIGGER "reservations_no_delete" AFTER DELETE ON "booking"."reservations" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "booking"."assert_reservation_allocation_integrity"();



CREATE OR REPLACE TRIGGER "booking_policy_versions_immutable" BEFORE DELETE OR UPDATE ON "business"."booking_policy_versions" FOR EACH ROW EXECUTE FUNCTION "business"."reject_booking_policy_version_update"();



CREATE OR REPLACE TRIGGER "business_availability_guard" AFTER INSERT ON "business"."businesses" FOR EACH ROW EXECUTE FUNCTION "availability"."create_business_guard"();



CREATE OR REPLACE TRIGGER "guard_cash_closed_session" BEFORE UPDATE ON "cash"."cash_sessions" FOR EACH ROW EXECUTE FUNCTION "cash"."guard_closed_session"();



CREATE OR REPLACE TRIGGER "guard_cash_movement_immutability" BEFORE DELETE OR UPDATE ON "cash"."cash_movements" FOR EACH ROW EXECUTE FUNCTION "cash"."guard_movement_immutability"();



CREATE OR REPLACE TRIGGER "guard_cash_movement_session_state" BEFORE INSERT ON "cash"."cash_movements" FOR EACH ROW EXECUTE FUNCTION "cash"."guard_movement_into_closed_session"();



CREATE OR REPLACE TRIGGER "catalog_terms_immutable" BEFORE UPDATE ON "catalog"."service_terms_versions" FOR EACH ROW EXECUTE FUNCTION "catalog"."reject_terms_update"();



CREATE OR REPLACE TRIGGER "guard_checkout_source" BEFORE INSERT OR UPDATE OF "source_reference" ON "checkout"."checkouts" FOR EACH ROW EXECUTE FUNCTION "orders"."guard_checkout_source"();



CREATE OR REPLACE TRIGGER "guard_checkout_status" BEFORE UPDATE ON "checkout"."checkouts" FOR EACH ROW EXECUTE FUNCTION "checkout"."guard_status_regression"();



CREATE OR REPLACE TRIGGER "guard_correction_immutability" BEFORE DELETE OR UPDATE ON "corrections"."corrections" FOR EACH ROW EXECUTE FUNCTION "corrections"."guard_immutability"();



CREATE OR REPLACE TRIGGER "course_events_immutable" BEFORE DELETE OR UPDATE ON "courses"."course_events" FOR EACH ROW EXECUTE FUNCTION "courses"."reject_event_mutation"();



CREATE CONSTRAINT TRIGGER "course_session_allocation_integrity" AFTER INSERT OR UPDATE ON "courses"."course_sessions" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "courses"."assert_session_allocation_integrity"();



CREATE OR REPLACE TRIGGER "course_session_events_immutable" BEFORE DELETE OR UPDATE ON "courses"."course_session_events" FOR EACH ROW EXECUTE FUNCTION "courses"."reject_event_mutation"();



CREATE OR REPLACE TRIGGER "settlement_snapshot_immutable" BEFORE DELETE OR UPDATE ON "econ"."settlements" FOR EACH ROW EXECUTE FUNCTION "econ"."reject_settlement_mutation"();



CREATE OR REPLACE TRIGGER "guard_commitment" BEFORE INSERT OR UPDATE ON "inventory"."commitments" FOR EACH ROW EXECUTE FUNCTION "inventory"."guard_commitment"();



CREATE OR REPLACE TRIGGER "guard_count" BEFORE INSERT ON "inventory"."counts" FOR EACH ROW EXECUTE FUNCTION "inventory"."guard_count"();



CREATE OR REPLACE TRIGGER "guard_item_dimensions" BEFORE UPDATE ON "inventory"."items" FOR EACH ROW EXECUTE FUNCTION "inventory"."guard_item_dimensions"();



CREATE OR REPLACE TRIGGER "guard_location_history" BEFORE UPDATE ON "inventory"."locations" FOR EACH ROW EXECUTE FUNCTION "inventory"."guard_location_history"();



CREATE OR REPLACE TRIGGER "guard_projection" BEFORE INSERT OR DELETE OR UPDATE ON "inventory"."positions" FOR EACH ROW EXECUTE FUNCTION "inventory"."guard_projection"();



CREATE OR REPLACE TRIGGER "immutable_adjustments" BEFORE DELETE OR UPDATE ON "inventory"."adjustments" FOR EACH ROW EXECUTE FUNCTION "inventory"."immutable"();



CREATE OR REPLACE TRIGGER "immutable_consumptions" BEFORE DELETE OR UPDATE ON "inventory"."consumptions" FOR EACH ROW EXECUTE FUNCTION "inventory"."immutable"();



CREATE OR REPLACE TRIGGER "immutable_counts" BEFORE DELETE OR UPDATE ON "inventory"."counts" FOR EACH ROW EXECUTE FUNCTION "inventory"."immutable"();



CREATE OR REPLACE TRIGGER "immutable_entries" BEFORE DELETE OR UPDATE ON "inventory"."entries" FOR EACH ROW EXECUTE FUNCTION "inventory"."immutable"();



CREATE OR REPLACE TRIGGER "immutable_movements" BEFORE DELETE OR UPDATE ON "inventory"."movements" FOR EACH ROW EXECUTE FUNCTION "inventory"."immutable"();



CREATE OR REPLACE TRIGGER "no_truncate_adjustments" BEFORE TRUNCATE ON "inventory"."adjustments" FOR EACH STATEMENT EXECUTE FUNCTION "inventory"."immutable"();



CREATE OR REPLACE TRIGGER "no_truncate_consumptions" BEFORE TRUNCATE ON "inventory"."consumptions" FOR EACH STATEMENT EXECUTE FUNCTION "inventory"."immutable"();



CREATE OR REPLACE TRIGGER "no_truncate_counts" BEFORE TRUNCATE ON "inventory"."counts" FOR EACH STATEMENT EXECUTE FUNCTION "inventory"."immutable"();



CREATE OR REPLACE TRIGGER "no_truncate_entries" BEFORE TRUNCATE ON "inventory"."entries" FOR EACH STATEMENT EXECUTE FUNCTION "inventory"."immutable"();



CREATE OR REPLACE TRIGGER "no_truncate_movements" BEFORE TRUNCATE ON "inventory"."movements" FOR EACH STATEMENT EXECUTE FUNCTION "inventory"."immutable"();



CREATE OR REPLACE TRIGGER "no_truncate_positions" BEFORE TRUNCATE ON "inventory"."positions" FOR EACH STATEMENT EXECUTE FUNCTION "inventory"."immutable"();



CREATE OR REPLACE TRIGGER "project_entry" BEFORE INSERT ON "inventory"."entries" FOR EACH ROW EXECUTE FUNCTION "inventory"."project_entry"();



CREATE CONSTRAINT TRIGGER "validate_adjustment" AFTER INSERT ON "inventory"."adjustments" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "inventory"."validate_adjustment"();



CREATE CONSTRAINT TRIGGER "validate_consumption" AFTER INSERT ON "inventory"."consumptions" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "inventory"."validate_consumption"();



CREATE CONSTRAINT TRIGGER "validate_movement" AFTER INSERT ON "inventory"."movements" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "inventory"."validate_movement"();



CREATE CONSTRAINT TRIGGER "validate_physical_event" AFTER INSERT ON "inventory"."movements" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "inventory"."validate_physical_event"();



CREATE CONSTRAINT TRIGGER "check_new_refund_lineage" AFTER INSERT ON "money"."money_operations" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "money"."check_new_refund_lineage"();



CREATE OR REPLACE TRIGGER "guard_money_allocation_immutability" BEFORE DELETE OR UPDATE ON "money"."money_allocations" FOR EACH ROW EXECUTE FUNCTION "money"."guard_allocation_immutability"();



CREATE OR REPLACE TRIGGER "guard_money_component_immutability" BEFORE DELETE OR UPDATE ON "money"."money_components" FOR EACH ROW EXECUTE FUNCTION "money"."guard_component_immutability"();



CREATE OR REPLACE TRIGGER "guard_money_operation_immutability" BEFORE UPDATE ON "money"."money_operations" FOR EACH ROW EXECUTE FUNCTION "money"."guard_operation_immutability"();



CREATE OR REPLACE TRIGGER "guard_refund_attribution_immutability" BEFORE DELETE OR UPDATE ON "money"."refund_attributions" FOR EACH ROW EXECUTE FUNCTION "money"."guard_allocation_immutability"();



CREATE OR REPLACE TRIGGER "guard_refund_component_lineage" BEFORE INSERT OR UPDATE ON "money"."money_components" FOR EACH ROW EXECUTE FUNCTION "money"."guard_refund_component_lineage"();



CREATE OR REPLACE TRIGGER "guard_obligation_payment_immutability" BEFORE DELETE OR UPDATE ON "obligations"."obligation_payments" FOR EACH ROW EXECUTE FUNCTION "obligations"."guard_payment_immutability"();



CREATE OR REPLACE TRIGGER "guard_obligation_unknown_amount" BEFORE UPDATE ON "obligations"."expense_obligations" FOR EACH ROW EXECUTE FUNCTION "obligations"."guard_unknown_amount"();



CREATE OR REPLACE TRIGGER "guard_confirmed_line" BEFORE DELETE OR UPDATE ON "orders"."order_lines" FOR EACH ROW EXECUTE FUNCTION "orders"."guard_confirmed_line"();



CREATE OR REPLACE TRIGGER "guard_delivered" BEFORE UPDATE ON "orders"."product_orders" FOR EACH ROW EXECUTE FUNCTION "orders"."guard_delivered"();



CREATE OR REPLACE TRIGGER "guard_order_transition" BEFORE UPDATE ON "orders"."product_orders" FOR EACH ROW EXECUTE FUNCTION "orders"."guard_transition"();



CREATE OR REPLACE TRIGGER "guard_confirmed_sale" BEFORE UPDATE ON "sales"."sales" FOR EACH ROW EXECUTE FUNCTION "sales"."guard_confirmed_sale"();



CREATE OR REPLACE TRIGGER "guard_sale_line_immutability" BEFORE DELETE OR UPDATE ON "sales"."sale_lines" FOR EACH ROW EXECUTE FUNCTION "sales"."guard_line_immutability"();



ALTER TABLE ONLY "absence"."absence_events"
    ADD CONSTRAINT "absence_events_actor_account_id_fkey" FOREIGN KEY ("actor_account_id") REFERENCES "iam"."user_accounts"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "absence"."absence_events"
    ADD CONSTRAINT "absence_events_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "business"."businesses"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "absence"."absence_events"
    ADD CONSTRAINT "absence_events_operation_id_fkey" FOREIGN KEY ("operation_id") REFERENCES "system"."operation_attempts"("operation_id") ON DELETE RESTRICT;



ALTER TABLE ONLY "absence"."absence_events"
    ADD CONSTRAINT "absence_events_request_fk" FOREIGN KEY ("business_id", "absence_request_id") REFERENCES "absence"."absence_requests"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "absence"."absence_requests"
    ADD CONSTRAINT "absence_requests_approved_by_account_id_fkey" FOREIGN KEY ("approved_by_account_id") REFERENCES "iam"."user_accounts"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "absence"."absence_requests"
    ADD CONSTRAINT "absence_requests_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "business"."businesses"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "absence"."absence_requests"
    ADD CONSTRAINT "absence_requests_created_operation_id_fkey" FOREIGN KEY ("created_operation_id") REFERENCES "system"."operation_attempts"("operation_id") ON DELETE RESTRICT;



ALTER TABLE ONLY "absence"."absence_requests"
    ADD CONSTRAINT "absence_requests_requested_by_account_id_fkey" FOREIGN KEY ("requested_by_account_id") REFERENCES "iam"."user_accounts"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "absence"."absence_requests"
    ADD CONSTRAINT "absence_requests_staff_fk" FOREIGN KEY ("business_id", "staff_member_id") REFERENCES "team"."staff_members"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "attendance"."attendance_corrections"
    ADD CONSTRAINT "attendance_corrections_attendance_fk" FOREIGN KEY ("business_id", "attendance_id") REFERENCES "attendance"."attendances"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "attendance"."attendance_corrections"
    ADD CONSTRAINT "attendance_corrections_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "business"."businesses"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "attendance"."attendance_corrections"
    ADD CONSTRAINT "attendance_corrections_changed_by_account_id_fkey" FOREIGN KEY ("changed_by_account_id") REFERENCES "iam"."user_accounts"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "attendance"."attendance_events"
    ADD CONSTRAINT "attendance_events_actor_account_id_fkey" FOREIGN KEY ("actor_account_id") REFERENCES "iam"."user_accounts"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "attendance"."attendance_events"
    ADD CONSTRAINT "attendance_events_attendance_fk" FOREIGN KEY ("business_id", "attendance_id") REFERENCES "attendance"."attendances"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "attendance"."attendance_events"
    ADD CONSTRAINT "attendance_events_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "business"."businesses"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "attendance"."attendance_events"
    ADD CONSTRAINT "attendance_events_operation_id_fkey" FOREIGN KEY ("operation_id") REFERENCES "system"."operation_attempts"("operation_id") ON DELETE RESTRICT;



ALTER TABLE ONLY "attendance"."attendances"
    ADD CONSTRAINT "attendances_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "business"."businesses"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "attendance"."attendances"
    ADD CONSTRAINT "attendances_client_profile_fk" FOREIGN KEY ("business_id", "client_profile_id") REFERENCES "clients"."client_profiles"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "attendance"."attendances"
    ADD CONSTRAINT "attendances_registering_staff_fk" FOREIGN KEY ("business_id", "staff_member_id") REFERENCES "team"."staff_members"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "attendance"."attendances"
    ADD CONSTRAINT "attendances_reservation_fk" FOREIGN KEY ("business_id", "reservation_id") REFERENCES "booking"."reservations"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "attendance"."attendances"
    ADD CONSTRAINT "attendances_responsible_staff_fk" FOREIGN KEY ("business_id", "attended_by_staff_member_id") REFERENCES "team"."staff_members"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "availability"."allocation_service_requirements"
    ADD CONSTRAINT "allocation_service_requirements_business_id_allocation_id_fkey" FOREIGN KEY ("business_id", "allocation_id") REFERENCES "availability"."resource_allocations"("business_id", "id") ON DELETE CASCADE;



ALTER TABLE ONLY "availability"."allocation_service_requirements"
    ADD CONSTRAINT "allocation_service_requirements_business_id_service_id_fkey" FOREIGN KEY ("business_id", "service_id") REFERENCES "catalog"."services"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "availability"."business_guards"
    ADD CONSTRAINT "business_guards_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "business"."businesses"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "availability"."commitment_conflicts"
    ADD CONSTRAINT "commitment_conflicts_business_id_allocation_id_fkey" FOREIGN KEY ("business_id", "allocation_id") REFERENCES "availability"."resource_allocations"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "availability"."commitment_conflicts"
    ADD CONSTRAINT "commitment_conflicts_source_operation_id_fkey" FOREIGN KEY ("source_operation_id") REFERENCES "system"."operation_attempts"("operation_id") ON DELETE RESTRICT;



ALTER TABLE ONLY "availability"."resource_allocations"
    ADD CONSTRAINT "resource_allocations_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "business"."businesses"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "availability"."resource_allocations"
    ADD CONSTRAINT "resource_allocations_business_id_staff_member_id_fkey" FOREIGN KEY ("business_id", "staff_member_id") REFERENCES "team"."staff_members"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "booking"."guest_credentials"
    ADD CONSTRAINT "guest_credentials_business_id_reservation_id_fkey" FOREIGN KEY ("business_id", "reservation_id") REFERENCES "booking"."reservations"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "booking"."guest_delivery_envelopes"
    ADD CONSTRAINT "guest_delivery_envelopes_business_id_reservation_id_fkey" FOREIGN KEY ("business_id", "reservation_id") REFERENCES "booking"."reservations"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "booking"."guest_delivery_envelopes"
    ADD CONSTRAINT "guest_delivery_envelopes_operation_id_fkey" FOREIGN KEY ("operation_id") REFERENCES "system"."operation_attempts"("operation_id") ON DELETE RESTRICT;



ALTER TABLE ONLY "booking"."guest_recovery_cases"
    ADD CONSTRAINT "guest_recovery_cases_business_id_requested_by_staff_id_fkey" FOREIGN KEY ("business_id", "requested_by_staff_id") REFERENCES "team"."staff_members"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "booking"."guest_recovery_cases"
    ADD CONSTRAINT "guest_recovery_cases_business_id_reservation_id_fkey" FOREIGN KEY ("business_id", "reservation_id") REFERENCES "booking"."reservations"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "booking"."guest_recovery_cases"
    ADD CONSTRAINT "guest_recovery_cases_business_id_verified_by_staff_id_fkey" FOREIGN KEY ("business_id", "verified_by_staff_id") REFERENCES "team"."staff_members"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "booking"."reservation_events"
    ADD CONSTRAINT "reservation_events_actor_account_id_fkey" FOREIGN KEY ("actor_account_id") REFERENCES "iam"."user_accounts"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "booking"."reservation_events"
    ADD CONSTRAINT "reservation_events_business_id_reservation_id_fkey" FOREIGN KEY ("business_id", "reservation_id") REFERENCES "booking"."reservations"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "booking"."reservation_events"
    ADD CONSTRAINT "reservation_events_operation_id_fkey" FOREIGN KEY ("operation_id") REFERENCES "system"."operation_attempts"("operation_id") ON DELETE RESTRICT;



ALTER TABLE ONLY "booking"."reservation_items"
    ADD CONSTRAINT "reservation_items_business_id_reservation_id_fkey" FOREIGN KEY ("business_id", "reservation_id") REFERENCES "booking"."reservations"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "booking"."reservation_items"
    ADD CONSTRAINT "reservation_items_business_id_service_id_fkey" FOREIGN KEY ("business_id", "service_id") REFERENCES "catalog"."services"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "booking"."reservation_items"
    ADD CONSTRAINT "reservation_items_business_id_terms_version_id_fkey" FOREIGN KEY ("business_id", "terms_version_id") REFERENCES "catalog"."service_terms_versions"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "booking"."reservations"
    ADD CONSTRAINT "reservations_business_id_client_profile_id_fkey" FOREIGN KEY ("business_id", "client_profile_id") REFERENCES "clients"."client_profiles"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "booking"."reservations"
    ADD CONSTRAINT "reservations_business_id_current_allocation_id_fkey" FOREIGN KEY ("business_id", "current_allocation_id") REFERENCES "availability"."resource_allocations"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "booking"."reservations"
    ADD CONSTRAINT "reservations_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "business"."businesses"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "booking"."reservations"
    ADD CONSTRAINT "reservations_business_id_policy_version_id_fkey" FOREIGN KEY ("business_id", "policy_version_id") REFERENCES "business"."booking_policy_versions"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "booking"."reservations"
    ADD CONSTRAINT "reservations_business_id_staff_member_id_fkey" FOREIGN KEY ("business_id", "staff_member_id") REFERENCES "team"."staff_members"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "booking"."reservations"
    ADD CONSTRAINT "reservations_created_operation_id_fkey" FOREIGN KEY ("created_operation_id") REFERENCES "system"."operation_attempts"("operation_id") ON DELETE RESTRICT;



ALTER TABLE ONLY "booking"."reservations"
    ADD CONSTRAINT "reservations_owner_account_id_fkey" FOREIGN KEY ("owner_account_id") REFERENCES "iam"."user_accounts"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "business"."booking_policy_states"
    ADD CONSTRAINT "booking_policy_states_business_id_current_version_id_fkey" FOREIGN KEY ("business_id", "current_version_id") REFERENCES "business"."booking_policy_versions"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "business"."booking_policy_states"
    ADD CONSTRAINT "booking_policy_states_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "business"."businesses"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "business"."booking_policy_versions"
    ADD CONSTRAINT "booking_policy_versions_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "business"."businesses"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "business"."booking_policy_versions"
    ADD CONSTRAINT "booking_policy_versions_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "iam"."user_accounts"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "business"."business_date_exception_intervals"
    ADD CONSTRAINT "business_date_exception_intervals_business_id_exception_id_fkey" FOREIGN KEY ("business_id", "exception_id") REFERENCES "business"."business_date_exceptions"("business_id", "id") ON DELETE CASCADE;



ALTER TABLE ONLY "business"."business_date_exceptions"
    ADD CONSTRAINT "business_date_exceptions_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "business"."businesses"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "business"."business_date_exceptions"
    ADD CONSTRAINT "business_date_exceptions_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "iam"."user_accounts"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "business"."business_hours_configs"
    ADD CONSTRAINT "business_hours_configs_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "business"."businesses"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "business"."business_hours_intervals"
    ADD CONSTRAINT "business_hours_intervals_business_id_config_id_fkey" FOREIGN KEY ("business_id", "config_id") REFERENCES "business"."business_hours_configs"("business_id", "id") ON DELETE CASCADE;



ALTER TABLE ONLY "cash"."cash_movements"
    ADD CONSTRAINT "cash_movements_actor_account_id_fkey" FOREIGN KEY ("actor_account_id") REFERENCES "iam"."user_accounts"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "cash"."cash_movements"
    ADD CONSTRAINT "cash_movements_attempt_fk" FOREIGN KEY ("business_id", "operation_id") REFERENCES "system"."operation_attempts"("business_id", "operation_id") ON DELETE RESTRICT;



ALTER TABLE ONLY "cash"."cash_movements"
    ADD CONSTRAINT "cash_movements_money_fk" FOREIGN KEY ("business_id", "money_operation_id") REFERENCES "money"."money_operations"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "cash"."cash_movements"
    ADD CONSTRAINT "cash_movements_session_fk" FOREIGN KEY ("business_id", "cash_session_id") REFERENCES "cash"."cash_sessions"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "cash"."cash_sessions"
    ADD CONSTRAINT "cash_sessions_attempt_fk" FOREIGN KEY ("business_id", "operation_id") REFERENCES "system"."operation_attempts"("business_id", "operation_id") ON DELETE RESTRICT;



ALTER TABLE ONLY "cash"."cash_sessions"
    ADD CONSTRAINT "cash_sessions_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "business"."businesses"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "cash"."cash_sessions"
    ADD CONSTRAINT "cash_sessions_cashbox_fk" FOREIGN KEY ("business_id", "cashbox_id") REFERENCES "cash"."cashboxes"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "cash"."cash_sessions"
    ADD CONSTRAINT "cash_sessions_closed_by_account_id_fkey" FOREIGN KEY ("closed_by_account_id") REFERENCES "iam"."user_accounts"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "cash"."cash_sessions"
    ADD CONSTRAINT "cash_sessions_opened_by_account_id_fkey" FOREIGN KEY ("opened_by_account_id") REFERENCES "iam"."user_accounts"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "cash"."cashboxes"
    ADD CONSTRAINT "cashboxes_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "business"."businesses"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "catalog"."services"
    ADD CONSTRAINT "catalog_service_category_fk" FOREIGN KEY ("business_id", "category_id") REFERENCES "catalog"."service_categories"("business_id", "id");



ALTER TABLE ONLY "catalog"."services"
    ADD CONSTRAINT "catalog_service_current_terms_fk" FOREIGN KEY ("business_id", "id", "current_terms_version_id") REFERENCES "catalog"."service_terms_versions"("business_id", "service_id", "id");



ALTER TABLE ONLY "catalog"."service_terms_versions"
    ADD CONSTRAINT "catalog_terms_service_fk" FOREIGN KEY ("business_id", "service_id") REFERENCES "catalog"."services"("business_id", "id");



ALTER TABLE ONLY "catalog"."service_categories"
    ADD CONSTRAINT "service_categories_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "business"."businesses"("id");



ALTER TABLE ONLY "catalog"."services"
    ADD CONSTRAINT "services_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "business"."businesses"("id");



ALTER TABLE ONLY "checkout"."checkouts"
    ADD CONSTRAINT "checkouts_actor_account_id_fkey" FOREIGN KEY ("actor_account_id") REFERENCES "iam"."user_accounts"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "checkout"."checkouts"
    ADD CONSTRAINT "checkouts_attempt_fk" FOREIGN KEY ("business_id", "operation_id") REFERENCES "system"."operation_attempts"("business_id", "operation_id") ON DELETE RESTRICT;



ALTER TABLE ONLY "checkout"."checkouts"
    ADD CONSTRAINT "checkouts_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "business"."businesses"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "checkout"."checkouts"
    ADD CONSTRAINT "checkouts_cash_fk" FOREIGN KEY ("business_id", "cash_session_id") REFERENCES "cash"."cash_sessions"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "checkout"."checkouts"
    ADD CONSTRAINT "checkouts_money_fk" FOREIGN KEY ("business_id", "money_operation_id") REFERENCES "money"."money_operations"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "checkout"."checkouts"
    ADD CONSTRAINT "checkouts_sale_fk" FOREIGN KEY ("business_id", "sale_id") REFERENCES "sales"."sales"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "clients"."client_account_links"
    ADD CONSTRAINT "client_account_links_account_fk" FOREIGN KEY ("account_id") REFERENCES "iam"."user_accounts"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "clients"."client_account_links"
    ADD CONSTRAINT "client_account_links_authority_fk" FOREIGN KEY ("authority_id") REFERENCES "iam"."user_accounts"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "clients"."client_account_links"
    ADD CONSTRAINT "client_account_links_profile_fk" FOREIGN KEY ("business_id", "client_profile_id") REFERENCES "clients"."client_profiles"("business_id", "id") ON DELETE CASCADE;



ALTER TABLE ONLY "clients"."client_contacts"
    ADD CONSTRAINT "client_contacts_profile_fk" FOREIGN KEY ("business_id", "client_profile_id") REFERENCES "clients"."client_profiles"("business_id", "id") ON DELETE CASCADE;



ALTER TABLE ONLY "clients"."client_notes"
    ADD CONSTRAINT "client_notes_profile_fk" FOREIGN KEY ("business_id", "client_profile_id") REFERENCES "clients"."client_profiles"("business_id", "id") ON DELETE CASCADE;



ALTER TABLE ONLY "clients"."client_notes"
    ADD CONSTRAINT "client_notes_replaces_fk" FOREIGN KEY ("replaces_note_id") REFERENCES "clients"."client_notes"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "clients"."client_profiles"
    ADD CONSTRAINT "client_profiles_business_fk" FOREIGN KEY ("business_id") REFERENCES "business"."businesses"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "clients"."order_credentials"
    ADD CONSTRAINT "order_credentials_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "business"."businesses"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "clients"."order_credentials"
    ADD CONSTRAINT "order_credentials_reissued_fk" FOREIGN KEY ("business_id", "reissued_from_id") REFERENCES "clients"."order_credentials"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "corrections"."corrections"
    ADD CONSTRAINT "corrections_actor_account_id_fkey" FOREIGN KEY ("actor_account_id") REFERENCES "iam"."user_accounts"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "corrections"."corrections"
    ADD CONSTRAINT "corrections_attempt_fk" FOREIGN KEY ("business_id", "operation_id") REFERENCES "system"."operation_attempts"("business_id", "operation_id") ON DELETE RESTRICT;



ALTER TABLE ONLY "corrections"."corrections"
    ADD CONSTRAINT "corrections_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "business"."businesses"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "courses"."course_events"
    ADD CONSTRAINT "course_events_actor_account_id_fkey" FOREIGN KEY ("actor_account_id") REFERENCES "iam"."user_accounts"("id");



ALTER TABLE ONLY "courses"."course_events"
    ADD CONSTRAINT "course_events_business_id_course_id_fkey" FOREIGN KEY ("business_id", "course_id") REFERENCES "courses"."courses"("business_id", "id");



ALTER TABLE ONLY "courses"."course_events"
    ADD CONSTRAINT "course_events_operation_id_fkey" FOREIGN KEY ("operation_id") REFERENCES "system"."operation_attempts"("operation_id");



ALTER TABLE ONLY "courses"."course_session_events"
    ADD CONSTRAINT "course_session_events_actor_account_id_fkey" FOREIGN KEY ("actor_account_id") REFERENCES "iam"."user_accounts"("id");



ALTER TABLE ONLY "courses"."course_session_events"
    ADD CONSTRAINT "course_session_events_business_id_session_id_fkey" FOREIGN KEY ("business_id", "session_id") REFERENCES "courses"."course_sessions"("business_id", "id");



ALTER TABLE ONLY "courses"."course_session_events"
    ADD CONSTRAINT "course_session_events_operation_id_fkey" FOREIGN KEY ("operation_id") REFERENCES "system"."operation_attempts"("operation_id");



ALTER TABLE ONLY "courses"."course_sessions"
    ADD CONSTRAINT "course_sessions_business_id_course_id_fkey" FOREIGN KEY ("business_id", "course_id") REFERENCES "courses"."courses"("business_id", "id");



ALTER TABLE ONLY "courses"."course_sessions"
    ADD CONSTRAINT "course_sessions_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "business"."businesses"("id");



ALTER TABLE ONLY "courses"."course_sessions"
    ADD CONSTRAINT "course_sessions_business_id_instructor_staff_member_id_fkey" FOREIGN KEY ("business_id", "instructor_staff_member_id") REFERENCES "team"."staff_members"("business_id", "id");



ALTER TABLE ONLY "courses"."course_sessions"
    ADD CONSTRAINT "course_sessions_completed_by_account_id_fkey" FOREIGN KEY ("completed_by_account_id") REFERENCES "iam"."user_accounts"("id");



ALTER TABLE ONLY "courses"."course_sessions"
    ADD CONSTRAINT "course_sessions_confirmed_by_account_id_fkey" FOREIGN KEY ("confirmed_by_account_id") REFERENCES "iam"."user_accounts"("id");



ALTER TABLE ONLY "courses"."course_sessions"
    ADD CONSTRAINT "course_sessions_operation_id_fkey" FOREIGN KEY ("operation_id") REFERENCES "system"."operation_attempts"("operation_id");



ALTER TABLE ONLY "courses"."courses"
    ADD CONSTRAINT "courses_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "business"."businesses"("id");



ALTER TABLE ONLY "courses"."courses"
    ADD CONSTRAINT "courses_created_by_account_id_fkey" FOREIGN KEY ("created_by_account_id") REFERENCES "iam"."user_accounts"("id");



ALTER TABLE ONLY "courses"."courses"
    ADD CONSTRAINT "courses_operation_id_fkey" FOREIGN KEY ("operation_id") REFERENCES "system"."operation_attempts"("operation_id");



ALTER TABLE ONLY "econ"."agreement_versions"
    ADD CONSTRAINT "agreement_versions_business_id_agreement_id_fkey" FOREIGN KEY ("business_id", "agreement_id") REFERENCES "econ"."agreements"("business_id", "id");



ALTER TABLE ONLY "econ"."agreement_versions"
    ADD CONSTRAINT "agreement_versions_created_by_account_id_fkey" FOREIGN KEY ("created_by_account_id") REFERENCES "iam"."user_accounts"("id");



ALTER TABLE ONLY "econ"."agreement_versions"
    ADD CONSTRAINT "agreement_versions_operation_id_fkey" FOREIGN KEY ("operation_id") REFERENCES "system"."operation_attempts"("operation_id");



ALTER TABLE ONLY "econ"."agreements"
    ADD CONSTRAINT "agreements_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "business"."businesses"("id");



ALTER TABLE ONLY "econ"."agreements"
    ADD CONSTRAINT "agreements_business_id_staff_member_id_fkey" FOREIGN KEY ("business_id", "staff_member_id") REFERENCES "team"."staff_members"("business_id", "id");



ALTER TABLE ONLY "econ"."agreements"
    ADD CONSTRAINT "agreements_created_by_account_id_fkey" FOREIGN KEY ("created_by_account_id") REFERENCES "iam"."user_accounts"("id");



ALTER TABLE ONLY "econ"."agreements"
    ADD CONSTRAINT "agreements_operation_id_fkey" FOREIGN KEY ("operation_id") REFERENCES "system"."operation_attempts"("operation_id");



ALTER TABLE ONLY "econ"."estimates"
    ADD CONSTRAINT "estimates_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "business"."businesses"("id");



ALTER TABLE ONLY "econ"."estimates"
    ADD CONSTRAINT "estimates_business_id_staff_member_id_fkey" FOREIGN KEY ("business_id", "staff_member_id") REFERENCES "team"."staff_members"("business_id", "id");



ALTER TABLE ONLY "econ"."settlement_adjustments"
    ADD CONSTRAINT "settlement_adjustments_business_id_settlement_id_fkey" FOREIGN KEY ("business_id", "settlement_id") REFERENCES "econ"."settlements"("business_id", "id");



ALTER TABLE ONLY "econ"."settlement_adjustments"
    ADD CONSTRAINT "settlement_adjustments_created_by_account_id_fkey" FOREIGN KEY ("created_by_account_id") REFERENCES "iam"."user_accounts"("id");



ALTER TABLE ONLY "econ"."settlement_adjustments"
    ADD CONSTRAINT "settlement_adjustments_operation_id_fkey" FOREIGN KEY ("operation_id") REFERENCES "system"."operation_attempts"("operation_id");



ALTER TABLE ONLY "econ"."settlement_sources"
    ADD CONSTRAINT "settlement_sources_business_id_settlement_id_fkey" FOREIGN KEY ("business_id", "settlement_id") REFERENCES "econ"."settlements"("business_id", "id");



ALTER TABLE ONLY "econ"."settlements"
    ADD CONSTRAINT "settlements_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "business"."businesses"("id");



ALTER TABLE ONLY "econ"."settlements"
    ADD CONSTRAINT "settlements_business_id_staff_member_id_fkey" FOREIGN KEY ("business_id", "staff_member_id") REFERENCES "team"."staff_members"("business_id", "id");



ALTER TABLE ONLY "econ"."settlements"
    ADD CONSTRAINT "settlements_closed_by_account_id_fkey" FOREIGN KEY ("closed_by_account_id") REFERENCES "iam"."user_accounts"("id");



ALTER TABLE ONLY "econ"."settlements"
    ADD CONSTRAINT "settlements_operation_id_fkey" FOREIGN KEY ("operation_id") REFERENCES "system"."operation_attempts"("operation_id");



ALTER TABLE ONLY "iam"."access_sessions"
    ADD CONSTRAINT "access_sessions_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "iam"."user_accounts"("id");



ALTER TABLE ONLY "iam"."access_sessions"
    ADD CONSTRAINT "access_sessions_active_role_assignment_id_fkey" FOREIGN KEY ("active_role_assignment_id") REFERENCES "iam"."role_assignments"("id");



ALTER TABLE ONLY "iam"."access_sessions"
    ADD CONSTRAINT "access_sessions_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "business"."businesses"("id");



ALTER TABLE ONLY "iam"."access_sessions"
    ADD CONSTRAINT "access_sessions_staff_member_id_fkey" FOREIGN KEY ("staff_member_id") REFERENCES "team"."staff_members"("id");



ALTER TABLE ONLY "iam"."account_invitations"
    ADD CONSTRAINT "account_invitations_accepted_by_account_id_fkey" FOREIGN KEY ("accepted_by_account_id") REFERENCES "iam"."user_accounts"("id");



ALTER TABLE ONLY "iam"."account_invitations"
    ADD CONSTRAINT "account_invitations_business_id_staff_member_id_fkey" FOREIGN KEY ("business_id", "staff_member_id") REFERENCES "team"."staff_members"("business_id", "id");



ALTER TABLE ONLY "iam"."account_invitations"
    ADD CONSTRAINT "account_invitations_supersedes_id_fkey" FOREIGN KEY ("supersedes_id") REFERENCES "iam"."account_invitations"("id");



ALTER TABLE ONLY "iam"."account_recovery_cases"
    ADD CONSTRAINT "account_recovery_cases_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "iam"."user_accounts"("id");



ALTER TABLE ONLY "iam"."account_recovery_cases"
    ADD CONSTRAINT "account_recovery_cases_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "business"."businesses"("id");



ALTER TABLE ONLY "iam"."account_security_states"
    ADD CONSTRAINT "account_security_states_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "iam"."user_accounts"("id");



ALTER TABLE ONLY "iam"."capability_grants"
    ADD CONSTRAINT "capability_grants_business_id_staff_member_id_fkey" FOREIGN KEY ("business_id", "staff_member_id") REFERENCES "team"."staff_members"("business_id", "id");



ALTER TABLE ONLY "iam"."capability_grants"
    ADD CONSTRAINT "capability_grants_granted_by_account_id_fkey" FOREIGN KEY ("granted_by_account_id") REFERENCES "iam"."user_accounts"("id");



ALTER TABLE ONLY "iam"."capability_grants"
    ADD CONSTRAINT "capability_grants_revoked_by_account_id_fkey" FOREIGN KEY ("revoked_by_account_id") REFERENCES "iam"."user_accounts"("id");



ALTER TABLE ONLY "iam"."capability_grants"
    ADD CONSTRAINT "capability_grants_role_assignment_id_fkey" FOREIGN KEY ("role_assignment_id") REFERENCES "iam"."role_assignments"("id");



ALTER TABLE ONLY "iam"."client_access_sessions"
    ADD CONSTRAINT "client_access_sessions_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "iam"."user_accounts"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "iam"."client_identity_states"
    ADD CONSTRAINT "client_identity_states_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "iam"."user_accounts"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "iam"."client_operations"
    ADD CONSTRAINT "client_operations_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "iam"."user_accounts"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "iam"."client_phone_change_states"
    ADD CONSTRAINT "client_phone_change_states_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "iam"."user_accounts"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "iam"."client_recovery_codes"
    ADD CONSTRAINT "client_recovery_codes_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "iam"."user_accounts"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "iam"."client_recovery_operations"
    ADD CONSTRAINT "client_recovery_operations_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "iam"."user_accounts"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "iam"."client_security_events"
    ADD CONSTRAINT "client_security_events_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "iam"."user_accounts"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "iam"."credential_operations"
    ADD CONSTRAINT "credential_operations_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "iam"."user_accounts"("id");



ALTER TABLE ONLY "iam"."role_assignments"
    ADD CONSTRAINT "role_assignments_assigned_by_account_id_fkey" FOREIGN KEY ("assigned_by_account_id") REFERENCES "iam"."user_accounts"("id");



ALTER TABLE ONLY "iam"."role_assignments"
    ADD CONSTRAINT "role_assignments_business_id_staff_member_id_fkey" FOREIGN KEY ("business_id", "staff_member_id") REFERENCES "team"."staff_members"("business_id", "id");



ALTER TABLE ONLY "iam"."role_assignments"
    ADD CONSTRAINT "role_assignments_revoked_by_account_id_fkey" FOREIGN KEY ("revoked_by_account_id") REFERENCES "iam"."user_accounts"("id");



ALTER TABLE ONLY "iam"."staff_role_states"
    ADD CONSTRAINT "staff_role_states_business_id_staff_member_id_fkey" FOREIGN KEY ("business_id", "staff_member_id") REFERENCES "team"."staff_members"("business_id", "id");



ALTER TABLE ONLY "iam"."user_accounts"
    ADD CONSTRAINT "user_accounts_auth_user_id_fkey" FOREIGN KEY ("auth_user_id") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "iam"."user_accounts"
    ADD CONSTRAINT "user_accounts_person_id_fkey" FOREIGN KEY ("person_id") REFERENCES "iam"."persons"("id");



ALTER TABLE ONLY "iam"."user_context_preferences"
    ADD CONSTRAINT "user_context_preferences_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "iam"."user_accounts"("id");



ALTER TABLE ONLY "iam"."user_context_preferences"
    ADD CONSTRAINT "user_context_preferences_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "business"."businesses"("id");



ALTER TABLE ONLY "iam"."user_context_preferences"
    ADD CONSTRAINT "user_context_preferences_role_assignment_id_fkey" FOREIGN KEY ("role_assignment_id") REFERENCES "iam"."role_assignments"("id");



ALTER TABLE ONLY "inventory"."adjustments"
    ADD CONSTRAINT "adjustments_business_id_count_id_fkey" FOREIGN KEY ("business_id", "count_id") REFERENCES "inventory"."counts"("business_id", "id");



ALTER TABLE ONLY "inventory"."adjustments"
    ADD CONSTRAINT "adjustments_business_id_movement_id_operation_id_fkey" FOREIGN KEY ("business_id", "movement_id", "operation_id") REFERENCES "inventory"."movements"("business_id", "id", "operation_id");



ALTER TABLE ONLY "inventory"."adjustments"
    ADD CONSTRAINT "adjustments_business_id_operation_id_fkey" FOREIGN KEY ("business_id", "operation_id") REFERENCES "system"."operation_attempts"("business_id", "operation_id");



ALTER TABLE ONLY "inventory"."commitments"
    ADD CONSTRAINT "commitments_business_id_delivery_movement_id_fkey" FOREIGN KEY ("business_id", "delivery_movement_id") REFERENCES "inventory"."movements"("business_id", "id");



ALTER TABLE ONLY "inventory"."commitments"
    ADD CONSTRAINT "commitments_business_id_location_id_fkey" FOREIGN KEY ("business_id", "location_id") REFERENCES "inventory"."locations"("business_id", "id");



ALTER TABLE ONLY "inventory"."commitments"
    ADD CONSTRAINT "commitments_business_id_operation_id_fkey" FOREIGN KEY ("business_id", "operation_id") REFERENCES "system"."operation_attempts"("business_id", "operation_id");



ALTER TABLE ONLY "inventory"."commitments"
    ADD CONSTRAINT "commitments_business_id_sku_fkey" FOREIGN KEY ("business_id", "sku") REFERENCES "inventory"."items"("business_id", "sku");



ALTER TABLE ONLY "inventory"."consumptions"
    ADD CONSTRAINT "consumptions_business_id_attendance_id_fkey" FOREIGN KEY ("business_id", "attendance_id") REFERENCES "attendance"."attendances"("business_id", "id");



ALTER TABLE ONLY "inventory"."consumptions"
    ADD CONSTRAINT "consumptions_business_id_movement_id_operation_id_fkey" FOREIGN KEY ("business_id", "movement_id", "operation_id") REFERENCES "inventory"."movements"("business_id", "id", "operation_id");



ALTER TABLE ONLY "inventory"."consumptions"
    ADD CONSTRAINT "consumptions_business_id_used_by_staff_member_id_fkey" FOREIGN KEY ("business_id", "used_by_staff_member_id") REFERENCES "team"."staff_members"("business_id", "id");



ALTER TABLE ONLY "inventory"."counts"
    ADD CONSTRAINT "counts_actor_account_id_fkey" FOREIGN KEY ("actor_account_id") REFERENCES "iam"."user_accounts"("id");



ALTER TABLE ONLY "inventory"."counts"
    ADD CONSTRAINT "counts_business_id_location_id_fkey" FOREIGN KEY ("business_id", "location_id") REFERENCES "inventory"."locations"("business_id", "id");



ALTER TABLE ONLY "inventory"."counts"
    ADD CONSTRAINT "counts_business_id_operation_id_fkey" FOREIGN KEY ("business_id", "operation_id") REFERENCES "system"."operation_attempts"("business_id", "operation_id");



ALTER TABLE ONLY "inventory"."counts"
    ADD CONSTRAINT "counts_business_id_previous_count_id_fkey" FOREIGN KEY ("business_id", "previous_count_id") REFERENCES "inventory"."counts"("business_id", "id");



ALTER TABLE ONLY "inventory"."counts"
    ADD CONSTRAINT "counts_business_id_sku_fkey" FOREIGN KEY ("business_id", "sku") REFERENCES "inventory"."items"("business_id", "sku");



ALTER TABLE ONLY "inventory"."entries"
    ADD CONSTRAINT "entries_business_id_location_id_fkey" FOREIGN KEY ("business_id", "location_id") REFERENCES "inventory"."locations"("business_id", "id");



ALTER TABLE ONLY "inventory"."entries"
    ADD CONSTRAINT "entries_business_id_movement_id_fkey" FOREIGN KEY ("business_id", "movement_id") REFERENCES "inventory"."movements"("business_id", "id");



ALTER TABLE ONLY "inventory"."entries"
    ADD CONSTRAINT "entries_business_id_sku_fkey" FOREIGN KEY ("business_id", "sku") REFERENCES "inventory"."items"("business_id", "sku");



ALTER TABLE ONLY "inventory"."items"
    ADD CONSTRAINT "items_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "business"."businesses"("id");



ALTER TABLE ONLY "inventory"."items"
    ADD CONSTRAINT "items_business_id_parent_id_fkey" FOREIGN KEY ("business_id", "parent_id") REFERENCES "inventory"."items"("business_id", "id");



ALTER TABLE ONLY "inventory"."location_access"
    ADD CONSTRAINT "location_access_business_id_location_id_fkey" FOREIGN KEY ("business_id", "location_id") REFERENCES "inventory"."locations"("business_id", "id");



ALTER TABLE ONLY "inventory"."location_access"
    ADD CONSTRAINT "location_access_business_id_staff_member_id_fkey" FOREIGN KEY ("business_id", "staff_member_id") REFERENCES "team"."staff_members"("business_id", "id");



ALTER TABLE ONLY "inventory"."locations"
    ADD CONSTRAINT "locations_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "business"."businesses"("id");



ALTER TABLE ONLY "inventory"."locations"
    ADD CONSTRAINT "locations_business_id_staff_member_id_fkey" FOREIGN KEY ("business_id", "staff_member_id") REFERENCES "team"."staff_members"("business_id", "id");



ALTER TABLE ONLY "inventory"."minimums"
    ADD CONSTRAINT "minimums_business_id_location_id_fkey" FOREIGN KEY ("business_id", "location_id") REFERENCES "inventory"."locations"("business_id", "id");



ALTER TABLE ONLY "inventory"."minimums"
    ADD CONSTRAINT "minimums_business_id_sku_fkey" FOREIGN KEY ("business_id", "sku") REFERENCES "inventory"."items"("business_id", "sku");



ALTER TABLE ONLY "inventory"."movements"
    ADD CONSTRAINT "movements_actor_account_id_fkey" FOREIGN KEY ("actor_account_id") REFERENCES "iam"."user_accounts"("id");



ALTER TABLE ONLY "inventory"."movements"
    ADD CONSTRAINT "movements_business_id_corrects_id_fkey" FOREIGN KEY ("business_id", "corrects_id") REFERENCES "inventory"."movements"("business_id", "id");



ALTER TABLE ONLY "inventory"."movements"
    ADD CONSTRAINT "movements_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "business"."businesses"("id");



ALTER TABLE ONLY "inventory"."movements"
    ADD CONSTRAINT "movements_business_id_operation_id_fkey" FOREIGN KEY ("business_id", "operation_id") REFERENCES "system"."operation_attempts"("business_id", "operation_id");



ALTER TABLE ONLY "inventory"."positions"
    ADD CONSTRAINT "positions_business_id_location_id_fkey" FOREIGN KEY ("business_id", "location_id") REFERENCES "inventory"."locations"("business_id", "id");



ALTER TABLE ONLY "inventory"."positions"
    ADD CONSTRAINT "positions_business_id_sku_fkey" FOREIGN KEY ("business_id", "sku") REFERENCES "inventory"."items"("business_id", "sku");



ALTER TABLE ONLY "money"."money_allocations"
    ADD CONSTRAINT "money_allocations_actor_account_id_fkey" FOREIGN KEY ("actor_account_id") REFERENCES "iam"."user_accounts"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "money"."money_allocations"
    ADD CONSTRAINT "money_allocations_attempt_fk" FOREIGN KEY ("business_id", "operation_id") REFERENCES "system"."operation_attempts"("business_id", "operation_id") ON DELETE RESTRICT;



ALTER TABLE ONLY "money"."money_allocations"
    ADD CONSTRAINT "money_allocations_operation_fk" FOREIGN KEY ("business_id", "money_operation_id") REFERENCES "money"."money_operations"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "money"."money_components"
    ADD CONSTRAINT "money_components_operation_fk" FOREIGN KEY ("business_id", "money_operation_id") REFERENCES "money"."money_operations"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "money"."money_components"
    ADD CONSTRAINT "money_components_refund_origin_fk" FOREIGN KEY ("business_id", "refund_of_component_id") REFERENCES "money"."money_components"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "money"."money_operations"
    ADD CONSTRAINT "money_operation_attempt_fk" FOREIGN KEY ("business_id", "operation_id") REFERENCES "system"."operation_attempts"("business_id", "operation_id") ON DELETE RESTRICT;



ALTER TABLE ONLY "money"."money_operations"
    ADD CONSTRAINT "money_operation_obligation_fk" FOREIGN KEY ("business_id", "obligation_id") REFERENCES "obligations"."expense_obligations"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "money"."money_operations"
    ADD CONSTRAINT "money_operation_receiver_fk" FOREIGN KEY ("business_id", "receiver_staff_member_id") REFERENCES "team"."staff_members"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "money"."money_operations"
    ADD CONSTRAINT "money_operation_refund_of_fk" FOREIGN KEY ("business_id", "refund_of_id") REFERENCES "money"."money_operations"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "money"."money_operations"
    ADD CONSTRAINT "money_operation_sale_fk" FOREIGN KEY ("business_id", "sale_id") REFERENCES "sales"."sales"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "money"."money_operations"
    ADD CONSTRAINT "money_operations_actor_account_id_fkey" FOREIGN KEY ("actor_account_id") REFERENCES "iam"."user_accounts"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "money"."money_operations"
    ADD CONSTRAINT "money_operations_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "business"."businesses"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "money"."money_operations"
    ADD CONSTRAINT "money_operations_resolved_by_account_id_fkey" FOREIGN KEY ("resolved_by_account_id") REFERENCES "iam"."user_accounts"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "money"."money_reconciliations"
    ADD CONSTRAINT "money_reconciliations_actor_account_id_fkey" FOREIGN KEY ("actor_account_id") REFERENCES "iam"."user_accounts"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "money"."money_reconciliations"
    ADD CONSTRAINT "money_reconciliations_attempt_fk" FOREIGN KEY ("business_id", "operation_id") REFERENCES "system"."operation_attempts"("business_id", "operation_id") ON DELETE RESTRICT;



ALTER TABLE ONLY "money"."money_reconciliations"
    ADD CONSTRAINT "money_reconciliations_session_fk" FOREIGN KEY ("business_id", "cash_session_id") REFERENCES "cash"."cash_sessions"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "money"."refund_attributions"
    ADD CONSTRAINT "refund_attributions_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "business"."businesses"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "money"."refund_attributions"
    ADD CONSTRAINT "refund_attributions_business_id_original_allocation_id_fkey" FOREIGN KEY ("business_id", "original_allocation_id") REFERENCES "money"."money_allocations"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "money"."refund_attributions"
    ADD CONSTRAINT "refund_attributions_business_id_refund_id_fkey" FOREIGN KEY ("business_id", "refund_id") REFERENCES "money"."money_operations"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "obligations"."expense_obligations"
    ADD CONSTRAINT "expense_obligations_actor_account_id_fkey" FOREIGN KEY ("actor_account_id") REFERENCES "iam"."user_accounts"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "obligations"."expense_obligations"
    ADD CONSTRAINT "expense_obligations_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "business"."businesses"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "obligations"."expense_obligations"
    ADD CONSTRAINT "expense_obligations_settlement_fk" FOREIGN KEY ("business_id", "settlement_id") REFERENCES "econ"."settlements"("business_id", "id");



ALTER TABLE ONLY "obligations"."obligation_payments"
    ADD CONSTRAINT "obligation_payments_actor_account_id_fkey" FOREIGN KEY ("actor_account_id") REFERENCES "iam"."user_accounts"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "obligations"."obligation_payments"
    ADD CONSTRAINT "obligation_payments_attempt_fk" FOREIGN KEY ("business_id", "operation_id") REFERENCES "system"."operation_attempts"("business_id", "operation_id") ON DELETE RESTRICT;



ALTER TABLE ONLY "obligations"."obligation_payments"
    ADD CONSTRAINT "obligation_payments_money_fk" FOREIGN KEY ("business_id", "money_operation_id") REFERENCES "money"."money_operations"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "obligations"."obligation_payments"
    ADD CONSTRAINT "obligation_payments_obligation_fk" FOREIGN KEY ("business_id", "obligation_id") REFERENCES "obligations"."expense_obligations"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "obligations"."expense_obligations"
    ADD CONSTRAINT "obligations_attempt_fk" FOREIGN KEY ("business_id", "operation_id") REFERENCES "system"."operation_attempts"("business_id", "operation_id") ON DELETE RESTRICT;



ALTER TABLE ONLY "orders"."order_lines"
    ADD CONSTRAINT "order_lines_item_fk" FOREIGN KEY ("business_id", "sku") REFERENCES "inventory"."items"("business_id", "sku") ON DELETE RESTRICT;



ALTER TABLE ONLY "orders"."order_lines"
    ADD CONSTRAINT "order_lines_location_fk" FOREIGN KEY ("business_id", "location_id") REFERENCES "inventory"."locations"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "orders"."order_lines"
    ADD CONSTRAINT "order_lines_order_fk" FOREIGN KEY ("business_id", "order_id") REFERENCES "orders"."product_orders"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "orders"."product_orders"
    ADD CONSTRAINT "product_orders_account_fk" FOREIGN KEY ("customer_account_id") REFERENCES "iam"."user_accounts"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "orders"."product_orders"
    ADD CONSTRAINT "product_orders_attempt_fk" FOREIGN KEY ("business_id", "operation_id") REFERENCES "system"."operation_attempts"("business_id", "operation_id") ON DELETE RESTRICT;



ALTER TABLE ONLY "orders"."product_orders"
    ADD CONSTRAINT "product_orders_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "business"."businesses"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "orders"."product_orders"
    ADD CONSTRAINT "product_orders_checkout_fk" FOREIGN KEY ("business_id", "checkout_id") REFERENCES "checkout"."checkouts"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "orders"."product_orders"
    ADD CONSTRAINT "product_orders_client_fk" FOREIGN KEY ("business_id", "client_profile_id") REFERENCES "clients"."client_profiles"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "orders"."product_orders"
    ADD CONSTRAINT "product_orders_credential_fk" FOREIGN KEY ("business_id", "credential_id") REFERENCES "clients"."order_credentials"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "orders"."product_orders"
    ADD CONSTRAINT "product_orders_sale_fk" FOREIGN KEY ("business_id", "sale_id") REFERENCES "sales"."sales"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "sales"."sale_lines"
    ADD CONSTRAINT "sale_lines_item_fk" FOREIGN KEY ("business_id", "sku") REFERENCES "inventory"."items"("business_id", "sku") ON DELETE RESTRICT;



ALTER TABLE ONLY "sales"."sale_lines"
    ADD CONSTRAINT "sale_lines_location_fk" FOREIGN KEY ("business_id", "location_id") REFERENCES "inventory"."locations"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "sales"."sale_lines"
    ADD CONSTRAINT "sale_lines_sale_fk" FOREIGN KEY ("business_id", "sale_id") REFERENCES "sales"."sales"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "sales"."sale_lines"
    ADD CONSTRAINT "sale_lines_service_fk" FOREIGN KEY ("business_id", "service_id") REFERENCES "catalog"."services"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "sales"."sales"
    ADD CONSTRAINT "sales_actor_account_id_fkey" FOREIGN KEY ("actor_account_id") REFERENCES "iam"."user_accounts"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "sales"."sales"
    ADD CONSTRAINT "sales_attendance_fk" FOREIGN KEY ("business_id", "attendance_id") REFERENCES "attendance"."attendances"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "sales"."sales"
    ADD CONSTRAINT "sales_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "business"."businesses"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "sales"."sales"
    ADD CONSTRAINT "sales_operation_fk" FOREIGN KEY ("business_id", "operation_id") REFERENCES "system"."operation_attempts"("business_id", "operation_id") ON DELETE RESTRICT;



ALTER TABLE ONLY "system"."audit_events"
    ADD CONSTRAINT "audit_events_actor_account_id_fkey" FOREIGN KEY ("actor_account_id") REFERENCES "iam"."user_accounts"("id");



ALTER TABLE ONLY "system"."audit_events"
    ADD CONSTRAINT "audit_events_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "business"."businesses"("id");



ALTER TABLE ONLY "system"."audit_events"
    ADD CONSTRAINT "audit_events_operation_id_fkey" FOREIGN KEY ("operation_id") REFERENCES "system"."operation_attempts"("operation_id");



ALTER TABLE ONLY "system"."operation_attempts"
    ADD CONSTRAINT "operation_attempts_actor_account_id_fkey" FOREIGN KEY ("actor_account_id") REFERENCES "iam"."user_accounts"("id");



ALTER TABLE ONLY "system"."operation_attempts"
    ADD CONSTRAINT "operation_attempts_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "business"."businesses"("id");



ALTER TABLE ONLY "team"."professional_profiles"
    ADD CONSTRAINT "professional_profiles_staff_fk" FOREIGN KEY ("business_id", "staff_member_id") REFERENCES "team"."staff_members"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "team"."staff_date_exception_intervals"
    ADD CONSTRAINT "staff_date_exception_intervals_business_id_exception_id_fkey" FOREIGN KEY ("business_id", "exception_id") REFERENCES "team"."staff_date_exceptions"("business_id", "id") ON DELETE CASCADE;



ALTER TABLE ONLY "team"."staff_date_exceptions"
    ADD CONSTRAINT "staff_date_exceptions_business_id_staff_member_id_fkey" FOREIGN KEY ("business_id", "staff_member_id") REFERENCES "team"."staff_members"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "team"."staff_date_exceptions"
    ADD CONSTRAINT "staff_date_exceptions_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "iam"."user_accounts"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "team"."staff_effective_unavailability"
    ADD CONSTRAINT "staff_effective_unavailability_business_id_staff_member_id_fkey" FOREIGN KEY ("business_id", "staff_member_id") REFERENCES "team"."staff_members"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "team"."staff_members"
    ADD CONSTRAINT "staff_members_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "business"."businesses"("id");



ALTER TABLE ONLY "team"."staff_members"
    ADD CONSTRAINT "staff_members_person_id_fkey" FOREIGN KEY ("person_id") REFERENCES "iam"."persons"("id");



ALTER TABLE ONLY "team"."staff_relationship_periods"
    ADD CONSTRAINT "staff_relationship_periods_business_id_staff_member_id_fkey" FOREIGN KEY ("business_id", "staff_member_id") REFERENCES "team"."staff_members"("business_id", "id");



ALTER TABLE ONLY "team"."staff_schedule_intervals"
    ADD CONSTRAINT "staff_schedule_intervals_schedule_fk" FOREIGN KEY ("business_id", "weekly_schedule_id") REFERENCES "team"."staff_weekly_schedules"("business_id", "id") ON DELETE CASCADE;



ALTER TABLE ONLY "team"."staff_service_assignments"
    ADD CONSTRAINT "staff_service_assignments_service_fk" FOREIGN KEY ("business_id", "service_id") REFERENCES "catalog"."services"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "team"."staff_service_assignments"
    ADD CONSTRAINT "staff_service_assignments_set_fk" FOREIGN KEY ("business_id", "staff_service_set_id") REFERENCES "team"."staff_service_sets"("business_id", "id") ON DELETE CASCADE;



ALTER TABLE ONLY "team"."staff_service_sets"
    ADD CONSTRAINT "staff_service_sets_staff_fk" FOREIGN KEY ("business_id", "staff_member_id") REFERENCES "team"."staff_members"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE ONLY "team"."staff_weekly_schedules"
    ADD CONSTRAINT "staff_weekly_schedules_staff_fk" FOREIGN KEY ("business_id", "staff_member_id") REFERENCES "team"."staff_members"("business_id", "id") ON DELETE RESTRICT;



ALTER TABLE "availability"."allocation_service_requirements" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "availability"."business_guards" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "availability"."commitment_conflicts" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "availability"."resource_allocations" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "booking"."guest_credentials" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "booking"."guest_delivery_envelopes" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "booking"."guest_recovery_cases" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "booking"."reservation_events" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "booking"."reservation_items" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "booking"."reservations" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "business"."booking_policy_states" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "business"."booking_policy_versions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "business"."business_date_exception_intervals" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "business"."business_date_exceptions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "business"."business_hours_configs" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "business"."business_hours_intervals" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "business"."businesses" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "catalog"."service_categories" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "catalog"."service_terms_versions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "catalog"."services" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "clients"."client_account_links" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "clients"."client_contacts" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "clients"."client_notes" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "clients"."client_profiles" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "clients"."order_credentials" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "courses"."course_events" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "courses"."course_session_events" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "courses"."course_sessions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "courses"."courses" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "econ"."agreement_versions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "econ"."agreements" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "econ"."estimates" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "econ"."settlement_adjustments" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "econ"."settlement_sources" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "econ"."settlements" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "iam"."access_sessions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "iam"."account_invitations" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "iam"."account_recovery_cases" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "iam"."account_security_states" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "iam"."capability_grants" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "iam"."client_access_sessions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "iam"."client_identity_states" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "iam"."client_operations" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "iam"."client_phone_change_states" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "iam"."client_recovery_codes" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "iam"."client_recovery_operations" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "iam"."client_security_events" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "iam"."credential_operations" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "iam"."persons" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "iam"."role_assignments" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "iam"."staff_role_states" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "iam"."user_accounts" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "iam"."user_context_preferences" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "orders"."order_lines" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "orders"."product_orders" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "system"."audit_events" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "system"."operation_attempts" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "team"."professional_profiles" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "team"."staff_date_exception_intervals" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "team"."staff_date_exceptions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "team"."staff_effective_unavailability" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "team"."staff_members" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "team"."staff_relationship_periods" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "team"."staff_schedule_intervals" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "team"."staff_service_assignments" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "team"."staff_service_sets" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "team"."staff_weekly_schedules" ENABLE ROW LEVEL SECURITY;




ALTER PUBLICATION "supabase_realtime" OWNER TO "postgres";


GRANT USAGE ON SCHEMA "absence" TO "service_role";



GRANT USAGE ON SCHEMA "attendance" TO "service_role";



GRANT USAGE ON SCHEMA "availability" TO "service_role";



GRANT USAGE ON SCHEMA "booking" TO "service_role";



GRANT USAGE ON SCHEMA "business" TO "service_role";



GRANT USAGE ON SCHEMA "catalog" TO "service_role";



GRANT USAGE ON SCHEMA "clients" TO "service_role";



GRANT USAGE ON SCHEMA "courses" TO "service_role";



GRANT USAGE ON SCHEMA "econ" TO "service_role";



GRANT USAGE ON SCHEMA "iam" TO "service_role";



GRANT USAGE ON SCHEMA "inventory" TO "service_role";



GRANT USAGE ON SCHEMA "orders" TO "service_role";



GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";



GRANT USAGE ON SCHEMA "system" TO "service_role";



GRANT USAGE ON SCHEMA "team" TO "service_role";



GRANT ALL ON FUNCTION "public"."citextin"("cstring") TO "postgres";
GRANT ALL ON FUNCTION "public"."citextin"("cstring") TO "anon";
GRANT ALL ON FUNCTION "public"."citextin"("cstring") TO "authenticated";
GRANT ALL ON FUNCTION "public"."citextin"("cstring") TO "service_role";



GRANT ALL ON FUNCTION "public"."citextout"("public"."citext") TO "postgres";
GRANT ALL ON FUNCTION "public"."citextout"("public"."citext") TO "anon";
GRANT ALL ON FUNCTION "public"."citextout"("public"."citext") TO "authenticated";
GRANT ALL ON FUNCTION "public"."citextout"("public"."citext") TO "service_role";



GRANT ALL ON FUNCTION "public"."citextrecv"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."citextrecv"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."citextrecv"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."citextrecv"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."citextsend"("public"."citext") TO "postgres";
GRANT ALL ON FUNCTION "public"."citextsend"("public"."citext") TO "anon";
GRANT ALL ON FUNCTION "public"."citextsend"("public"."citext") TO "authenticated";
GRANT ALL ON FUNCTION "public"."citextsend"("public"."citext") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbtreekey16_in"("cstring") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbtreekey16_in"("cstring") TO "anon";
GRANT ALL ON FUNCTION "public"."gbtreekey16_in"("cstring") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbtreekey16_in"("cstring") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbtreekey16_out"("public"."gbtreekey16") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbtreekey16_out"("public"."gbtreekey16") TO "anon";
GRANT ALL ON FUNCTION "public"."gbtreekey16_out"("public"."gbtreekey16") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbtreekey16_out"("public"."gbtreekey16") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbtreekey2_in"("cstring") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbtreekey2_in"("cstring") TO "anon";
GRANT ALL ON FUNCTION "public"."gbtreekey2_in"("cstring") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbtreekey2_in"("cstring") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbtreekey2_out"("public"."gbtreekey2") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbtreekey2_out"("public"."gbtreekey2") TO "anon";
GRANT ALL ON FUNCTION "public"."gbtreekey2_out"("public"."gbtreekey2") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbtreekey2_out"("public"."gbtreekey2") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbtreekey32_in"("cstring") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbtreekey32_in"("cstring") TO "anon";
GRANT ALL ON FUNCTION "public"."gbtreekey32_in"("cstring") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbtreekey32_in"("cstring") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbtreekey32_out"("public"."gbtreekey32") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbtreekey32_out"("public"."gbtreekey32") TO "anon";
GRANT ALL ON FUNCTION "public"."gbtreekey32_out"("public"."gbtreekey32") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbtreekey32_out"("public"."gbtreekey32") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbtreekey4_in"("cstring") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbtreekey4_in"("cstring") TO "anon";
GRANT ALL ON FUNCTION "public"."gbtreekey4_in"("cstring") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbtreekey4_in"("cstring") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbtreekey4_out"("public"."gbtreekey4") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbtreekey4_out"("public"."gbtreekey4") TO "anon";
GRANT ALL ON FUNCTION "public"."gbtreekey4_out"("public"."gbtreekey4") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbtreekey4_out"("public"."gbtreekey4") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbtreekey8_in"("cstring") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbtreekey8_in"("cstring") TO "anon";
GRANT ALL ON FUNCTION "public"."gbtreekey8_in"("cstring") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbtreekey8_in"("cstring") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbtreekey8_out"("public"."gbtreekey8") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbtreekey8_out"("public"."gbtreekey8") TO "anon";
GRANT ALL ON FUNCTION "public"."gbtreekey8_out"("public"."gbtreekey8") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbtreekey8_out"("public"."gbtreekey8") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbtreekey_var_in"("cstring") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbtreekey_var_in"("cstring") TO "anon";
GRANT ALL ON FUNCTION "public"."gbtreekey_var_in"("cstring") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbtreekey_var_in"("cstring") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbtreekey_var_out"("public"."gbtreekey_var") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbtreekey_var_out"("public"."gbtreekey_var") TO "anon";
GRANT ALL ON FUNCTION "public"."gbtreekey_var_out"("public"."gbtreekey_var") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbtreekey_var_out"("public"."gbtreekey_var") TO "service_role";



GRANT ALL ON FUNCTION "public"."citext"(boolean) TO "postgres";
GRANT ALL ON FUNCTION "public"."citext"(boolean) TO "anon";
GRANT ALL ON FUNCTION "public"."citext"(boolean) TO "authenticated";
GRANT ALL ON FUNCTION "public"."citext"(boolean) TO "service_role";



GRANT ALL ON FUNCTION "public"."citext"(character) TO "postgres";
GRANT ALL ON FUNCTION "public"."citext"(character) TO "anon";
GRANT ALL ON FUNCTION "public"."citext"(character) TO "authenticated";
GRANT ALL ON FUNCTION "public"."citext"(character) TO "service_role";



GRANT ALL ON FUNCTION "public"."citext"("inet") TO "postgres";
GRANT ALL ON FUNCTION "public"."citext"("inet") TO "anon";
GRANT ALL ON FUNCTION "public"."citext"("inet") TO "authenticated";
GRANT ALL ON FUNCTION "public"."citext"("inet") TO "service_role";



REVOKE ALL ON FUNCTION "availability"."assert_course_allocation_integrity"() FROM PUBLIC;
GRANT ALL ON FUNCTION "availability"."assert_course_allocation_integrity"() TO "service_role";



REVOKE ALL ON FUNCTION "availability"."course_session_absence_conflicts"("p_business_id" "uuid", "p_staff_member_id" "uuid", "p_local_date" "date", "p_start_minute" integer, "p_end_minute" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "availability"."course_session_absence_conflicts"("p_business_id" "uuid", "p_staff_member_id" "uuid", "p_local_date" "date", "p_start_minute" integer, "p_end_minute" integer) TO "service_role";



REVOKE ALL ON FUNCTION "cash"."guard_closed_session"() FROM PUBLIC;
GRANT ALL ON FUNCTION "cash"."guard_closed_session"() TO "service_role";



REVOKE ALL ON FUNCTION "cash"."guard_movement_immutability"() FROM PUBLIC;
GRANT ALL ON FUNCTION "cash"."guard_movement_immutability"() TO "service_role";



REVOKE ALL ON FUNCTION "cash"."guard_movement_into_closed_session"() FROM PUBLIC;
GRANT ALL ON FUNCTION "cash"."guard_movement_into_closed_session"() TO "service_role";



REVOKE ALL ON FUNCTION "checkout"."guard_status_regression"() FROM PUBLIC;
GRANT ALL ON FUNCTION "checkout"."guard_status_regression"() TO "service_role";



REVOKE ALL ON FUNCTION "corrections"."guard_immutability"() FROM PUBLIC;
GRANT ALL ON FUNCTION "corrections"."guard_immutability"() TO "service_role";



REVOKE ALL ON FUNCTION "courses"."assert_session_allocation_integrity"() FROM PUBLIC;
GRANT ALL ON FUNCTION "courses"."assert_session_allocation_integrity"() TO "service_role";



REVOKE ALL ON FUNCTION "courses"."reject_event_mutation"() FROM PUBLIC;
GRANT ALL ON FUNCTION "courses"."reject_event_mutation"() TO "service_role";



REVOKE ALL ON FUNCTION "econ"."reject_settlement_mutation"() FROM PUBLIC;
GRANT ALL ON FUNCTION "econ"."reject_settlement_mutation"() TO "service_role";






















































































































































REVOKE ALL ON FUNCTION "inventory"."guard_commitment"() FROM PUBLIC;
GRANT ALL ON FUNCTION "inventory"."guard_commitment"() TO "service_role";



REVOKE ALL ON FUNCTION "inventory"."guard_count"() FROM PUBLIC;
GRANT ALL ON FUNCTION "inventory"."guard_count"() TO "service_role";



REVOKE ALL ON FUNCTION "inventory"."guard_item_dimensions"() FROM PUBLIC;
GRANT ALL ON FUNCTION "inventory"."guard_item_dimensions"() TO "service_role";



REVOKE ALL ON FUNCTION "inventory"."guard_location_history"() FROM PUBLIC;
GRANT ALL ON FUNCTION "inventory"."guard_location_history"() TO "service_role";



REVOKE ALL ON FUNCTION "inventory"."guard_projection"() FROM PUBLIC;
GRANT ALL ON FUNCTION "inventory"."guard_projection"() TO "service_role";



REVOKE ALL ON FUNCTION "inventory"."immutable"() FROM PUBLIC;
GRANT ALL ON FUNCTION "inventory"."immutable"() TO "service_role";



REVOKE ALL ON FUNCTION "inventory"."project_entry"() FROM PUBLIC;
GRANT ALL ON FUNCTION "inventory"."project_entry"() TO "service_role";



REVOKE ALL ON FUNCTION "inventory"."validate_adjustment"() FROM PUBLIC;
GRANT ALL ON FUNCTION "inventory"."validate_adjustment"() TO "service_role";



REVOKE ALL ON FUNCTION "inventory"."validate_consumption"() FROM PUBLIC;
GRANT ALL ON FUNCTION "inventory"."validate_consumption"() TO "service_role";



REVOKE ALL ON FUNCTION "inventory"."validate_movement"() FROM PUBLIC;
GRANT ALL ON FUNCTION "inventory"."validate_movement"() TO "service_role";



REVOKE ALL ON FUNCTION "inventory"."validate_physical_event"() FROM PUBLIC;
GRANT ALL ON FUNCTION "inventory"."validate_physical_event"() TO "service_role";



REVOKE ALL ON FUNCTION "money"."check_new_refund_lineage"() FROM PUBLIC;
GRANT ALL ON FUNCTION "money"."check_new_refund_lineage"() TO "service_role";



REVOKE ALL ON FUNCTION "money"."guard_allocation_immutability"() FROM PUBLIC;
GRANT ALL ON FUNCTION "money"."guard_allocation_immutability"() TO "service_role";



REVOKE ALL ON FUNCTION "money"."guard_component_immutability"() FROM PUBLIC;
GRANT ALL ON FUNCTION "money"."guard_component_immutability"() TO "service_role";



REVOKE ALL ON FUNCTION "money"."guard_operation_immutability"() FROM PUBLIC;
GRANT ALL ON FUNCTION "money"."guard_operation_immutability"() TO "service_role";



REVOKE ALL ON FUNCTION "money"."guard_refund_component_lineage"() FROM PUBLIC;
GRANT ALL ON FUNCTION "money"."guard_refund_component_lineage"() TO "service_role";



REVOKE ALL ON FUNCTION "obligations"."guard_payment_immutability"() FROM PUBLIC;
GRANT ALL ON FUNCTION "obligations"."guard_payment_immutability"() TO "service_role";



REVOKE ALL ON FUNCTION "obligations"."guard_unknown_amount"() FROM PUBLIC;
GRANT ALL ON FUNCTION "obligations"."guard_unknown_amount"() TO "service_role";



GRANT ALL ON FUNCTION "public"."cash_dist"("money", "money") TO "postgres";
GRANT ALL ON FUNCTION "public"."cash_dist"("money", "money") TO "anon";
GRANT ALL ON FUNCTION "public"."cash_dist"("money", "money") TO "authenticated";
GRANT ALL ON FUNCTION "public"."cash_dist"("money", "money") TO "service_role";



GRANT ALL ON FUNCTION "public"."citext_cmp"("public"."citext", "public"."citext") TO "postgres";
GRANT ALL ON FUNCTION "public"."citext_cmp"("public"."citext", "public"."citext") TO "anon";
GRANT ALL ON FUNCTION "public"."citext_cmp"("public"."citext", "public"."citext") TO "authenticated";
GRANT ALL ON FUNCTION "public"."citext_cmp"("public"."citext", "public"."citext") TO "service_role";



GRANT ALL ON FUNCTION "public"."citext_eq"("public"."citext", "public"."citext") TO "postgres";
GRANT ALL ON FUNCTION "public"."citext_eq"("public"."citext", "public"."citext") TO "anon";
GRANT ALL ON FUNCTION "public"."citext_eq"("public"."citext", "public"."citext") TO "authenticated";
GRANT ALL ON FUNCTION "public"."citext_eq"("public"."citext", "public"."citext") TO "service_role";



GRANT ALL ON FUNCTION "public"."citext_ge"("public"."citext", "public"."citext") TO "postgres";
GRANT ALL ON FUNCTION "public"."citext_ge"("public"."citext", "public"."citext") TO "anon";
GRANT ALL ON FUNCTION "public"."citext_ge"("public"."citext", "public"."citext") TO "authenticated";
GRANT ALL ON FUNCTION "public"."citext_ge"("public"."citext", "public"."citext") TO "service_role";



GRANT ALL ON FUNCTION "public"."citext_gt"("public"."citext", "public"."citext") TO "postgres";
GRANT ALL ON FUNCTION "public"."citext_gt"("public"."citext", "public"."citext") TO "anon";
GRANT ALL ON FUNCTION "public"."citext_gt"("public"."citext", "public"."citext") TO "authenticated";
GRANT ALL ON FUNCTION "public"."citext_gt"("public"."citext", "public"."citext") TO "service_role";



GRANT ALL ON FUNCTION "public"."citext_hash"("public"."citext") TO "postgres";
GRANT ALL ON FUNCTION "public"."citext_hash"("public"."citext") TO "anon";
GRANT ALL ON FUNCTION "public"."citext_hash"("public"."citext") TO "authenticated";
GRANT ALL ON FUNCTION "public"."citext_hash"("public"."citext") TO "service_role";



GRANT ALL ON FUNCTION "public"."citext_hash_extended"("public"."citext", bigint) TO "postgres";
GRANT ALL ON FUNCTION "public"."citext_hash_extended"("public"."citext", bigint) TO "anon";
GRANT ALL ON FUNCTION "public"."citext_hash_extended"("public"."citext", bigint) TO "authenticated";
GRANT ALL ON FUNCTION "public"."citext_hash_extended"("public"."citext", bigint) TO "service_role";



GRANT ALL ON FUNCTION "public"."citext_larger"("public"."citext", "public"."citext") TO "postgres";
GRANT ALL ON FUNCTION "public"."citext_larger"("public"."citext", "public"."citext") TO "anon";
GRANT ALL ON FUNCTION "public"."citext_larger"("public"."citext", "public"."citext") TO "authenticated";
GRANT ALL ON FUNCTION "public"."citext_larger"("public"."citext", "public"."citext") TO "service_role";



GRANT ALL ON FUNCTION "public"."citext_le"("public"."citext", "public"."citext") TO "postgres";
GRANT ALL ON FUNCTION "public"."citext_le"("public"."citext", "public"."citext") TO "anon";
GRANT ALL ON FUNCTION "public"."citext_le"("public"."citext", "public"."citext") TO "authenticated";
GRANT ALL ON FUNCTION "public"."citext_le"("public"."citext", "public"."citext") TO "service_role";



GRANT ALL ON FUNCTION "public"."citext_lt"("public"."citext", "public"."citext") TO "postgres";
GRANT ALL ON FUNCTION "public"."citext_lt"("public"."citext", "public"."citext") TO "anon";
GRANT ALL ON FUNCTION "public"."citext_lt"("public"."citext", "public"."citext") TO "authenticated";
GRANT ALL ON FUNCTION "public"."citext_lt"("public"."citext", "public"."citext") TO "service_role";



GRANT ALL ON FUNCTION "public"."citext_ne"("public"."citext", "public"."citext") TO "postgres";
GRANT ALL ON FUNCTION "public"."citext_ne"("public"."citext", "public"."citext") TO "anon";
GRANT ALL ON FUNCTION "public"."citext_ne"("public"."citext", "public"."citext") TO "authenticated";
GRANT ALL ON FUNCTION "public"."citext_ne"("public"."citext", "public"."citext") TO "service_role";



GRANT ALL ON FUNCTION "public"."citext_pattern_cmp"("public"."citext", "public"."citext") TO "postgres";
GRANT ALL ON FUNCTION "public"."citext_pattern_cmp"("public"."citext", "public"."citext") TO "anon";
GRANT ALL ON FUNCTION "public"."citext_pattern_cmp"("public"."citext", "public"."citext") TO "authenticated";
GRANT ALL ON FUNCTION "public"."citext_pattern_cmp"("public"."citext", "public"."citext") TO "service_role";



GRANT ALL ON FUNCTION "public"."citext_pattern_ge"("public"."citext", "public"."citext") TO "postgres";
GRANT ALL ON FUNCTION "public"."citext_pattern_ge"("public"."citext", "public"."citext") TO "anon";
GRANT ALL ON FUNCTION "public"."citext_pattern_ge"("public"."citext", "public"."citext") TO "authenticated";
GRANT ALL ON FUNCTION "public"."citext_pattern_ge"("public"."citext", "public"."citext") TO "service_role";



GRANT ALL ON FUNCTION "public"."citext_pattern_gt"("public"."citext", "public"."citext") TO "postgres";
GRANT ALL ON FUNCTION "public"."citext_pattern_gt"("public"."citext", "public"."citext") TO "anon";
GRANT ALL ON FUNCTION "public"."citext_pattern_gt"("public"."citext", "public"."citext") TO "authenticated";
GRANT ALL ON FUNCTION "public"."citext_pattern_gt"("public"."citext", "public"."citext") TO "service_role";



GRANT ALL ON FUNCTION "public"."citext_pattern_le"("public"."citext", "public"."citext") TO "postgres";
GRANT ALL ON FUNCTION "public"."citext_pattern_le"("public"."citext", "public"."citext") TO "anon";
GRANT ALL ON FUNCTION "public"."citext_pattern_le"("public"."citext", "public"."citext") TO "authenticated";
GRANT ALL ON FUNCTION "public"."citext_pattern_le"("public"."citext", "public"."citext") TO "service_role";



GRANT ALL ON FUNCTION "public"."citext_pattern_lt"("public"."citext", "public"."citext") TO "postgres";
GRANT ALL ON FUNCTION "public"."citext_pattern_lt"("public"."citext", "public"."citext") TO "anon";
GRANT ALL ON FUNCTION "public"."citext_pattern_lt"("public"."citext", "public"."citext") TO "authenticated";
GRANT ALL ON FUNCTION "public"."citext_pattern_lt"("public"."citext", "public"."citext") TO "service_role";



GRANT ALL ON FUNCTION "public"."citext_smaller"("public"."citext", "public"."citext") TO "postgres";
GRANT ALL ON FUNCTION "public"."citext_smaller"("public"."citext", "public"."citext") TO "anon";
GRANT ALL ON FUNCTION "public"."citext_smaller"("public"."citext", "public"."citext") TO "authenticated";
GRANT ALL ON FUNCTION "public"."citext_smaller"("public"."citext", "public"."citext") TO "service_role";



GRANT ALL ON FUNCTION "public"."date_dist"("date", "date") TO "postgres";
GRANT ALL ON FUNCTION "public"."date_dist"("date", "date") TO "anon";
GRANT ALL ON FUNCTION "public"."date_dist"("date", "date") TO "authenticated";
GRANT ALL ON FUNCTION "public"."date_dist"("date", "date") TO "service_role";



GRANT ALL ON FUNCTION "public"."float4_dist"(real, real) TO "postgres";
GRANT ALL ON FUNCTION "public"."float4_dist"(real, real) TO "anon";
GRANT ALL ON FUNCTION "public"."float4_dist"(real, real) TO "authenticated";
GRANT ALL ON FUNCTION "public"."float4_dist"(real, real) TO "service_role";



GRANT ALL ON FUNCTION "public"."float8_dist"(double precision, double precision) TO "postgres";
GRANT ALL ON FUNCTION "public"."float8_dist"(double precision, double precision) TO "anon";
GRANT ALL ON FUNCTION "public"."float8_dist"(double precision, double precision) TO "authenticated";
GRANT ALL ON FUNCTION "public"."float8_dist"(double precision, double precision) TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_bit_compress"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_bit_compress"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_bit_compress"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_bit_compress"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_bit_consistent"("internal", bit, smallint, "oid", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_bit_consistent"("internal", bit, smallint, "oid", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_bit_consistent"("internal", bit, smallint, "oid", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_bit_consistent"("internal", bit, smallint, "oid", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_bit_penalty"("internal", "internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_bit_penalty"("internal", "internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_bit_penalty"("internal", "internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_bit_penalty"("internal", "internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_bit_picksplit"("internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_bit_picksplit"("internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_bit_picksplit"("internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_bit_picksplit"("internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_bit_same"("public"."gbtreekey_var", "public"."gbtreekey_var", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_bit_same"("public"."gbtreekey_var", "public"."gbtreekey_var", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_bit_same"("public"."gbtreekey_var", "public"."gbtreekey_var", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_bit_same"("public"."gbtreekey_var", "public"."gbtreekey_var", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_bit_union"("internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_bit_union"("internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_bit_union"("internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_bit_union"("internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_bool_compress"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_bool_compress"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_bool_compress"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_bool_compress"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_bool_consistent"("internal", boolean, smallint, "oid", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_bool_consistent"("internal", boolean, smallint, "oid", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_bool_consistent"("internal", boolean, smallint, "oid", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_bool_consistent"("internal", boolean, smallint, "oid", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_bool_fetch"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_bool_fetch"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_bool_fetch"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_bool_fetch"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_bool_penalty"("internal", "internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_bool_penalty"("internal", "internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_bool_penalty"("internal", "internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_bool_penalty"("internal", "internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_bool_picksplit"("internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_bool_picksplit"("internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_bool_picksplit"("internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_bool_picksplit"("internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_bool_same"("public"."gbtreekey2", "public"."gbtreekey2", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_bool_same"("public"."gbtreekey2", "public"."gbtreekey2", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_bool_same"("public"."gbtreekey2", "public"."gbtreekey2", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_bool_same"("public"."gbtreekey2", "public"."gbtreekey2", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_bool_union"("internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_bool_union"("internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_bool_union"("internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_bool_union"("internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_bpchar_compress"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_bpchar_compress"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_bpchar_compress"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_bpchar_compress"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_bpchar_consistent"("internal", character, smallint, "oid", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_bpchar_consistent"("internal", character, smallint, "oid", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_bpchar_consistent"("internal", character, smallint, "oid", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_bpchar_consistent"("internal", character, smallint, "oid", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_bytea_compress"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_bytea_compress"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_bytea_compress"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_bytea_compress"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_bytea_consistent"("internal", "bytea", smallint, "oid", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_bytea_consistent"("internal", "bytea", smallint, "oid", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_bytea_consistent"("internal", "bytea", smallint, "oid", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_bytea_consistent"("internal", "bytea", smallint, "oid", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_bytea_penalty"("internal", "internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_bytea_penalty"("internal", "internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_bytea_penalty"("internal", "internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_bytea_penalty"("internal", "internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_bytea_picksplit"("internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_bytea_picksplit"("internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_bytea_picksplit"("internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_bytea_picksplit"("internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_bytea_same"("public"."gbtreekey_var", "public"."gbtreekey_var", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_bytea_same"("public"."gbtreekey_var", "public"."gbtreekey_var", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_bytea_same"("public"."gbtreekey_var", "public"."gbtreekey_var", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_bytea_same"("public"."gbtreekey_var", "public"."gbtreekey_var", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_bytea_union"("internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_bytea_union"("internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_bytea_union"("internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_bytea_union"("internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_cash_compress"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_cash_compress"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_cash_compress"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_cash_compress"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_cash_consistent"("internal", "money", smallint, "oid", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_cash_consistent"("internal", "money", smallint, "oid", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_cash_consistent"("internal", "money", smallint, "oid", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_cash_consistent"("internal", "money", smallint, "oid", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_cash_distance"("internal", "money", smallint, "oid", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_cash_distance"("internal", "money", smallint, "oid", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_cash_distance"("internal", "money", smallint, "oid", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_cash_distance"("internal", "money", smallint, "oid", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_cash_fetch"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_cash_fetch"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_cash_fetch"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_cash_fetch"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_cash_penalty"("internal", "internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_cash_penalty"("internal", "internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_cash_penalty"("internal", "internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_cash_penalty"("internal", "internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_cash_picksplit"("internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_cash_picksplit"("internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_cash_picksplit"("internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_cash_picksplit"("internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_cash_same"("public"."gbtreekey16", "public"."gbtreekey16", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_cash_same"("public"."gbtreekey16", "public"."gbtreekey16", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_cash_same"("public"."gbtreekey16", "public"."gbtreekey16", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_cash_same"("public"."gbtreekey16", "public"."gbtreekey16", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_cash_union"("internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_cash_union"("internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_cash_union"("internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_cash_union"("internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_date_compress"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_date_compress"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_date_compress"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_date_compress"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_date_consistent"("internal", "date", smallint, "oid", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_date_consistent"("internal", "date", smallint, "oid", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_date_consistent"("internal", "date", smallint, "oid", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_date_consistent"("internal", "date", smallint, "oid", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_date_distance"("internal", "date", smallint, "oid", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_date_distance"("internal", "date", smallint, "oid", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_date_distance"("internal", "date", smallint, "oid", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_date_distance"("internal", "date", smallint, "oid", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_date_fetch"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_date_fetch"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_date_fetch"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_date_fetch"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_date_penalty"("internal", "internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_date_penalty"("internal", "internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_date_penalty"("internal", "internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_date_penalty"("internal", "internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_date_picksplit"("internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_date_picksplit"("internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_date_picksplit"("internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_date_picksplit"("internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_date_same"("public"."gbtreekey8", "public"."gbtreekey8", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_date_same"("public"."gbtreekey8", "public"."gbtreekey8", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_date_same"("public"."gbtreekey8", "public"."gbtreekey8", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_date_same"("public"."gbtreekey8", "public"."gbtreekey8", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_date_union"("internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_date_union"("internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_date_union"("internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_date_union"("internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_decompress"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_decompress"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_decompress"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_decompress"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_enum_compress"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_enum_compress"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_enum_compress"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_enum_compress"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_enum_consistent"("internal", "anyenum", smallint, "oid", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_enum_consistent"("internal", "anyenum", smallint, "oid", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_enum_consistent"("internal", "anyenum", smallint, "oid", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_enum_consistent"("internal", "anyenum", smallint, "oid", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_enum_fetch"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_enum_fetch"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_enum_fetch"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_enum_fetch"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_enum_penalty"("internal", "internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_enum_penalty"("internal", "internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_enum_penalty"("internal", "internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_enum_penalty"("internal", "internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_enum_picksplit"("internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_enum_picksplit"("internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_enum_picksplit"("internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_enum_picksplit"("internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_enum_same"("public"."gbtreekey8", "public"."gbtreekey8", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_enum_same"("public"."gbtreekey8", "public"."gbtreekey8", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_enum_same"("public"."gbtreekey8", "public"."gbtreekey8", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_enum_same"("public"."gbtreekey8", "public"."gbtreekey8", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_enum_union"("internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_enum_union"("internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_enum_union"("internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_enum_union"("internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_float4_compress"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_float4_compress"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_float4_compress"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_float4_compress"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_float4_consistent"("internal", real, smallint, "oid", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_float4_consistent"("internal", real, smallint, "oid", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_float4_consistent"("internal", real, smallint, "oid", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_float4_consistent"("internal", real, smallint, "oid", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_float4_distance"("internal", real, smallint, "oid", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_float4_distance"("internal", real, smallint, "oid", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_float4_distance"("internal", real, smallint, "oid", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_float4_distance"("internal", real, smallint, "oid", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_float4_fetch"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_float4_fetch"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_float4_fetch"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_float4_fetch"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_float4_penalty"("internal", "internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_float4_penalty"("internal", "internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_float4_penalty"("internal", "internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_float4_penalty"("internal", "internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_float4_picksplit"("internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_float4_picksplit"("internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_float4_picksplit"("internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_float4_picksplit"("internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_float4_same"("public"."gbtreekey8", "public"."gbtreekey8", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_float4_same"("public"."gbtreekey8", "public"."gbtreekey8", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_float4_same"("public"."gbtreekey8", "public"."gbtreekey8", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_float4_same"("public"."gbtreekey8", "public"."gbtreekey8", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_float4_union"("internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_float4_union"("internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_float4_union"("internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_float4_union"("internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_float8_compress"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_float8_compress"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_float8_compress"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_float8_compress"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_float8_consistent"("internal", double precision, smallint, "oid", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_float8_consistent"("internal", double precision, smallint, "oid", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_float8_consistent"("internal", double precision, smallint, "oid", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_float8_consistent"("internal", double precision, smallint, "oid", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_float8_distance"("internal", double precision, smallint, "oid", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_float8_distance"("internal", double precision, smallint, "oid", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_float8_distance"("internal", double precision, smallint, "oid", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_float8_distance"("internal", double precision, smallint, "oid", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_float8_fetch"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_float8_fetch"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_float8_fetch"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_float8_fetch"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_float8_penalty"("internal", "internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_float8_penalty"("internal", "internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_float8_penalty"("internal", "internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_float8_penalty"("internal", "internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_float8_picksplit"("internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_float8_picksplit"("internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_float8_picksplit"("internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_float8_picksplit"("internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_float8_same"("public"."gbtreekey16", "public"."gbtreekey16", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_float8_same"("public"."gbtreekey16", "public"."gbtreekey16", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_float8_same"("public"."gbtreekey16", "public"."gbtreekey16", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_float8_same"("public"."gbtreekey16", "public"."gbtreekey16", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_float8_union"("internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_float8_union"("internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_float8_union"("internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_float8_union"("internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_inet_compress"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_inet_compress"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_inet_compress"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_inet_compress"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_inet_consistent"("internal", "inet", smallint, "oid", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_inet_consistent"("internal", "inet", smallint, "oid", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_inet_consistent"("internal", "inet", smallint, "oid", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_inet_consistent"("internal", "inet", smallint, "oid", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_inet_penalty"("internal", "internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_inet_penalty"("internal", "internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_inet_penalty"("internal", "internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_inet_penalty"("internal", "internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_inet_picksplit"("internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_inet_picksplit"("internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_inet_picksplit"("internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_inet_picksplit"("internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_inet_same"("public"."gbtreekey16", "public"."gbtreekey16", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_inet_same"("public"."gbtreekey16", "public"."gbtreekey16", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_inet_same"("public"."gbtreekey16", "public"."gbtreekey16", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_inet_same"("public"."gbtreekey16", "public"."gbtreekey16", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_inet_union"("internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_inet_union"("internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_inet_union"("internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_inet_union"("internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_int2_compress"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_int2_compress"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_int2_compress"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_int2_compress"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_int2_consistent"("internal", smallint, smallint, "oid", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_int2_consistent"("internal", smallint, smallint, "oid", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_int2_consistent"("internal", smallint, smallint, "oid", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_int2_consistent"("internal", smallint, smallint, "oid", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_int2_distance"("internal", smallint, smallint, "oid", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_int2_distance"("internal", smallint, smallint, "oid", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_int2_distance"("internal", smallint, smallint, "oid", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_int2_distance"("internal", smallint, smallint, "oid", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_int2_fetch"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_int2_fetch"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_int2_fetch"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_int2_fetch"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_int2_penalty"("internal", "internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_int2_penalty"("internal", "internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_int2_penalty"("internal", "internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_int2_penalty"("internal", "internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_int2_picksplit"("internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_int2_picksplit"("internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_int2_picksplit"("internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_int2_picksplit"("internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_int2_same"("public"."gbtreekey4", "public"."gbtreekey4", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_int2_same"("public"."gbtreekey4", "public"."gbtreekey4", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_int2_same"("public"."gbtreekey4", "public"."gbtreekey4", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_int2_same"("public"."gbtreekey4", "public"."gbtreekey4", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_int2_union"("internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_int2_union"("internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_int2_union"("internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_int2_union"("internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_int4_compress"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_int4_compress"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_int4_compress"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_int4_compress"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_int4_consistent"("internal", integer, smallint, "oid", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_int4_consistent"("internal", integer, smallint, "oid", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_int4_consistent"("internal", integer, smallint, "oid", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_int4_consistent"("internal", integer, smallint, "oid", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_int4_distance"("internal", integer, smallint, "oid", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_int4_distance"("internal", integer, smallint, "oid", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_int4_distance"("internal", integer, smallint, "oid", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_int4_distance"("internal", integer, smallint, "oid", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_int4_fetch"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_int4_fetch"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_int4_fetch"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_int4_fetch"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_int4_penalty"("internal", "internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_int4_penalty"("internal", "internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_int4_penalty"("internal", "internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_int4_penalty"("internal", "internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_int4_picksplit"("internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_int4_picksplit"("internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_int4_picksplit"("internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_int4_picksplit"("internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_int4_same"("public"."gbtreekey8", "public"."gbtreekey8", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_int4_same"("public"."gbtreekey8", "public"."gbtreekey8", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_int4_same"("public"."gbtreekey8", "public"."gbtreekey8", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_int4_same"("public"."gbtreekey8", "public"."gbtreekey8", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_int4_union"("internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_int4_union"("internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_int4_union"("internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_int4_union"("internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_int8_compress"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_int8_compress"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_int8_compress"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_int8_compress"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_int8_consistent"("internal", bigint, smallint, "oid", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_int8_consistent"("internal", bigint, smallint, "oid", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_int8_consistent"("internal", bigint, smallint, "oid", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_int8_consistent"("internal", bigint, smallint, "oid", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_int8_distance"("internal", bigint, smallint, "oid", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_int8_distance"("internal", bigint, smallint, "oid", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_int8_distance"("internal", bigint, smallint, "oid", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_int8_distance"("internal", bigint, smallint, "oid", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_int8_fetch"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_int8_fetch"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_int8_fetch"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_int8_fetch"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_int8_penalty"("internal", "internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_int8_penalty"("internal", "internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_int8_penalty"("internal", "internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_int8_penalty"("internal", "internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_int8_picksplit"("internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_int8_picksplit"("internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_int8_picksplit"("internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_int8_picksplit"("internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_int8_same"("public"."gbtreekey16", "public"."gbtreekey16", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_int8_same"("public"."gbtreekey16", "public"."gbtreekey16", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_int8_same"("public"."gbtreekey16", "public"."gbtreekey16", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_int8_same"("public"."gbtreekey16", "public"."gbtreekey16", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_int8_union"("internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_int8_union"("internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_int8_union"("internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_int8_union"("internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_intv_compress"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_intv_compress"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_intv_compress"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_intv_compress"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_intv_consistent"("internal", interval, smallint, "oid", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_intv_consistent"("internal", interval, smallint, "oid", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_intv_consistent"("internal", interval, smallint, "oid", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_intv_consistent"("internal", interval, smallint, "oid", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_intv_decompress"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_intv_decompress"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_intv_decompress"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_intv_decompress"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_intv_distance"("internal", interval, smallint, "oid", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_intv_distance"("internal", interval, smallint, "oid", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_intv_distance"("internal", interval, smallint, "oid", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_intv_distance"("internal", interval, smallint, "oid", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_intv_fetch"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_intv_fetch"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_intv_fetch"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_intv_fetch"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_intv_penalty"("internal", "internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_intv_penalty"("internal", "internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_intv_penalty"("internal", "internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_intv_penalty"("internal", "internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_intv_picksplit"("internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_intv_picksplit"("internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_intv_picksplit"("internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_intv_picksplit"("internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_intv_same"("public"."gbtreekey32", "public"."gbtreekey32", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_intv_same"("public"."gbtreekey32", "public"."gbtreekey32", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_intv_same"("public"."gbtreekey32", "public"."gbtreekey32", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_intv_same"("public"."gbtreekey32", "public"."gbtreekey32", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_intv_union"("internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_intv_union"("internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_intv_union"("internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_intv_union"("internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_macad8_compress"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_macad8_compress"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_macad8_compress"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_macad8_compress"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_macad8_consistent"("internal", "macaddr8", smallint, "oid", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_macad8_consistent"("internal", "macaddr8", smallint, "oid", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_macad8_consistent"("internal", "macaddr8", smallint, "oid", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_macad8_consistent"("internal", "macaddr8", smallint, "oid", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_macad8_fetch"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_macad8_fetch"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_macad8_fetch"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_macad8_fetch"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_macad8_penalty"("internal", "internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_macad8_penalty"("internal", "internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_macad8_penalty"("internal", "internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_macad8_penalty"("internal", "internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_macad8_picksplit"("internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_macad8_picksplit"("internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_macad8_picksplit"("internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_macad8_picksplit"("internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_macad8_same"("public"."gbtreekey16", "public"."gbtreekey16", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_macad8_same"("public"."gbtreekey16", "public"."gbtreekey16", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_macad8_same"("public"."gbtreekey16", "public"."gbtreekey16", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_macad8_same"("public"."gbtreekey16", "public"."gbtreekey16", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_macad8_union"("internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_macad8_union"("internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_macad8_union"("internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_macad8_union"("internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_macad_compress"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_macad_compress"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_macad_compress"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_macad_compress"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_macad_consistent"("internal", "macaddr", smallint, "oid", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_macad_consistent"("internal", "macaddr", smallint, "oid", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_macad_consistent"("internal", "macaddr", smallint, "oid", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_macad_consistent"("internal", "macaddr", smallint, "oid", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_macad_fetch"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_macad_fetch"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_macad_fetch"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_macad_fetch"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_macad_penalty"("internal", "internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_macad_penalty"("internal", "internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_macad_penalty"("internal", "internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_macad_penalty"("internal", "internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_macad_picksplit"("internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_macad_picksplit"("internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_macad_picksplit"("internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_macad_picksplit"("internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_macad_same"("public"."gbtreekey16", "public"."gbtreekey16", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_macad_same"("public"."gbtreekey16", "public"."gbtreekey16", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_macad_same"("public"."gbtreekey16", "public"."gbtreekey16", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_macad_same"("public"."gbtreekey16", "public"."gbtreekey16", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_macad_union"("internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_macad_union"("internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_macad_union"("internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_macad_union"("internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_numeric_compress"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_numeric_compress"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_numeric_compress"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_numeric_compress"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_numeric_consistent"("internal", numeric, smallint, "oid", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_numeric_consistent"("internal", numeric, smallint, "oid", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_numeric_consistent"("internal", numeric, smallint, "oid", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_numeric_consistent"("internal", numeric, smallint, "oid", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_numeric_penalty"("internal", "internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_numeric_penalty"("internal", "internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_numeric_penalty"("internal", "internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_numeric_penalty"("internal", "internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_numeric_picksplit"("internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_numeric_picksplit"("internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_numeric_picksplit"("internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_numeric_picksplit"("internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_numeric_same"("public"."gbtreekey_var", "public"."gbtreekey_var", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_numeric_same"("public"."gbtreekey_var", "public"."gbtreekey_var", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_numeric_same"("public"."gbtreekey_var", "public"."gbtreekey_var", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_numeric_same"("public"."gbtreekey_var", "public"."gbtreekey_var", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_numeric_union"("internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_numeric_union"("internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_numeric_union"("internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_numeric_union"("internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_oid_compress"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_oid_compress"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_oid_compress"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_oid_compress"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_oid_consistent"("internal", "oid", smallint, "oid", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_oid_consistent"("internal", "oid", smallint, "oid", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_oid_consistent"("internal", "oid", smallint, "oid", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_oid_consistent"("internal", "oid", smallint, "oid", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_oid_distance"("internal", "oid", smallint, "oid", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_oid_distance"("internal", "oid", smallint, "oid", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_oid_distance"("internal", "oid", smallint, "oid", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_oid_distance"("internal", "oid", smallint, "oid", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_oid_fetch"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_oid_fetch"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_oid_fetch"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_oid_fetch"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_oid_penalty"("internal", "internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_oid_penalty"("internal", "internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_oid_penalty"("internal", "internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_oid_penalty"("internal", "internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_oid_picksplit"("internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_oid_picksplit"("internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_oid_picksplit"("internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_oid_picksplit"("internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_oid_same"("public"."gbtreekey8", "public"."gbtreekey8", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_oid_same"("public"."gbtreekey8", "public"."gbtreekey8", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_oid_same"("public"."gbtreekey8", "public"."gbtreekey8", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_oid_same"("public"."gbtreekey8", "public"."gbtreekey8", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_oid_union"("internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_oid_union"("internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_oid_union"("internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_oid_union"("internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_text_compress"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_text_compress"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_text_compress"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_text_compress"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_text_consistent"("internal", "text", smallint, "oid", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_text_consistent"("internal", "text", smallint, "oid", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_text_consistent"("internal", "text", smallint, "oid", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_text_consistent"("internal", "text", smallint, "oid", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_text_penalty"("internal", "internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_text_penalty"("internal", "internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_text_penalty"("internal", "internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_text_penalty"("internal", "internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_text_picksplit"("internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_text_picksplit"("internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_text_picksplit"("internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_text_picksplit"("internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_text_same"("public"."gbtreekey_var", "public"."gbtreekey_var", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_text_same"("public"."gbtreekey_var", "public"."gbtreekey_var", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_text_same"("public"."gbtreekey_var", "public"."gbtreekey_var", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_text_same"("public"."gbtreekey_var", "public"."gbtreekey_var", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_text_union"("internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_text_union"("internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_text_union"("internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_text_union"("internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_time_compress"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_time_compress"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_time_compress"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_time_compress"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_time_consistent"("internal", time without time zone, smallint, "oid", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_time_consistent"("internal", time without time zone, smallint, "oid", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_time_consistent"("internal", time without time zone, smallint, "oid", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_time_consistent"("internal", time without time zone, smallint, "oid", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_time_distance"("internal", time without time zone, smallint, "oid", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_time_distance"("internal", time without time zone, smallint, "oid", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_time_distance"("internal", time without time zone, smallint, "oid", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_time_distance"("internal", time without time zone, smallint, "oid", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_time_fetch"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_time_fetch"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_time_fetch"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_time_fetch"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_time_penalty"("internal", "internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_time_penalty"("internal", "internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_time_penalty"("internal", "internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_time_penalty"("internal", "internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_time_picksplit"("internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_time_picksplit"("internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_time_picksplit"("internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_time_picksplit"("internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_time_same"("public"."gbtreekey16", "public"."gbtreekey16", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_time_same"("public"."gbtreekey16", "public"."gbtreekey16", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_time_same"("public"."gbtreekey16", "public"."gbtreekey16", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_time_same"("public"."gbtreekey16", "public"."gbtreekey16", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_time_union"("internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_time_union"("internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_time_union"("internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_time_union"("internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_timetz_compress"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_timetz_compress"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_timetz_compress"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_timetz_compress"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_timetz_consistent"("internal", time with time zone, smallint, "oid", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_timetz_consistent"("internal", time with time zone, smallint, "oid", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_timetz_consistent"("internal", time with time zone, smallint, "oid", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_timetz_consistent"("internal", time with time zone, smallint, "oid", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_ts_compress"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_ts_compress"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_ts_compress"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_ts_compress"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_ts_consistent"("internal", timestamp without time zone, smallint, "oid", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_ts_consistent"("internal", timestamp without time zone, smallint, "oid", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_ts_consistent"("internal", timestamp without time zone, smallint, "oid", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_ts_consistent"("internal", timestamp without time zone, smallint, "oid", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_ts_distance"("internal", timestamp without time zone, smallint, "oid", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_ts_distance"("internal", timestamp without time zone, smallint, "oid", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_ts_distance"("internal", timestamp without time zone, smallint, "oid", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_ts_distance"("internal", timestamp without time zone, smallint, "oid", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_ts_fetch"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_ts_fetch"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_ts_fetch"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_ts_fetch"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_ts_penalty"("internal", "internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_ts_penalty"("internal", "internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_ts_penalty"("internal", "internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_ts_penalty"("internal", "internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_ts_picksplit"("internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_ts_picksplit"("internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_ts_picksplit"("internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_ts_picksplit"("internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_ts_same"("public"."gbtreekey16", "public"."gbtreekey16", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_ts_same"("public"."gbtreekey16", "public"."gbtreekey16", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_ts_same"("public"."gbtreekey16", "public"."gbtreekey16", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_ts_same"("public"."gbtreekey16", "public"."gbtreekey16", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_ts_union"("internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_ts_union"("internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_ts_union"("internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_ts_union"("internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_tstz_compress"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_tstz_compress"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_tstz_compress"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_tstz_compress"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_tstz_consistent"("internal", timestamp with time zone, smallint, "oid", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_tstz_consistent"("internal", timestamp with time zone, smallint, "oid", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_tstz_consistent"("internal", timestamp with time zone, smallint, "oid", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_tstz_consistent"("internal", timestamp with time zone, smallint, "oid", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_tstz_distance"("internal", timestamp with time zone, smallint, "oid", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_tstz_distance"("internal", timestamp with time zone, smallint, "oid", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_tstz_distance"("internal", timestamp with time zone, smallint, "oid", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_tstz_distance"("internal", timestamp with time zone, smallint, "oid", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_uuid_compress"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_uuid_compress"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_uuid_compress"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_uuid_compress"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_uuid_consistent"("internal", "uuid", smallint, "oid", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_uuid_consistent"("internal", "uuid", smallint, "oid", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_uuid_consistent"("internal", "uuid", smallint, "oid", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_uuid_consistent"("internal", "uuid", smallint, "oid", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_uuid_fetch"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_uuid_fetch"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_uuid_fetch"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_uuid_fetch"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_uuid_penalty"("internal", "internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_uuid_penalty"("internal", "internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_uuid_penalty"("internal", "internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_uuid_penalty"("internal", "internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_uuid_picksplit"("internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_uuid_picksplit"("internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_uuid_picksplit"("internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_uuid_picksplit"("internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_uuid_same"("public"."gbtreekey32", "public"."gbtreekey32", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_uuid_same"("public"."gbtreekey32", "public"."gbtreekey32", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_uuid_same"("public"."gbtreekey32", "public"."gbtreekey32", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_uuid_same"("public"."gbtreekey32", "public"."gbtreekey32", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_uuid_union"("internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_uuid_union"("internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_uuid_union"("internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_uuid_union"("internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_var_decompress"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_var_decompress"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_var_decompress"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_var_decompress"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gbt_var_fetch"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gbt_var_fetch"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gbt_var_fetch"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gbt_var_fetch"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."int2_dist"(smallint, smallint) TO "postgres";
GRANT ALL ON FUNCTION "public"."int2_dist"(smallint, smallint) TO "anon";
GRANT ALL ON FUNCTION "public"."int2_dist"(smallint, smallint) TO "authenticated";
GRANT ALL ON FUNCTION "public"."int2_dist"(smallint, smallint) TO "service_role";



GRANT ALL ON FUNCTION "public"."int4_dist"(integer, integer) TO "postgres";
GRANT ALL ON FUNCTION "public"."int4_dist"(integer, integer) TO "anon";
GRANT ALL ON FUNCTION "public"."int4_dist"(integer, integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."int4_dist"(integer, integer) TO "service_role";



GRANT ALL ON FUNCTION "public"."int8_dist"(bigint, bigint) TO "postgres";
GRANT ALL ON FUNCTION "public"."int8_dist"(bigint, bigint) TO "anon";
GRANT ALL ON FUNCTION "public"."int8_dist"(bigint, bigint) TO "authenticated";
GRANT ALL ON FUNCTION "public"."int8_dist"(bigint, bigint) TO "service_role";



GRANT ALL ON FUNCTION "public"."interval_dist"(interval, interval) TO "postgres";
GRANT ALL ON FUNCTION "public"."interval_dist"(interval, interval) TO "anon";
GRANT ALL ON FUNCTION "public"."interval_dist"(interval, interval) TO "authenticated";
GRANT ALL ON FUNCTION "public"."interval_dist"(interval, interval) TO "service_role";



GRANT ALL ON FUNCTION "public"."oid_dist"("oid", "oid") TO "postgres";
GRANT ALL ON FUNCTION "public"."oid_dist"("oid", "oid") TO "anon";
GRANT ALL ON FUNCTION "public"."oid_dist"("oid", "oid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."oid_dist"("oid", "oid") TO "service_role";



GRANT ALL ON FUNCTION "public"."regexp_match"("public"."citext", "public"."citext") TO "postgres";
GRANT ALL ON FUNCTION "public"."regexp_match"("public"."citext", "public"."citext") TO "anon";
GRANT ALL ON FUNCTION "public"."regexp_match"("public"."citext", "public"."citext") TO "authenticated";
GRANT ALL ON FUNCTION "public"."regexp_match"("public"."citext", "public"."citext") TO "service_role";



GRANT ALL ON FUNCTION "public"."regexp_match"("public"."citext", "public"."citext", "text") TO "postgres";
GRANT ALL ON FUNCTION "public"."regexp_match"("public"."citext", "public"."citext", "text") TO "anon";
GRANT ALL ON FUNCTION "public"."regexp_match"("public"."citext", "public"."citext", "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."regexp_match"("public"."citext", "public"."citext", "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."regexp_matches"("public"."citext", "public"."citext") TO "postgres";
GRANT ALL ON FUNCTION "public"."regexp_matches"("public"."citext", "public"."citext") TO "anon";
GRANT ALL ON FUNCTION "public"."regexp_matches"("public"."citext", "public"."citext") TO "authenticated";
GRANT ALL ON FUNCTION "public"."regexp_matches"("public"."citext", "public"."citext") TO "service_role";



GRANT ALL ON FUNCTION "public"."regexp_matches"("public"."citext", "public"."citext", "text") TO "postgres";
GRANT ALL ON FUNCTION "public"."regexp_matches"("public"."citext", "public"."citext", "text") TO "anon";
GRANT ALL ON FUNCTION "public"."regexp_matches"("public"."citext", "public"."citext", "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."regexp_matches"("public"."citext", "public"."citext", "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."regexp_replace"("public"."citext", "public"."citext", "text") TO "postgres";
GRANT ALL ON FUNCTION "public"."regexp_replace"("public"."citext", "public"."citext", "text") TO "anon";
GRANT ALL ON FUNCTION "public"."regexp_replace"("public"."citext", "public"."citext", "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."regexp_replace"("public"."citext", "public"."citext", "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."regexp_replace"("public"."citext", "public"."citext", "text", "text") TO "postgres";
GRANT ALL ON FUNCTION "public"."regexp_replace"("public"."citext", "public"."citext", "text", "text") TO "anon";
GRANT ALL ON FUNCTION "public"."regexp_replace"("public"."citext", "public"."citext", "text", "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."regexp_replace"("public"."citext", "public"."citext", "text", "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."regexp_split_to_array"("public"."citext", "public"."citext") TO "postgres";
GRANT ALL ON FUNCTION "public"."regexp_split_to_array"("public"."citext", "public"."citext") TO "anon";
GRANT ALL ON FUNCTION "public"."regexp_split_to_array"("public"."citext", "public"."citext") TO "authenticated";
GRANT ALL ON FUNCTION "public"."regexp_split_to_array"("public"."citext", "public"."citext") TO "service_role";



GRANT ALL ON FUNCTION "public"."regexp_split_to_array"("public"."citext", "public"."citext", "text") TO "postgres";
GRANT ALL ON FUNCTION "public"."regexp_split_to_array"("public"."citext", "public"."citext", "text") TO "anon";
GRANT ALL ON FUNCTION "public"."regexp_split_to_array"("public"."citext", "public"."citext", "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."regexp_split_to_array"("public"."citext", "public"."citext", "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."regexp_split_to_table"("public"."citext", "public"."citext") TO "postgres";
GRANT ALL ON FUNCTION "public"."regexp_split_to_table"("public"."citext", "public"."citext") TO "anon";
GRANT ALL ON FUNCTION "public"."regexp_split_to_table"("public"."citext", "public"."citext") TO "authenticated";
GRANT ALL ON FUNCTION "public"."regexp_split_to_table"("public"."citext", "public"."citext") TO "service_role";



GRANT ALL ON FUNCTION "public"."regexp_split_to_table"("public"."citext", "public"."citext", "text") TO "postgres";
GRANT ALL ON FUNCTION "public"."regexp_split_to_table"("public"."citext", "public"."citext", "text") TO "anon";
GRANT ALL ON FUNCTION "public"."regexp_split_to_table"("public"."citext", "public"."citext", "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."regexp_split_to_table"("public"."citext", "public"."citext", "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."replace"("public"."citext", "public"."citext", "public"."citext") TO "postgres";
GRANT ALL ON FUNCTION "public"."replace"("public"."citext", "public"."citext", "public"."citext") TO "anon";
GRANT ALL ON FUNCTION "public"."replace"("public"."citext", "public"."citext", "public"."citext") TO "authenticated";
GRANT ALL ON FUNCTION "public"."replace"("public"."citext", "public"."citext", "public"."citext") TO "service_role";



GRANT ALL ON FUNCTION "public"."rls_auto_enable"() TO "anon";
GRANT ALL ON FUNCTION "public"."rls_auto_enable"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."rls_auto_enable"() TO "service_role";



GRANT ALL ON FUNCTION "public"."split_part"("public"."citext", "public"."citext", integer) TO "postgres";
GRANT ALL ON FUNCTION "public"."split_part"("public"."citext", "public"."citext", integer) TO "anon";
GRANT ALL ON FUNCTION "public"."split_part"("public"."citext", "public"."citext", integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."split_part"("public"."citext", "public"."citext", integer) TO "service_role";



GRANT ALL ON FUNCTION "public"."strpos"("public"."citext", "public"."citext") TO "postgres";
GRANT ALL ON FUNCTION "public"."strpos"("public"."citext", "public"."citext") TO "anon";
GRANT ALL ON FUNCTION "public"."strpos"("public"."citext", "public"."citext") TO "authenticated";
GRANT ALL ON FUNCTION "public"."strpos"("public"."citext", "public"."citext") TO "service_role";



GRANT ALL ON FUNCTION "public"."texticlike"("public"."citext", "text") TO "postgres";
GRANT ALL ON FUNCTION "public"."texticlike"("public"."citext", "text") TO "anon";
GRANT ALL ON FUNCTION "public"."texticlike"("public"."citext", "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."texticlike"("public"."citext", "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."texticlike"("public"."citext", "public"."citext") TO "postgres";
GRANT ALL ON FUNCTION "public"."texticlike"("public"."citext", "public"."citext") TO "anon";
GRANT ALL ON FUNCTION "public"."texticlike"("public"."citext", "public"."citext") TO "authenticated";
GRANT ALL ON FUNCTION "public"."texticlike"("public"."citext", "public"."citext") TO "service_role";



GRANT ALL ON FUNCTION "public"."texticnlike"("public"."citext", "text") TO "postgres";
GRANT ALL ON FUNCTION "public"."texticnlike"("public"."citext", "text") TO "anon";
GRANT ALL ON FUNCTION "public"."texticnlike"("public"."citext", "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."texticnlike"("public"."citext", "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."texticnlike"("public"."citext", "public"."citext") TO "postgres";
GRANT ALL ON FUNCTION "public"."texticnlike"("public"."citext", "public"."citext") TO "anon";
GRANT ALL ON FUNCTION "public"."texticnlike"("public"."citext", "public"."citext") TO "authenticated";
GRANT ALL ON FUNCTION "public"."texticnlike"("public"."citext", "public"."citext") TO "service_role";



GRANT ALL ON FUNCTION "public"."texticregexeq"("public"."citext", "text") TO "postgres";
GRANT ALL ON FUNCTION "public"."texticregexeq"("public"."citext", "text") TO "anon";
GRANT ALL ON FUNCTION "public"."texticregexeq"("public"."citext", "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."texticregexeq"("public"."citext", "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."texticregexeq"("public"."citext", "public"."citext") TO "postgres";
GRANT ALL ON FUNCTION "public"."texticregexeq"("public"."citext", "public"."citext") TO "anon";
GRANT ALL ON FUNCTION "public"."texticregexeq"("public"."citext", "public"."citext") TO "authenticated";
GRANT ALL ON FUNCTION "public"."texticregexeq"("public"."citext", "public"."citext") TO "service_role";



GRANT ALL ON FUNCTION "public"."texticregexne"("public"."citext", "text") TO "postgres";
GRANT ALL ON FUNCTION "public"."texticregexne"("public"."citext", "text") TO "anon";
GRANT ALL ON FUNCTION "public"."texticregexne"("public"."citext", "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."texticregexne"("public"."citext", "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."texticregexne"("public"."citext", "public"."citext") TO "postgres";
GRANT ALL ON FUNCTION "public"."texticregexne"("public"."citext", "public"."citext") TO "anon";
GRANT ALL ON FUNCTION "public"."texticregexne"("public"."citext", "public"."citext") TO "authenticated";
GRANT ALL ON FUNCTION "public"."texticregexne"("public"."citext", "public"."citext") TO "service_role";



GRANT ALL ON FUNCTION "public"."time_dist"(time without time zone, time without time zone) TO "postgres";
GRANT ALL ON FUNCTION "public"."time_dist"(time without time zone, time without time zone) TO "anon";
GRANT ALL ON FUNCTION "public"."time_dist"(time without time zone, time without time zone) TO "authenticated";
GRANT ALL ON FUNCTION "public"."time_dist"(time without time zone, time without time zone) TO "service_role";



GRANT ALL ON FUNCTION "public"."translate"("public"."citext", "public"."citext", "text") TO "postgres";
GRANT ALL ON FUNCTION "public"."translate"("public"."citext", "public"."citext", "text") TO "anon";
GRANT ALL ON FUNCTION "public"."translate"("public"."citext", "public"."citext", "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."translate"("public"."citext", "public"."citext", "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."ts_dist"(timestamp without time zone, timestamp without time zone) TO "postgres";
GRANT ALL ON FUNCTION "public"."ts_dist"(timestamp without time zone, timestamp without time zone) TO "anon";
GRANT ALL ON FUNCTION "public"."ts_dist"(timestamp without time zone, timestamp without time zone) TO "authenticated";
GRANT ALL ON FUNCTION "public"."ts_dist"(timestamp without time zone, timestamp without time zone) TO "service_role";



GRANT ALL ON FUNCTION "public"."tstz_dist"(timestamp with time zone, timestamp with time zone) TO "postgres";
GRANT ALL ON FUNCTION "public"."tstz_dist"(timestamp with time zone, timestamp with time zone) TO "anon";
GRANT ALL ON FUNCTION "public"."tstz_dist"(timestamp with time zone, timestamp with time zone) TO "authenticated";
GRANT ALL ON FUNCTION "public"."tstz_dist"(timestamp with time zone, timestamp with time zone) TO "service_role";



REVOKE ALL ON FUNCTION "sales"."guard_confirmed_sale"() FROM PUBLIC;
GRANT ALL ON FUNCTION "sales"."guard_confirmed_sale"() TO "service_role";



REVOKE ALL ON FUNCTION "sales"."guard_line_immutability"() FROM PUBLIC;
GRANT ALL ON FUNCTION "sales"."guard_line_immutability"() TO "service_role";












GRANT ALL ON FUNCTION "public"."max"("public"."citext") TO "postgres";
GRANT ALL ON FUNCTION "public"."max"("public"."citext") TO "anon";
GRANT ALL ON FUNCTION "public"."max"("public"."citext") TO "authenticated";
GRANT ALL ON FUNCTION "public"."max"("public"."citext") TO "service_role";



GRANT ALL ON FUNCTION "public"."min"("public"."citext") TO "postgres";
GRANT ALL ON FUNCTION "public"."min"("public"."citext") TO "anon";
GRANT ALL ON FUNCTION "public"."min"("public"."citext") TO "authenticated";
GRANT ALL ON FUNCTION "public"."min"("public"."citext") TO "service_role";



GRANT ALL ON TABLE "absence"."absence_events" TO "service_role";



GRANT ALL ON TABLE "absence"."absence_requests" TO "service_role";



GRANT ALL ON TABLE "attendance"."attendance_corrections" TO "service_role";



GRANT ALL ON TABLE "attendance"."attendance_events" TO "service_role";



GRANT ALL ON TABLE "attendance"."attendances" TO "service_role";



GRANT ALL ON TABLE "availability"."allocation_service_requirements" TO "service_role";



GRANT ALL ON TABLE "availability"."business_guards" TO "service_role";



GRANT ALL ON TABLE "availability"."commitment_conflicts" TO "service_role";



GRANT ALL ON TABLE "availability"."resource_allocations" TO "service_role";



GRANT ALL ON TABLE "booking"."guest_credentials" TO "service_role";



GRANT ALL ON TABLE "booking"."guest_delivery_envelopes" TO "service_role";



GRANT ALL ON TABLE "booking"."guest_recovery_cases" TO "service_role";



GRANT ALL ON TABLE "booking"."reservation_events" TO "service_role";



GRANT ALL ON TABLE "booking"."reservation_items" TO "service_role";



GRANT ALL ON TABLE "booking"."reservations" TO "service_role";



GRANT ALL ON TABLE "business"."booking_policy_states" TO "service_role";



GRANT ALL ON TABLE "business"."booking_policy_versions" TO "service_role";



GRANT ALL ON TABLE "business"."business_date_exception_intervals" TO "service_role";



GRANT ALL ON TABLE "business"."business_date_exceptions" TO "service_role";



GRANT ALL ON TABLE "business"."business_hours_configs" TO "service_role";



GRANT ALL ON TABLE "business"."business_hours_intervals" TO "service_role";



GRANT ALL ON TABLE "business"."businesses" TO "service_role";



GRANT ALL ON TABLE "catalog"."service_categories" TO "service_role";



GRANT ALL ON TABLE "catalog"."service_terms_versions" TO "service_role";



GRANT ALL ON TABLE "catalog"."services" TO "service_role";



GRANT ALL ON TABLE "clients"."client_account_links" TO "service_role";



GRANT ALL ON TABLE "clients"."client_contacts" TO "service_role";



GRANT ALL ON TABLE "clients"."client_notes" TO "service_role";



GRANT ALL ON TABLE "clients"."client_profiles" TO "service_role";



GRANT SELECT,INSERT,UPDATE ON TABLE "clients"."order_credentials" TO "service_role";



GRANT ALL ON TABLE "courses"."course_events" TO "service_role";



GRANT ALL ON TABLE "courses"."course_session_events" TO "service_role";



GRANT ALL ON TABLE "courses"."course_sessions" TO "service_role";



GRANT ALL ON TABLE "courses"."courses" TO "service_role";



GRANT ALL ON TABLE "econ"."agreement_versions" TO "service_role";



GRANT ALL ON TABLE "econ"."agreements" TO "service_role";



GRANT ALL ON TABLE "econ"."estimates" TO "service_role";



GRANT ALL ON TABLE "econ"."settlement_adjustments" TO "service_role";



GRANT ALL ON TABLE "econ"."settlement_sources" TO "service_role";



GRANT ALL ON TABLE "econ"."settlements" TO "service_role";









GRANT ALL ON TABLE "iam"."access_sessions" TO "service_role";



GRANT ALL ON TABLE "iam"."account_invitations" TO "service_role";



GRANT ALL ON TABLE "iam"."account_recovery_cases" TO "service_role";



GRANT ALL ON TABLE "iam"."account_security_states" TO "service_role";



GRANT ALL ON TABLE "iam"."capability_grants" TO "service_role";



GRANT ALL ON TABLE "iam"."client_access_sessions" TO "service_role";



GRANT ALL ON TABLE "iam"."client_identity_states" TO "service_role";



GRANT ALL ON TABLE "iam"."client_operations" TO "service_role";



GRANT ALL ON TABLE "iam"."client_phone_change_states" TO "service_role";



GRANT ALL ON TABLE "iam"."client_recovery_codes" TO "service_role";



GRANT ALL ON TABLE "iam"."client_recovery_operations" TO "service_role";



GRANT ALL ON TABLE "iam"."client_security_events" TO "service_role";



GRANT ALL ON TABLE "iam"."credential_operations" TO "service_role";



GRANT ALL ON TABLE "iam"."persons" TO "service_role";



GRANT ALL ON TABLE "iam"."role_assignments" TO "service_role";



GRANT ALL ON TABLE "iam"."staff_role_states" TO "service_role";



GRANT ALL ON TABLE "iam"."user_accounts" TO "service_role";



GRANT ALL ON TABLE "iam"."user_context_preferences" TO "service_role";



GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "inventory"."adjustments" TO "service_role";



GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "inventory"."commitments" TO "service_role";



GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "inventory"."consumptions" TO "service_role";



GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "inventory"."counts" TO "service_role";



GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "inventory"."entries" TO "service_role";



GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "inventory"."items" TO "service_role";



GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "inventory"."location_access" TO "service_role";



GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "inventory"."locations" TO "service_role";



GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "inventory"."minimums" TO "service_role";



GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "inventory"."movements" TO "service_role";



GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "inventory"."positions" TO "service_role";



GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "inventory"."reconstructed_positions" TO "service_role";



GRANT SELECT,INSERT ON TABLE "money"."refund_attributions" TO "service_role";



GRANT ALL ON TABLE "system"."audit_events" TO "service_role";



GRANT SELECT,INSERT,UPDATE ON TABLE "orders"."order_lines" TO "service_role";



GRANT SELECT,INSERT,UPDATE ON TABLE "orders"."product_orders" TO "service_role";



GRANT ALL ON TABLE "system"."operation_attempts" TO "service_role";



GRANT ALL ON TABLE "team"."staff_date_exception_intervals" TO "service_role";



GRANT ALL ON TABLE "team"."staff_date_exceptions" TO "service_role";



GRANT ALL ON TABLE "team"."staff_effective_unavailability" TO "service_role";



GRANT ALL ON TABLE "team"."staff_members" TO "service_role";



GRANT ALL ON TABLE "team"."staff_relationship_periods" TO "service_role";









ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "service_role";



































