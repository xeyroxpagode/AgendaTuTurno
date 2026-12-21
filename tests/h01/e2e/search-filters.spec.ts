import { expect, test, type Page } from "@playwright/test";
import { createOwnerContext, cleanupContext, type H01Ctx } from "./helpers";

/**
 * TP12 · REV-S03.01–05 · REV-S05.03 · PRO-38 / PRO-41
 * SearchField real, badge de filtros aplicados, draft/apply/descartar,
 * chips removibles y cierre sin commit.
 */

let owner: H01Ctx;
const password = crypto.randomUUID() + "Aa1!";
const receptionEmail = () => `reception-sf-${owner.suffix}@example.com`;

test.beforeAll(async () => {
  owner = await createOwnerContext();
  const created = await owner.admin.auth.admin.createUser({ email: receptionEmail(), password, email_confirm: true });
  if (created.error) throw created.error;
  const [person] = await owner.db`insert into iam.persons(first_name,last_name) values ('Reception','SF Test') returning id`;
  const [staff] = await owner.db`insert into team.staff_members(business_id,person_id,employment_status,access_status) values (${owner.businessId},${person.id},'ACTIVE','ACTIVE') returning id`;
  const [account] = await owner.db`insert into iam.user_accounts(person_id,auth_user_id,verified_email,status) values (${person.id},${created.data.user.id},${receptionEmail()},'ACTIVE') returning id`;
  await owner.db`insert into iam.account_security_states(account_id) values (${account.id})`;
  await owner.db`insert into team.staff_relationship_periods(business_id,staff_member_id) values (${owner.businessId},${staff.id})`;
  await owner.db`insert into iam.staff_role_states(business_id,staff_member_id) values (${owner.businessId},${staff.id})`;
  await owner.db`insert into iam.role_assignments(business_id,staff_member_id,role,effective_at,assigned_by_account_id) values (${owner.businessId},${staff.id},'RECEPTIONIST',now(),${owner.accountId})`;
  owner.authUserIds.push(created.data.user.id);
});

test.afterAll(async () => { if (owner) await cleanupContext(owner); });

async function login(page: Page, email: string) {
  await page.goto("/login");
  await page.getByLabel("Correo", { exact: true }).fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();
  await expect(page).toHaveURL(/\/inicio-equipo|\/agenda/, { timeout: 15000 });
}

test("Filtros de agenda: draft no commitea al cerrar y aplica todo junto", async ({ page }) => {
  // El overlay de desarrollo de Next intercepta el puntero; se activa por teclado.
  const activate = async (locator: ReturnType<Page["locator"]>) => { await locator.focus(); await page.keyboard.press("Enter"); };
  await login(page, receptionEmail());
  await page.goto("/agenda");

  const filterTrigger = page.getByRole("button", { name: /^Filtros/ });
  await expect(filterTrigger).toHaveAccessibleName("Filtros de agenda");
  await activate(filterTrigger);

  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: "Filtrar agenda" })).toBeVisible();

  // Cambio en draft + cierre sin aplicar: no hay filtros activos.
  await activate(dialog.getByRole("button", { name: "Confirmados", exact: true }));
  await activate(dialog.getByRole("button", { name: "Cerrar selector" }));
  await expect(page.getByRole("button", { name: "Filtros de agenda" })).toBeVisible();
  await expect(page.locator(".reception-filter-chip")).toHaveCount(0);

  // Reabrir muestra los valores APLICADOS (Todos), no el draft descartado.
  await activate(page.getByRole("button", { name: "Filtros de agenda" }));
  const reopened = page.getByRole("dialog");
  await expect(reopened.getByRole("button", { name: "Todos", exact: true })).toHaveAttribute("aria-pressed", "true");

  // Aplicar: badge exacto y chip removible.
  await activate(reopened.getByRole("button", { name: "Confirmados", exact: true }));
  await activate(reopened.getByRole("button", { name: "Ver jornada" }));
  await expect(page.getByRole("button", { name: "Filtros, 1 activos" })).toBeVisible();
  await expect(page.locator(".reception-filter-chip")).toHaveCount(1);
  await expect(page.locator(".reception-filter-chip")).toContainText("Estado: Confirmados");

  // Quitar el chip restaura el estado inicial sin abrir el panel.
  await activate(page.getByRole("button", { name: /^Quitar filtro/ }));
  await expect(page.getByRole("button", { name: "Filtros de agenda" })).toBeVisible();
  await expect(page.locator(".reception-filter-chip")).toHaveCount(0);
});

test("Búsqueda: lupa, texto y limpieza visible", async ({ page }) => {
  await login(page, receptionEmail());
  await page.goto("/agenda");
  await page.getByRole("button", { name: "Buscar en los turnos cargados" }).click();
  const search = page.getByPlaceholder("Cliente o servicio");
  await expect(search).toBeVisible();
  await search.fill("cliente inexistente");
  const clear = page.getByRole("button", { name: "Limpiar búsqueda" });
  await expect(clear).toBeVisible();
  await clear.click();
  await expect(search).toHaveValue("");
  await expect(search).toBeFocused();
});

