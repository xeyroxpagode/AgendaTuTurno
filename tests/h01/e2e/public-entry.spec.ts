import { expect, test } from "@playwright/test";

/**
 * Entradas públicas: landing general y enlace individual por barbería.
 * Precondición: Web y API locales activos y al menos una barbería pública con
 * slug en la base QA. La ausencia de fixture es un fallo de precondición, no
 * un SKIP: sin datos la prueba no puede afirmar el comportamiento.
 */
const apiUrl = process.env.API_URL ?? "http://127.0.0.1:4100";

test.describe("entradas públicas", () => {
  test("la raíz no abre una barbería automáticamente", async ({ page }) => {
    await page.goto("/");
    expect(new URL(page.url()).pathname).toBe("/");
    await expect(page.getByRole("heading", { name: /Reservá tu próximo turno/i })).toBeVisible();
  });

  test("el enlace individual abre la barbería correcta y conserva contexto", async ({ page, request }) => {
    const response = await request.get(`${apiUrl}/v1/public/booking-businesses`);
    expect(response.ok()).toBeTruthy();
    const { businesses } = await response.json() as { businesses: { id: string; name: string; slug?: string }[] };
    const business = businesses.find((entry) => entry.slug);
    expect(business, "precondición: debe existir una barbería pública con slug").toBeTruthy();

    await page.goto(`/barberias/${business!.slug}`);
    await expect(page.getByText(business!.name).first()).toBeVisible();
    expect(new URL(page.url()).hostname).toBe(business!.slug + ".localhost");
    const reservar = page.locator('a[href="/reserva"]').first();
    await expect(reservar).toHaveCount(1);
    const responseBooking = await page.goto(new URL("/reserva", page.url()).href);
    expect(responseBooking?.status()).toBe(200);
    expect(new URL(page.url()).hostname).toBe(business!.slug + ".localhost");
  });

  test("slug desconocido o malformado devuelve 404 neutro", async ({ page }) => {
    for (const slug of ["no-existe-esta-barberia", "Mi Slug!"]) {
      const response = await page.goto(`/barberias/${encodeURIComponent(slug)}`);
      expect(response?.status()).toBe(404);
    }
  });
});
