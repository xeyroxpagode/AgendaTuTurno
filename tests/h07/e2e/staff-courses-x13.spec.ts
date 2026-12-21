import { expect, test, type Page } from "@playwright/test";
import { createOwnerContext, cleanupContext } from "../../h01/e2e/helpers";

/**
 * TP36 · REV-O10.01–05 · X13 real en navegador (causa original del timeout:
 * el script consultaba el label "Título" cuando el campo accesible es
 * "Título del curso"). Demuestra CRUD administrativo, persistencia,
 * lifecycle y exclusión pública con el flag apagado.
 */

let ctx: Awaited<ReturnType<typeof createOwnerContext>>;
const title = () => `Curso X13 ${Date.now().toString().slice(-6)}`;
test.setTimeout(120_000);

test.beforeAll(async () => { ctx = await createOwnerContext(); });
test.afterAll(async () => {
  if (!ctx) return;
  await ctx.db.begin(async (tx) => {
    await tx`set local session_replication_role = replica`;
    for (const table of ["courses.course_session_events", "courses.course_sessions", "courses.course_events", "courses.courses"]) {
      try { await tx.unsafe(`delete from ${table} where business_id='${ctx.businessId}'`); } catch { /* ausente */ }
    }
    await tx`delete from system.audit_events where business_id=${ctx.businessId}`;
    await tx`delete from system.operation_attempts where business_id=${ctx.businessId}`;
  });
  await cleanupContext(ctx).catch(() => undefined);
});

async function login(page: Page) {
  await page.goto("/login");
  await page.getByLabel("Correo", { exact: true }).fill(ctx.email);
  await page.getByLabel("Contraseña", { exact: true }).fill(ctx.password);
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();
  await expect(page).toHaveURL(/\/resumen|\/inicio-equipo/, { timeout: 15000 });
}
const activate = async (page: Page, locator: ReturnType<Page["locator"]>) => { await locator.focus(); await page.keyboard.press("Enter"); };

test("X13 Staff: crear borrador, persistir, publicar y permanecer oculto al público", async ({ page }) => {
  await login(page);
  await page.goto("/cursos");
  await expect(page.getByRole("heading", { name: "Cursos", exact: true })).toBeVisible();
  // Aviso de visibilidad pública apagada.
  await expect(page.getByRole("note")).toContainText("visibilidad pública de cursos está deshabilitada");

  // Lista primero + búsqueda + estado.
  await expect(page.getByLabel("Buscar cursos")).toBeVisible();

  const name = title();
  await activate(page, page.getByRole("button", { name: "Crear curso" }));
  const editor = page.getByRole("dialog", { name: "Crear curso" });
  await expect(editor).toBeVisible();
  // Campo accesible real (causa del timeout histórico corregida en el selector).
  const titleField = editor.getByLabel("Título del curso");
  await expect(titleField).toBeVisible();
  await titleField.fill(name);
  await editor.getByLabel("Resumen público").fill("Contenido sintético X13");
  await activate(page, editor.getByRole("button", { name: "Guardar borrador" }));

  // Éxito sólo con persistencia: la fila aparece como Borrador.
  const row = page.locator(".record-row").filter({ hasText: name });
  await expect(row).toBeVisible({ timeout: 10000 });
  await expect(row.getByText("Borrador")).toBeVisible();
  const [created] = await ctx.db`select id from courses.courses where business_id=${ctx.businessId} and title=${name}`;
  expect(created).toBeTruthy();

  // Recarga: el borrador persiste.
  await page.reload();
  await expect(page.locator(".record-row").filter({ hasText: name })).toBeVisible();

  // Publicar administrativamente.
  const persisted = page.locator(".record-row").filter({ hasText: name });
  await activate(page, persisted.getByRole("button", { name: "Publicar" }));
  await expect(persisted.getByText("Publicado")).toBeVisible({ timeout: 10000 });
  const [published] = await ctx.db`select status::text status from courses.courses where id=${created!.id}`;
  expect(published!.status).toBe("PUBLISHED");

  // Público: URL directa sin datos del curso (no muestra el título publicado).
  await page.goto(`/cursos/publicos?businessId=${ctx.businessId}`);
  await expect(page.getByRole("heading", { name: "Cursos no disponibles" })).toBeVisible();
  await expect(page.getByText(name)).toHaveCount(0);

  // Ocupaciones/datos conservados: el curso existe y no se creó venta ni pago.
  const [counts] = await ctx.db`select
    (select count(*)::int from courses.courses where business_id=${ctx.businessId}) courses,
    (select count(*)::int from sales.sales where business_id=${ctx.businessId}) sales`;
  expect(counts!.courses).toBeGreaterThanOrEqual(1);
  expect(counts!.sales).toBe(0);

  // Despublicar conserva el curso (lifecycle reversible, sin borrado).
  await page.goto("/cursos");
  await activate(page, page.locator(".record-row").filter({ hasText: name }).getByRole("button", { name: "Despublicar" }));
  await expect(page.locator(".record-row").filter({ hasText: name }).getByText("Sin publicar")).toBeVisible({ timeout: 10000 });
});