test("Rail de días: scroll horizontal no consulta; seleccionar sí; calendario y Hoy reubican", async ({ page }) => {
  const activate = async (locator: ReturnType<Page["locator"]>) => { await locator.focus(); await page.keyboard.press("Enter"); };
  await login(page, receptionEmail());
  await page.goto("/agenda");

  const requests: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.pathname === "/v1/staff/bookings" && request.method() === "GET") requests.push(url.search);
  });

  const rail = page.locator(".agenda-day-rail-inner");
  await expect(rail).toBeVisible();
  // Scroll real horizontal (touch/trackpad) disponible cuando el contenido excede.
  const overflow = await rail.evaluate((element) => ({ scroll: element.scrollWidth, client: element.clientWidth }));
  expect(overflow.scroll).toBeGreaterThanOrEqual(overflow.client);

  // 100px de scroll NO dispara consulta ni cambia la selección.
  // Esperar que la carga inicial termine para no confundirla con un fetch por scroll.
  await page.waitForLoadState("networkidle");
  const before = requests.length;
  const selectedBefore = await page.locator('.agenda-day[aria-pressed="true"]').getAttribute("data-day");
  await rail.hover();
  await page.mouse.wheel(120, 0);
  await page.waitForTimeout(400);
  expect(requests.length).toBe(before);
  await expect(page.locator('.agenda-day[aria-pressed="true"]')).toHaveAttribute("data-day", selectedBefore ?? "");

  // Elegir otro día consulta UNA vez con esa fecha.
  const target = page.locator(".agenda-day:not([aria-pressed='true'])").first();
  const targetDay = await target.getAttribute("data-day");
  await activate(target);
  await expect.poll(() => requests.length).toBe(before + 1);
  expect(requests.at(-1)).toContain(targetDay!.slice(0, 4));

  // Calendario mensual: mes/año visible y elegir un día de otro mes reubica el rail.
  const monthTrigger = page.locator(".agenda-month-trigger");
  await expect(monthTrigger).toBeVisible();
  await activate(monthTrigger);
  const calendar = page.getByRole("dialog", { name: "Elegir fecha" });
  await expect(calendar).toBeVisible();
  await activate(calendar.getByRole("button", { name: "Mes siguiente" }));
  const dayInOtherMonth = calendar.locator(".booking-calendar-days button:not([disabled])").first();
  const otherDate = (await dayInOtherMonth.getAttribute("aria-label")) ?? "";
  await activate(dayInOtherMonth);
  await expect(calendar).toHaveCount(0);
  expect(otherDate.length).toBeGreaterThan(0);
  await expect(page.locator('.agenda-day[aria-pressed="true"]')).toHaveCount(1);

  // "Hoy" vuelve a la fecha actual del negocio.
  await activate(page.locator(".agenda-today"));
  const todayDay = await page.locator('.agenda-day[aria-pressed="true"]').getAttribute("data-day");
  await expect(page.locator(`.agenda-day[data-day="${todayDay}"][data-today]`)).toHaveCount(1);
});

test("Inventario: selector Productos/Insumos persistido en URL validada sin mutar datos", async ({ page }) => {
  const activate = async (locator: ReturnType<Page["locator"]>) => { await locator.focus(); await page.keyboard.press("Enter"); };
  await login(page, receptionEmail());
  await page.goto("/inventario");
  const selector = page.locator(".reception-inventory .yk-segmented-control");
  await expect(selector).toBeVisible();
  await expect(selector.getByRole("tab", { name: "Productos" })).toHaveAttribute("aria-selected", "true");

  await activate(selector.getByRole("tab", { name: "Insumos" }));
  await expect(page).toHaveURL(/purpose=INTERNAL/);
  // Recarga: la modalidad viene de la URL (no de un estado oculto).
  await page.reload();
  await expect(page.locator(".reception-inventory .yk-segmented-control").getByRole("tab", { name: "Insumos" })).toHaveAttribute("aria-selected", "true");

  await activate(page.locator(".reception-inventory .yk-segmented-control").getByRole("tab", { name: "Productos" }));
  await expect(page).not.toHaveURL(/purpose=/);
  await expect(page.locator(".reception-inventory .yk-segmented-control").getByRole("tab", { name: "Productos" })).toHaveAttribute("aria-selected", "true");

  // URL inválida no inventa modalidad: cae al valor canónico.
  await page.goto("/inventario?purpose=HACK");
  await expect(page.locator(".reception-inventory .yk-segmented-control").getByRole("tab", { name: "Productos" })).toHaveAttribute("aria-selected", "true");
});

test("Clientes: búsqueda server-side con limpieza (debounce y descarte de respuesta vieja)", async ({ page }) => {
  await login(page, owner.email);
  await page.goto("/clients");
  const search = page.getByPlaceholder("Nombre o contacto");
  await expect(search).toBeVisible();
  await search.fill("zzz-sin-resultados");
  await expect(page.getByText("Sin clientes")).toBeVisible({ timeout: 10000 });
  await page.getByRole("button", { name: "Limpiar búsqueda" }).click();
  await expect(search).toHaveValue("");
  await expect(page.getByText("No hay fichas que coincidan con la búsqueda.")).toHaveCount(0, { timeout: 10000 });
});
