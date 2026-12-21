import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { createOwnerContext, cleanupContext, type H01Ctx } from "./helpers";

/**
 * TP10 · REV-S01.01–04 · PRO-40 / PRO-42
 * Un único encabezado Staff por superficie; variante raíz (identidad) vs
 * detalle (regreso); truncamiento/fallback; sin overflow a 320px; axe AA.
 */

let owner: H01Ctx;
const password = crypto.randomUUID() + "Aa1!";
const barberEmail = () => `barber-hdr-${owner.suffix}@example.com`;
const receptionEmail = () => `reception-hdr-${owner.suffix}@example.com`;

async function createStaff(role: "BARBER" | "RECEPTIONIST", email: string) {
  const created = await owner.admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (created.error) throw created.error;
  const [person] = await owner.db`insert into iam.persons(first_name,last_name) values (${role === "BARBER" ? "Barber" : "Reception"}::text,'Hdr Test') returning id`;
  const [staff] = await owner.db`insert into team.staff_members(business_id,person_id,employment_status,access_status) values (${owner.businessId},${person.id},'ACTIVE','ACTIVE') returning id`;
  const [account] = await owner.db`insert into iam.user_accounts(person_id,auth_user_id,verified_email,status) values (${person.id},${created.data.user.id},${email},'ACTIVE') returning id`;
  await owner.db`insert into iam.account_security_states(account_id) values (${account.id})`;
  await owner.db`insert into team.staff_relationship_periods(business_id,staff_member_id) values (${owner.businessId},${staff.id})`;
  await owner.db`insert into iam.staff_role_states(business_id,staff_member_id) values (${owner.businessId},${staff.id})`;
  await owner.db`insert into iam.role_assignments(business_id,staff_member_id,role,effective_at,assigned_by_account_id) values (${owner.businessId},${staff.id},${role},now(),${owner.accountId})`;
  owner.authUserIds.push(created.data.user.id);
}

async function login(page: Page, email: string) {
  await page.goto("/login");
  await page.getByLabel("Correo", { exact: true }).fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();
  await expect(page).toHaveURL(/\/inicio-equipo|\/resumen|\/agenda/, { timeout: 15000 });
}

test.beforeAll(async () => {
  owner = await createOwnerContext();
  await createStaff("BARBER", barberEmail());
  await createStaff("RECEPTIONIST", receptionEmail());
});

test.afterAll(async () => {
  if (!owner) return;
  // La ficha CRM creada por O14 referencia el negocio: se limpia antes del ctx.
  for (const statement of [
    "delete from clients.client_notes where business_id=$1",
    "delete from clients.client_contacts where business_id=$1",
    "delete from clients.client_account_links where business_id=$1",
    "delete from clients.client_profiles where business_id=$1",
  ]) {
    try { await owner.db.unsafe(statement, [owner.businessId]); } catch { /* tabla ausente */ }
  }
  await cleanupContext(owner);
});

