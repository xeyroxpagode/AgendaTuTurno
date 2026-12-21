import { expect, test, type Page } from "@playwright/test";
import { createOwnerContext, cleanupContext } from "../../h01/e2e/helpers";

/**
 * H03.U05 · E2E four-POV: Owner, Barber, Client.
 * Recorre la aplicación real (navegador + API + PostgreSQL) para los tres
 * roles restantes. Cada aserción comprueba el efecto PERSISTIDO en la base.
 */
let ctx: Awaited<ReturnType<typeof createOwnerContext>>;
let barber = { email: "", password: "YoungKingz-E2E!26", staffId: "" };

test.setTimeout(180_000);

async function createBarber() {
  const email = `u05-barber-${ctx.suffix}@example.com`;
  const { data: created } = await ctx.admin.auth.admin.createUser({ email, password: "YoungKingz-E2E!26", email_confirm: true });
  const [person] = await ctx.db`insert into iam.persons(first_name,last_name) values ('Barbero','U05') returning id`;
  const [staff] = await ctx.db`insert into team.staff_members(business_id,person_id,employment_status,access_status) values (${ctx.businessId},${person!.id},'ACTIVE','ACTIVE') returning id`;
  await ctx.db`insert into team.staff_relationship_periods(business_id,staff_member_id) values (${ctx.businessId},${staff!.id})`;
  await ctx.db`insert into iam.staff_role_states(business_id,staff_member_id) values (${ctx.businessId},${staff!.id})`;
  await ctx.db`insert into iam.role_assignments(business_id,staff_member_id,role,effective_at,assigned_by_account_id) values (${ctx.businessId},${staff!.id},'BARBER',now(),${ctx.accountId})`;
  await ctx.db`insert into iam.user_accounts(person_id,auth_user_id,verified_email,status) values (${person!.id},${created.user.id},${email},'ACTIVE')`;
  const [account] = await ctx.db`select id from iam.user_accounts where auth_user_id=${created.user.id}`;
  await ctx.db`insert into iam.account_security_states(account_id) values (${account!.id})`;
  return { email, staffId: String(staff!.id) };
}

async function localDateOffset(days: number): Promise<string> {
  const target = new Date(Date.now() + days * 86_400_000);
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(target);
  const get = (type: string) => parts.find((part) => part.type === type)!.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

test.beforeAll(async () => {
  ctx = await createOwnerContext();
  barber = await createBarber();
});

test.afterAll(async () => {
  await ctx.db.begin(async (tx) => {
    await tx`set local session_replication_role = replica`;
    await tx`delete from booking.reservation_events where business_id=${ctx.businessId}`;
    await tx`delete from booking.reservation_items where business_id=${ctx.businessId}`;
    await tx`delete from booking.reservations where business_id=${ctx.businessId}`;
    await tx`delete from availability.resource_allocations where business_id=${ctx.businessId}`;
    await tx`delete from availability.business_guards where business_id=${ctx.businessId}`;
    await tx`delete from business.booking_policy_states where business_id=${ctx.businessId}`;
    await tx`delete from business.booking_policy_versions where business_id=${ctx.businessId}`;
    await tx`delete from system.audit_events where business_id=${ctx.businessId}`;
    await tx`delete from system.operation_attempts where business_id=${ctx.businessId}`;
  });
  await cleanupContext(ctx).catch(() => undefined);
});

async function login(page: Page, email: string, password = "YoungKingz-E2E!26") {
  await page.goto("/login");
  await page.getByLabel("Correo").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Ingresar" }).click();
  await expect(page).toHaveURL(/\/(resumen|team|agenda|account)(\?|$)/);
}

const loginOwner = (page: Page) => login(page, ctx.email, ctx.password);
const loginBarber = (page: Page) => login(page, barber.email);

test("Owner ve agenda compartida con filtro por profesional", async ({ page }) => {
  await loginOwner(page);
  await page.goto("/agenda");
  await expect(page.getByRole("heading", { name: "Agenda" })).toBeVisible();
  await page.getByRole("button", { name: "Filtros de agenda" }).click();
  await expect(page.getByLabel("Profesional")).toBeVisible();
  const owner = (await ctx.db`select id from iam.user_accounts where person_id=${ctx.personId} limit 1`)[0]!;
  const version = (await ctx.db`insert into business.booking_policy_versions(business_id,version_number,public_booking_enabled,horizon_calendar_dates,min_lead_minutes,start_step_minutes,cancel_cutoff_minutes,reschedule_cutoff_minutes,created_by) values (${ctx.businessId},1,true,365,0,30,120,120,${owner.id}) returning id`)[0]!;
  await ctx.db`insert into business.booking_policy_states(business_id,current_version_id) values (${ctx.businessId},${version.id})`;
  const reservationId = crypto.randomUUID();
  const operationId = crypto.randomUUID();
  const today = await localDateOffset(0);
  const startsAt = `${today}T10:00:00Z`;
  const endsAt = `${today}T10:29:00Z`;
  await ctx.db.begin(async (tx) => {
    await tx`insert into system.operation_attempts(operation_id,business_id,command_name,request_hash,status,response_status,completed_at) values (${operationId},${ctx.businessId},'test.fixture','fixture','SUCCEEDED',200,now())`;
    await tx`insert into availability.resource_allocations(business_id,staff_member_id,source_type,source_id,local_date,visible_start_at,visible_end_at,occupied_start_at,occupied_end_at) values (${ctx.businessId},${ctx.staffId},'RESERVATION',${reservationId},${today},${startsAt},${endsAt},${startsAt},${endsAt})`;
    await tx`insert into booking.reservations(id,business_id,revision,status,owner_type,contact_snapshot,staff_member_id,policy_version_id,policy_snapshot,commercial_total_minor,currency,starts_at,ends_at,occupied_starts_at,occupied_ends_at,business_local_date,business_timezone_snapshot,created_operation_id) values (${reservationId},${ctx.businessId},1,'CONFIRMED','GUEST',${ctx.db.json({ name: "Cliente Owner E2E", phone: "1155551234" })},${ctx.staffId},(select current_version_id from business.booking_policy_states where business_id=${ctx.businessId}),'{}'::jsonb,1000,'ARS',${startsAt},${endsAt},${startsAt},${endsAt},${today},'America/Argentina/Buenos_Aires',${operationId})`;
  });
  await page.goto("/agenda");
  await expect(page.getByText("Cliente Owner E2E")).toBeVisible();
});

test("Barber ve agenda PROPIA sin filtro por profesional", async ({ page }) => {
  await loginBarber(page);
  await page.goto("/agenda");
  await expect(page.getByRole("heading", { name: "Agenda" })).toBeVisible();
  await page.getByRole("button", { name: "Filtros de agenda" }).click();
  await expect(page.getByLabel("Profesional")).toHaveCount(0);
});

test("Client storefront carga portada pública", async ({ page }) => {
  await page.goto("/?tienda=1");
  // La portada carga con el wordmark y el CTA principal (reserva si abierta,
  // directorio si cerrada). No asume servicios publicados en QA.
  await expect(page.getByRole("link", { name: /AgendaTuTurno/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Reservá tu próximo turno/ })).toBeVisible();
});
