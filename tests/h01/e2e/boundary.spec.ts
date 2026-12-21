import { mirrorLocalAuthUser } from "../../support/local-auth-fixture";
import { expect, test } from "@playwright/test";
import { createOwnerContext, cleanupContext, signIn, apiRequest, type H01Ctx } from "./helpers";

/**
 * TP06 · REV-S07.02 / REV-S07.03 / CL08 / CL09 · PRO-01..05
 *
 * Frontera público/Client/Staff sobre el producto real:
 *  - la raíz es comercial siempre (guest, Staff y dual no son redirigidos);
 *  - la experiencia pública no ofrece accesos Staff;
 *  - /login es la entrada Staff directa e independiente;
 *  - rutas privadas se deniegan server-side por rol/capability (deny-by-default);
 *  - API directa no eleva permisos ni cruza tenants.
 */

let origin: string;
test.use({trace:"off"});
let owner: H01Ctx;
let otherOwner: H01Ctx;
let barberAuthUserId: string;
const barberEmail = () => `barber-e2e-${owner.suffix}@example.com`;
const barberPassword = "YoungKingz-E2E!26";

test.beforeAll(async () => {
  if (!new URL(process.env.DATABASE_URL!).pathname.endsWith("_rc1")) throw Error("RC1 fixtures only");
  owner = await createOwnerContext();
  otherOwner = await createOwnerContext();
  const [biz] = await owner.db`select public_slug from business.businesses where id=${owner.businessId}`;
  origin = `http://${biz!.public_slug}.localhost:${process.env.E2E_WEB_PORT ?? 3100}`;
  const [policy] = await owner.db`insert into business.booking_policy_versions(business_id,version_number,public_booking_enabled,horizon_calendar_dates,min_lead_minutes,start_step_minutes,cancel_cutoff_minutes,reschedule_cutoff_minutes,created_by)
    values (${owner.businessId},1,true,30,0,30,120,120,${owner.accountId}) returning id`;
  await owner.db`insert into business.booking_policy_states(business_id,current_version_id) values (${owner.businessId},${policy!.id})`;
  // Segundo Staff (Barber) en el mismo negocio: identidad real con rol propio.
  const created = await owner.admin.auth.admin.createUser({ email: barberEmail(), password: barberPassword, email_confirm: true });
  if (created.error) throw created.error;
  barberAuthUserId = created.data.user.id;
  await mirrorLocalAuthUser(owner.db, process.env.DATABASE_URL!, barberAuthUserId, barberEmail());
  const [person] = await owner.db`insert into iam.persons(first_name,last_name) values ('Barber','H01 Test') returning id`;
  const [staff] = await owner.db`insert into team.staff_members(business_id,person_id,employment_status,access_status) values (${owner.businessId},${person.id},'ACTIVE','ACTIVE') returning id`;
  const [account] = await owner.db`insert into iam.user_accounts(person_id,auth_user_id,verified_email,status) values (${person.id},${barberAuthUserId},${barberEmail()},'ACTIVE') returning id`;
  await owner.db`insert into iam.account_security_states(account_id) values (${account.id})`;
  await owner.db`insert into team.staff_relationship_periods(business_id,staff_member_id) values (${owner.businessId},${staff.id})`;
  await owner.db`insert into iam.staff_role_states(business_id,staff_member_id) values (${owner.businessId},${staff.id})`;
  await owner.db`insert into iam.role_assignments(business_id,staff_member_id,role,effective_at,assigned_by_account_id) values (${owner.businessId},${staff.id},'BARBER',now(),${owner.accountId})`;
  owner.authUserIds.push(barberAuthUserId);
});

test.afterAll(async () => {
  if (owner) {
    await owner.db`delete from business.booking_policy_states where business_id=${owner.businessId}`;
    // Policy history is immutable. Unpublish this isolated fixture and
    // remove only the provider identities we created in this run.
    for (const id of owner.authUserIds) {
      const { error } = await owner.admin.auth.admin.deleteUser(id);
      if (error) throw error;
    }
    await owner.db.end();
  }
  if (otherOwner) await cleanupContext(otherOwner);
});