for (const scenario of [
  { role: "Dueño", email: () => owner.email, root: "/resumen" },
  { role: "Barbero", email: barberEmail, root: "/agenda" },
  { role: "Recepción", email: receptionEmail, root: "/agenda" },
]) {
  test(`Header único con identidad y rol para ${scenario.role}`, async ({ page }) => {
    await login(page, scenario.email());
    await page.goto(scenario.root);

    // Un solo encabezado Staff.
    await expect(page.locator(".staff-header")).toHaveCount(1);
    // Identidad y negocio reales (no hardcode): nombre del negocio del contexto.
    await expect(page.locator(".staff-header .staff-business")).toHaveText("Young Kingz E2E");
    await expect(page.locator(".staff-header .staff-profile small")).toHaveText(scenario.role);
    // Campana accesible a la derecha.
    await expect(page.getByRole("button", { name: /^Abrir avisos y actividad/ })).toBeVisible();

    // Panel de cuenta: título contextual y cierre.
    await page.locator(".staff-header .staff-profile").click();
    await expect(page.locator(".staff-header-panel h2")).toBeVisible();
    await expect(page.getByRole("button", { name: "Cerrar panel" })).toBeVisible();
    await page.getByRole("button", { name: "Cerrar panel" }).click();

    // 320px: sin overflow horizontal global.
    await page.setViewportSize({ width: 320, height: 720 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, "overflow horizontal a 320px").toBeLessThanOrEqual(1);

    // axe AA sobre el encabezado.
    const axe = await new AxeBuilder({ page }).include(".staff-header").withTags(["wcag2a", "wcag2aa"]).analyze();
    expect(axe.violations, JSON.stringify(axe.violations.map((violation) => violation.id))).toEqual([]);
  });
}

test("Avisos Owner: pendientes reales, actividad lazy y error desconocido (nunca cero)", async ({ page }) => {
  await login(page, owner.email);
  await page.goto("/resumen");
  const bell = page.getByRole("button", { name: /^Abrir avisos/ });

  // Atención: caja cerrada es un pendiente real de la DB QA (sin sesión abierta).
  await bell.click();
  const panel = page.getByRole("dialog");
  await expect(panel.getByRole("tab", { name: "Requiere atención" })).toBeVisible();
  await expect(panel.getByText("Caja cerrada")).toBeVisible();

  // Actividad: hechos registrados del día (vacío honesto si no hay ninguno).
  await panel.getByRole("tab", { name: "Actividad" }).click();
  await expect(panel.getByRole("tab", { name: "Actividad" })).toHaveAttribute("aria-selected", "true");
  await expect(panel.getByText(/Sin atenciones registradas hoy|Atención (realizada|registrada)/).first()).toBeVisible();

  // Error de fuente: badge desconocido "!" y mensaje con reintento, nunca 0.
  await panel.getByRole("button", { name: "Cerrar panel" }).click();
  await page.route("**/v1/inventory**", (route) => route.abort("failed"));
  await bell.click();
  await expect(page.getByRole("button", { name: /^Abrir avisos y actividad, estado desconocido/ })).toBeVisible();
  await expect(page.getByRole("dialog").getByText("Algunas fuentes de la jornada no respondieron.")).toBeVisible();
  await expect(page.getByRole("dialog").getByRole("button", { name: "Reintentar" })).toBeVisible();
  await page.unroute("**/v1/inventory**");
});

test("Avisos Barber: sólo su alcance; no consulta caja ni el negocio", async ({ page }) => {
  const cashRequests: string[] = [];
  page.on("request", (request) => { if (new URL(request.url()).pathname.startsWith("/v1/cash")) cashRequests.push(request.url()); });
  await login(page, barberEmail());
  await page.goto("/agenda");
  await page.getByRole("button", { name: /^Abrir avisos/ }).click();
  const panel = page.getByRole("dialog");
  await expect(panel.getByRole("tab", { name: "Requiere atención" })).toBeVisible();
  // Barber no tiene autoridad de caja: ni aviso ni consulta a la fuente.
  await expect(panel.getByText("Caja cerrada")).toHaveCount(0);
  expect(cashRequests).toHaveLength(0);
});

test("Media: Owner edita presentación; Barber sólo su portfolio", async ({ page }) => {
  await login(page, owner.email);
  await page.goto("/resumen");
  await page.locator(".staff-header .staff-profile").click();
  const panel = page.locator(".staff-header-panel");
  await expect(panel.getByRole("link", { name: "Presentación" })).toBeVisible();
  await panel.getByRole("link", { name: "Presentación" }).click();
  await expect(page.getByRole("heading", { name: "Presentación y portfolio", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Datos comerciales públicos" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Trabajos", exact: true })).toBeVisible();
  // Los datos públicos se editan con revisión optimista y persisten.
  const tagline = page.getByLabel("Frase corta (tagline)");
  await tagline.fill(`Cortes ${owner.suffix}`);
  await page.getByRole("button", { name: "Guardar datos públicos" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Presentación guardada." })).toBeVisible({ timeout: 15000 });

  // Barber: editor propio, sin datos comerciales del negocio.
  await page.goto("/login");
  await page.getByLabel("Correo", { exact: true }).fill(barberEmail());
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();
  await expect(page).toHaveURL(/\/inicio-equipo|\/agenda/, { timeout: 15000 });
  await page.goto("/account/presentacion");
  await expect(page.getByRole("heading", { name: "Mi portfolio", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Datos comerciales públicos" })).toHaveCount(0);
});

test("Equipo: selector Agenda/Personal conserva estado y la ficha enlaza agenda con retorno", async ({ page }) => {
  await login(page, owner.email);
  await page.goto("/team");
  const toggle = page.getByRole("tablist", { name: "Vistas de equipo" });
  await expect(toggle.getByRole("tab", { name: "Personal" })).toHaveAttribute("aria-selected", "true");

  // Personal: búsqueda escrita se conserva al ir a Agenda y volver (panel vivo).
  const search = page.getByPlaceholder(/Buscar/).first();
  if (await search.count()) await search.fill("Owner");
  await page.getByRole("tab", { name: "Agenda" }).click();
  await expect(page).toHaveURL(/vista=agenda/);
  await page.getByRole("tab", { name: "Personal" }).click();
  if (await search.count()) await expect(search).toHaveValue("Owner");

  // Ficha de integrante: "Ver agenda" filtra por profesional y ofrece retorno exacto.
  await page.locator(".team-directory-list, [aria-label='Equipo'], .team-profile-row").first().waitFor({ timeout: 5000 }).catch(() => undefined);
  const memberRow = page.locator("button.team-row, .team-directory button").first();
  if (await memberRow.count()) {
    await memberRow.click();
    const agendaLink = page.getByRole("link", { name: "Ver agenda" });
    await expect(agendaLink).toBeVisible();
    const href = await agendaLink.getAttribute("href");
    expect(href).toContain("professional=");
    expect(href).toContain("returnTo=");
  }
});

test("Clientes Owner (O14): alta, ficha, edición, historial y retorno con filtro", async ({ page }) => {
  await login(page, owner.email);
  await page.goto("/clients");
  const name = `Cliente O14 ${owner.suffix}`;
  await page.getByRole("button", { name: "Nuevo cliente" }).click();
  await page.getByLabel("Nombre y apellido").fill(name);
  await page.getByLabel("Contacto principal").fill("1155550001");
  await page.getByRole("button", { name: "Crear cliente" }).click();
  await expect(page.getByRole("heading", { name, exact: true })).toBeVisible({ timeout: 10000 });

  // Edición autorizada y persistida.
  await page.getByRole("button", { name: "Editar datos" }).click();
  const edited = `${name} editado`;
  await page.getByLabel("Nombre comercial").fill(edited);
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByRole("heading", { name: edited, exact: true })).toBeVisible();

  // Historial de turnos (panel de la ficha) y retorno al listado.
  await page.getByRole("tab", { name: "Turnos" }).click();
  await expect(page.getByRole("tab", { name: "Turnos" })).toHaveAttribute("aria-selected", "true");
  await page.getByRole("link", { name: /Volver al listado|Clientes/ }).first().click();
  await expect(page).toHaveURL(/\/clients$/);

  // Barber sin clients.read: ruta directa denegada server-side.
  await page.goto("/login");
  await page.getByLabel("Correo", { exact: true }).fill(barberEmail());
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();
  await expect(page).toHaveURL(/\/inicio-equipo|\/agenda/, { timeout: 15000 });
  await page.goto("/clients");
  await expect(page.getByRole("heading", { name: "Acceso restringido" })).toBeVisible();
});

test("Detalle: regreso visible sin repetir la identidad completa", async ({ page }) => {
  await login(page, receptionEmail());
  await page.goto("/inventario/pedidos");
  const header = page.locator(".staff-header");
  await expect(header).toHaveAttribute("data-variant", "detail");
  await expect(header.locator(".staff-profile")).toHaveCount(0);
  const back = header.getByRole("link", { name: /^Volver a / });
  await expect(back).toHaveAttribute("href", "/inventario");
  await back.click();
  await expect(page).toHaveURL(/\/inventario$/);
  await expect(page.locator(".staff-header")).toHaveAttribute("data-variant", "root");
});
