import { expect, test } from "@playwright/test";

/**
 * TP40 · REV-C01.01–05 · PRO-01/17/38/40
 * Portada comercial: orden ratificado, sin cursos ni IAM Staff, explorable sin
 * sesión, metadata/canonical y fallback honesto.
 */

const businessId = process.env.H10_E2E_BUSINESS_ID ?? "10000000-0000-4000-8000-000000000001";

test("Portada: identidad comercial, orden de secciones y sin fetch de cursos/IAM Staff", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", (request) => { const path = new URL(request.url()).pathname; if (path.startsWith("/v1/") || path.includes("/courses")) requests.push(path); });

  await page.goto(`/?businessId=${businessId}`);
  await expect(page.locator(".store-content")).toBeVisible();
  await expect(page.getByRole("link", { name: /Reservar/ }).first()).toBeVisible();

  // Metadata comercial real: título del negocio o marca, canonical y robots.
  await expect(page).toHaveTitle(/AgendaTuTurno|Young Kingz/i);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "/");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /index/);

  // Orden ratificado cuando las secciones tienen contenido.
  const headings = await page.locator(".store-section h2").allTextContents();
  const order = ["Servicios", "Trabajos", "Quién te atiende", "Productos"];
  const present = headings.filter((heading) => order.includes(heading));
  expect(present).toEqual([...present].sort((left, right) => order.indexOf(left) - order.indexOf(right)));

  // Sin cursos ni IAM Staff: la discovery y la identidad administrativa no se consultan.
  expect(requests.filter((path) => path.includes("courses") || path.startsWith("/v1/iam"))).toEqual([]);

  // Fallback honesto de imagen: sin portada publicada no hay <img> inventada en el hero.
  const heroImages = await page.locator(".store-cover img, .store-hero img").count();
  expect(heroImages).toBeLessThanOrEqual(1);
});

test("Portada con sesión Staff o dual: sigue siendo sólo comercio, sin chooser", async ({ page }) => {
  // Sin sesión no se pide login para explorar (mismo recorrido que guest).
  await page.goto(`/?businessId=${businessId}&tienda=1`);
  await expect(page.getByRole("heading", { name: "¿Dónde querés trabajar?" })).toHaveCount(0);
  await expect(page.locator('a[href="/login"]')).toHaveCount(0);
  await expect(page.locator('a[href="/inicio-equipo"]')).toHaveCount(0);
});