test("guest: raíz comercial sin acceso Staff; /login independiente; privadas redirigen", async ({ request }) => {
  const home = await request.get("/", { maxRedirects: 0, headers: {host:new URL(origin).host} });
  expect(home.status()).toBe(200);
  const html = await home.text();
  expect(html).not.toContain('href="/login"');
  expect(html).not.toContain("Acceso del equipo");
  expect(html).not.toContain("¿Dónde querés trabajar?");

  const login = await request.get("/login", { maxRedirects: 0, headers: {host:new URL(origin).host} });
  expect(login.status()).toBe(200);

  for (const path of ["/staff/agenda", "/staff/finanzas", "/staff/equipo", "/staff/context"]) {
    const response = await request.get(path, { maxRedirects: 0, headers: {host:new URL(origin).host} });
    expect(response.status(), path).toBe(307);
    expect(new URL(response.headers()["location"], "http://localhost").pathname, path).toBe("/login");
  }
  const clientPrivate = await request.get("/mispedidos", { maxRedirects: 0, headers: {host:new URL(origin).host} });
  expect(clientPrivate.status()).toBe(307);
  expect(new URL(clientPrivate.headers()["location"], "http://localhost").pathname).toBe("/ingresar");
});

test("Staff y dual: la raíz no redirige ni ofrece chooser; entrada Staff por URL directa", async ({ page }) => {
  await page.goto(origin + "/login");
  await page.getByLabel("Correo", { exact: true }).fill(owner.email);
  await page.getByLabel("Contraseña", { exact: true }).fill(owner.password);
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();
  await expect(page).toHaveURL(/\/staff(?:$|[?]|\/(?:agenda|resumen)(?:$|[?]))/);

  await page.goto(origin + "/");
  await expect(page).toHaveURL((url) => url.pathname === "/");
  await expect(page.getByRole("heading", { name: "¿Dónde querés trabajar?" })).toHaveCount(0);
  await expect(page.locator('a[href="/login"]')).toHaveCount(0);

  // Identidad dual (Staff + Client en la misma cuenta): intento de alta Client real.
  // El resultado no cambia la regla: la raíz sigue siendo sólo la tienda.
  const token = await signIn(owner.email, owner.password);
  const bootstrap = await apiRequest(token, "POST", "/v1/client-auth/bootstrap", { firstName: "Owner", lastName: "Dual" });
  test.info().annotations.push({ type: "dual-bootstrap", description: `status ${bootstrap.status}` });
  await page.goto(origin + "/");
  await expect(page).toHaveURL((url) => url.pathname === "/");
  await expect(page.getByRole("heading", { name: "¿Dónde querés trabajar?" })).toHaveCount(0);
  if (bootstrap.status === 200) {
    // Con ambas identidades vigentes tampoco hay auto-chooser ni redirect Staff.
    await expect(page.locator('a[href="/inicio-equipo"]')).toHaveCount(0);
  }

  // URL Staff directa sigue siendo la entrada independiente.
  await page.goto(origin + "/inicio-equipo");
  await expect(page).toHaveURL(/\/staff(?:$|[?]|\/(?:agenda|resumen)(?:$|[?]))/);
});

test("Barber: superficies de negocio denegadas server-side; las propias abren", async ({ page }) => {
  await page.goto(origin + "/login");
  await page.getByLabel("Correo", { exact: true }).fill(barberEmail());
  await page.getByLabel("Contraseña", { exact: true }).fill(barberPassword);
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();
  await expect(page).toHaveURL(/\/staff(?:$|[?]|\/(?:agenda|resumen)(?:$|[?]))/);

  await page.goto(origin + "/finanzas");
  await expect(page.getByRole("heading", { name: "Acceso restringido" })).toBeVisible();
  await page.goto(origin + "/team");
  await expect(page.getByRole("heading", { name: "Acceso restringido" })).toBeVisible();

  await page.goto(origin + "/agenda");
  await expect(page.getByRole("heading", { name: "Acceso restringido" })).toHaveCount(0);
  await expect(page.locator("#staff-content")).toBeVisible();
});

