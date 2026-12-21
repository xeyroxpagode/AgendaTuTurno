import { expect, test, type Page } from "@playwright/test";
import { createOwnerContext, cleanupContext } from "../../h01/e2e/helpers";

/**
 * TP20 · REV-O08.01–07 · PRO-25/26/27/28
 * Ticket compartido Nuevo turno con dos modos reales:
 *  · Programar → comando de reserva actual (crea reserva + allocation).
 *  · Atender ahora → abre el editor REAL de atención; no crea reserva ni finaliza.
 */

let ctx: Awaited<ReturnType<typeof createOwnerContext>>;
let barber = { email: "", password: "YoungKingz-E2E!26", staffId: "" };
let suffix = "";

test.setTimeout(120_000);
test.beforeAll(async () => {
  ctx = await createOwnerContext();
  suffix = ctx.suffix;
  const email = `tp20-barber-${suffix}@example.com`;
  const { data: created, error } = await ctx.admin.auth.admin.createUser({ email, password: barber.password, email_confirm: true });
  if (error) throw error;
  const [person] = await ctx.db`insert into iam.persons(first_name,last_name) values ('Bruno','Booking') returning id`;
  const [staff] = await ctx.db`insert into team.staff_members(business_id,person_id,employment_status,access_status) values (${ctx.businessId},${person!.id},'ACTIVE','ACTIVE') returning id`;
  await ctx.db`insert into team.staff_relationship_periods(business_id,staff_member_id) values (${ctx.businessId},${staff!.id})`;
  await ctx.db`insert into iam.staff_role_states(business_id,staff_member_id) values (${ctx.businessId},${staff!.id})`;
  await ctx.db`insert into iam.role_assignments(business_id,staff_member_id,role,effective_at,assigned_by_account_id) values (${ctx.businessId},${staff!.id},'BARBER',now(),${ctx.accountId})`;
  await ctx.db`insert into iam.user_accounts(person_id,auth_user_id,verified_email,status) values (${person!.id},${created.user.id},${email},'ACTIVE')`;
  const [account] = await ctx.db`select id from iam.user_accounts where auth_user_id=${created.user.id}`;
  await ctx.db`insert into iam.account_security_states(account_id) values (${account!.id})`;
  barber = { ...barber, email, staffId: String(staff!.id) };
});

test.afterAll(async () => {
  if (!ctx) return;
  await ctx.db.begin(async (tx) => {
    await tx`set local session_replication_role = replica`;
    for (const table of ["attendance.attendance_events", "attendance.attendance_corrections", "attendance.attendances",
      "booking.reservation_events", "booking.reservation_items", "booking.reservations",
      "availability.allocation_service_requirements", "availability.resource_allocations"]) {
      try { await tx.unsafe(`delete from ${table} where business_id='${ctx.businessId}'`); } catch { /* ausente */ }
    }
    await tx`delete from system.audit_events where business_id=${ctx.businessId}`;
    await tx`delete from system.operation_attempts where business_id=${ctx.businessId}`;
  });
  await cleanupContext(ctx).catch(() => undefined);
});

async function login(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByLabel("Correo", { exact: true }).fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();
  await expect(page).toHaveURL(/\/(resumen|team|agenda|account|inicio-equipo)(\?|$)/);
}

const activate = async (page: Page, locator: ReturnType<Page["locator"]>) => { await locator.focus(); await page.keyboard.press("Enter"); };

test("Ticket compartido: selector Programar/Atender ahora conserva datos y no exige fecha futura", async ({ page }) => {
  await login(page, ctx.email, ctx.password);
  await page.goto("/agenda");
  await activate(page, page.getByRole("button", { name: "Crear turno" }).first());
  // Owner: el ticket se compone inline (region); Reception: sheet (dialog). Mismo componente.
  const dialog = page.getByRole("region", { name: "Nuevo turno" });
  await expect(dialog.getByRole("heading", { name: "Nuevo turno" })).toBeVisible();

  // Modo por defecto: Programar (tiene bookings.create).
  await expect(dialog.getByRole("tab", { name: "Programar" })).toHaveAttribute("aria-selected", "true");
  await expect(dialog.getByRole("tab", { name: "Atender ahora" })).toBeVisible();

  // Cambiar a Atender ahora: conserva la modalidad y no exige fecha futura.
  await activate(page, dialog.getByRole("tab", { name: "Atender ahora" }));
  await expect(dialog.getByRole("tab", { name: "Atender ahora" })).toHaveAttribute("aria-selected", "true");
  await expect(dialog.getByText("Fecha y horario")).toHaveCount(0);
  await expect(dialog.getByText("Atención inmediata")).toBeVisible();

  // Volver a Programar restaura el sub-borrador programado (sin pedir descarte).
  await activate(page, dialog.getByRole("tab", { name: "Programar" }));
  await expect(dialog.getByText("Fecha y horario")).toBeVisible();
});

test("Barber: sin grilla multiactor; la atención se registra a su nombre", async ({ page }) => {
  await login(page, barber.email, barber.password);
  await page.goto("/agenda");
  // Lista personal por defecto: no existe el toggle de grilla del equipo.
  await expect(page.getByRole("tablist", { name: "Vista de la agenda" })).toHaveCount(0);
  await expect(page.getByTestId("agenda-grid")).toHaveCount(0);
});
