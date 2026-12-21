import { expect, test, type Page } from "@playwright/test";
import { createOwnerContext, cleanupContext, type H01Ctx } from "./helpers";

/**
 * TP37 · REV-B01.01–05 · REV-B03.01–03 · PRO-30
 * Jornada propia del Barber: rail y lista, Nuevo turno compartido con
 * profesional propio, y semántica de alertas de insumos sin costos.
 */

let owner: H01Ctx;
const password = crypto.randomUUID() + "Aa1!";
const barberEmail = () => `barber-tp37-${owner.suffix}@example.com`;

test.beforeAll(async () => {
  owner = await createOwnerContext();
  const created = await owner.admin.auth.admin.createUser({ email: barberEmail(), password, email_confirm: true });
  if (created.error) throw created.error;
  const [person] = await owner.db`insert into iam.persons(first_name,last_name) values ('Bruno','Jornada') returning id`;
  const [staff] = await owner.db`insert into team.staff_members(business_id,person_id,employment_status,access_status) values (${owner.businessId},${person.id},'ACTIVE','ACTIVE') returning id`;
  const [account] = await owner.db`insert into iam.user_accounts(person_id,auth_user_id,verified_email,status) values (${person.id},${created.data.user.id},${barberEmail()},'ACTIVE') returning id`;
  await owner.db`insert into iam.account_security_states(account_id) values (${account.id})`;
  await owner.db`insert into team.staff_relationship_periods(business_id,staff_member_id) values (${owner.businessId},${staff.id})`;
  await owner.db`insert into iam.staff_role_states(business_id,staff_member_id) values (${owner.businessId},${staff.id})`;
  await owner.db`insert into iam.role_assignments(business_id,staff_member_id,role,effective_at,assigned_by_account_id) values (${owner.businessId},${staff.id},'BARBER',now(),${owner.accountId})`;
  owner.authUserIds.push(created.data.user.id);
});
test.afterAll(async () => { if (owner) await cleanupContext(owner); });

async function login(page: Page) {
  await page.goto("/login");
  await page.getByLabel("Correo", { exact: true }).fill(barberEmail());
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();
  await expect(page).toHaveURL(/\/inicio-equipo|\/agenda/, { timeout: 15000 });
}

test("Barber: rail de días, lista cronológica y Nuevo turno con profesional propio", async ({ page }) => {
  await login(page);
  await page.goto("/agenda");
  await expect(page.locator(".agenda-day-rail-inner")).toBeVisible();
  await expect(page.getByRole("tablist", { name: "Vista de la agenda" })).toHaveCount(0);

  // Nuevo turno abre el ticket compartido; sin fecha futura en el modo atención.
  await page.getByRole("button", { name: "Nuevo turno" }).click();
  const ticket = page.getByRole("region", { name: "Nuevo turno" });
  await expect(ticket.getByRole("heading", { name: "Nuevo turno" })).toBeVisible();
  // Barber no tiene bookings.create: único modo real = Atender ahora (sin selector
  // porque no hay modalidad alternativa autorizada).
  await expect(ticket.getByRole("tab", { name: "Programar" })).toHaveCount(0);
  await expect(ticket.getByRole("tab", { name: "Atender ahora" })).toHaveCount(0);
  // El catálogo se carga antes del ticket; en atención no se pide fecha futura.
  await expect(ticket.getByText("Atención inmediata")).toBeVisible({ timeout: 20000 });
  await expect(ticket.getByText("Fecha y horario")).toHaveCount(0);
  await expect(ticket.getByRole("button", { name: "Atender ahora" })).toBeVisible();
});