test("Login: error recuperable, mostrar/ocultar contraseña y returnTo validado", async ({ page }) => {
  await page.goto(origin + "/login");
  await page.getByLabel("Correo", { exact: true }).fill(owner.email);
  await page.getByLabel("Contraseña", { exact: true }).fill("incorrecta!");
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();
  await expect(page.getByText("El correo o la contraseña no son válidos.")).toBeVisible();
  await expect(page).toHaveURL(/\/login/);
  // El formulario sigue usable tras el error (estado recuperable).
  await expect(page.getByRole("button", { name: "Ingresar", exact: true })).toBeEnabled();

  // Red caída: estado recuperable, sin falso "usuario invitado".
  await page.route("**/auth/v1/token**", (route) => route.abort("failed"));
  await page.getByLabel("Contraseña", { exact: true }).fill(owner.password);
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();
  await expect(page.getByText("No pudimos conectar con el servidor. Volvé a intentar.")).toBeVisible();
  await expect(page).toHaveURL(/\/login/);
  await page.unroute("**/auth/v1/token**");

  // Mostrar/ocultar contraseña (accesible por teclado).
  const reveal = page.getByRole("button", { name: "Mostrar contraseña" });
  await reveal.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Contraseña", { exact: true })).toHaveAttribute("type", "text");
  await page.getByRole("button", { name: "Ocultar contraseña" }).click();
  await expect(page.getByLabel("Contraseña", { exact: true })).toHaveAttribute("type", "password");

  // returnTo externo o de Client: rechazado, aterriza en Staff.
  for (const malicious of ["https://evil.example", "/cliente/mis-cosas", "//evil.example"]) {
    await page.goto(origin + `/login?returnTo=${encodeURIComponent(malicious)}`);
    await page.getByLabel("Correo", { exact: true }).fill(owner.email);
    await page.getByLabel("Contraseña", { exact: true }).fill(owner.password);
    await page.getByRole("button", { name: "Ingresar", exact: true }).click();
    await expect(page).toHaveURL((url) => url.origin === origin && /^\/staff(?:\/|$)/.test(url.pathname), { timeout: 15000 });
    await page.context().clearCookies();
    await page.goto(origin + "/login");
  }

  // returnTo Staff válido: vuelve al destino original.
  await page.goto(origin + "/agenda");
  await expect(page).toHaveURL(/\/login\?.*returnTo=%2Fagenda/);
  await page.getByLabel("Correo", { exact: true }).fill(owner.email);
  await page.getByLabel("Contraseña", { exact: true }).fill(owner.password);
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();
  await expect(page).toHaveURL(/\/agenda/, { timeout: 15000 });
});

test("Navegación: deep link, recarga y back/forward conservan el origen tipado", async ({ page }) => {
  await page.goto(origin + "/login");
  await page.getByLabel("Correo", { exact: true }).fill(owner.email);
  await page.getByLabel("Contraseña", { exact: true }).fill(owner.password);
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();
  await expect(page).toHaveURL(/\/resumen|\/inicio-equipo/, { timeout: 15000 });

  const deepLink = "/historial?returnTo=" + encodeURIComponent("/team?vista=equipo");
  await page.goto(origin + deepLink);
  const back = page.getByRole("link", { name: "Volver al origen" });
  await expect(back).toHaveAttribute("href", "/team?vista=equipo");

  // Recarga de la URL directa: el regreso sigue siendo útil y exacto.
  await page.reload();
  await expect(page.getByRole("link", { name: "Volver al origen" })).toHaveAttribute("href", "/team?vista=equipo");

  // Ida y vuelta con el historial del navegador.
  await page.getByRole("link", { name: "Volver al origen" }).click();
  await expect(page).toHaveURL(/\/staff\/equipo/);
  await page.goBack();
  await expect(page).toHaveURL(/\/historial\?returnTo=/);

  // returnTo externo: fallback canónico, nunca salida del sitio.
  await page.goto(origin + "/historial?returnTo=" + encodeURIComponent("https://evil.example"));
  await expect(page.getByRole("link", { name: "Volver al origen" })).toHaveAttribute("href", "/resumen");
});

test("API directa: sin UI no eleva permiso ni cruza tenant", async () => {
  const ownerToken = await signIn(owner.email, owner.password);
  const barberToken = await signIn(barberEmail(), barberPassword);
  const otherToken = await signIn(otherOwner.email, otherOwner.password);

  // Barber no lista equipo ni audita.
  expect((await apiRequest(barberToken, "GET", "/v1/staff")).status).toBe(403);
  expect((await apiRequest(barberToken, "GET", "/v1/audit")).status).toBe(403);

  // Cross-tenant: el Owner B no puede leer al Staff de A por id válido.
  const cross = await apiRequest(otherToken, "GET", `/v1/staff/${owner.staffId}`);
  expect([403, 404]).toContain(cross.status);

  // Owner A sí puede leer su propio Staff.
  const own = await apiRequest(ownerToken, "GET", `/v1/staff/${owner.staffId}`);
  expect(own.status).toBe(200);

  // Sin sesión, endpoint privado responde 401.
  const anonymous = await fetch(`http://127.0.0.1:${process.env.E2E_API_PORT ?? 4100}/v1/staff`);
  expect(anonymous.status).toBe(401);
});
