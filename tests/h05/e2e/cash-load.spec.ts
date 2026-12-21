import { expect, test } from "@playwright/test";
import { assertG01Database, createG01Context, g01Api, mirrorBrowserSession, openG01Cash } from "../../h06/g01/runtime";

test("PF04/PF12 · Caja carga las colas en paralelo sin consultas por estado", async ({ browser, page }, info) => {
  await assertG01Database();
  const owner = await createG01Context("OWNER");
  const reception = await createG01Context("RECEPTIONIST", owner.businessId);
  try {
    await openG01Cash(owner);
    await page.goto("/login");
    await page.getByLabel("Correo", { exact: true }).fill(reception.email);
    await page.getByLabel("Contraseña", { exact: true }).fill(reception.password);
    const signed = page.waitForResponse((response) => new URL(response.url()).pathname.endsWith("/auth/v1/token") && response.request().method() === "POST");
    await page.getByRole("button", { name: "Ingresar", exact: true }).click();
    expect((await signed).status()).toBe(200);
    await mirrorBrowserSession(page, reception.db);
    const context = await browser.newContext({ baseURL: info.project.use.baseURL, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, storageState: await page.context().storageState() });
    try {
      const probe = await context.newPage();
      const calls: Array<{ path: string; queue: string | null; status: number }> = [];
      probe.on("response", (response) => {
        const url = new URL(response.url());
        if (url.origin === g01Api && response.request().method() === "GET" && url.pathname.startsWith("/v1/")) {
          calls.push({ path: url.pathname.replace(/[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}/gi, ":id"), queue: url.searchParams.get("queue"), status: response.status() });
        }
      });
      const samples = [];
      for (const mode of ["cold", "warm"]) {
        calls.length = 0;
        if (mode === "cold") await probe.goto("/caja");
        else await probe.reload();
        await expect(probe.getByRole("heading", { name: "Caja", exact: true })).toBeVisible();
        await expect(probe.getByText("Caja abierta", { exact: true })).toBeVisible();
        await expect(probe.getByText("Sin ventas pendientes de cobro.", { exact: true })).toBeVisible();
        await expect(probe.getByRole("heading", { name: /Pendientes de cobrar/ })).toBeVisible();
        expect(calls.filter(({ path }) => path === "/v1/sales")).toEqual([{ path: "/v1/sales", queue: "COLLECTION", status: 200 }]);
        expect(calls.filter(({ path }) => path === "/v1/checkout")).toEqual([{ path: "/v1/checkout", queue: "FOLLOW_UP", status: 200 }]);
        expect(calls.filter(({ path }) => path.startsWith("/v1/attendance/"))).toEqual([]);
        const initial = [...calls];
        const start = await probe.evaluate(() => performance.now());
        await probe.getByRole("button", { name: "Nueva venta", exact: true }).click();
        await expect(probe.getByRole("dialog", { name: "Nueva venta", exact: true })).toBeVisible();
        const timing = await probe.evaluate((interactionStart) => {
          const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming;
          return { ttfbMs: navigation.responseStart - navigation.startTime, domContentLoadedMs: navigation.domContentLoadedEventEnd,
            interactionToVisibleMs: performance.now() - interactionStart };
        }, start);
        samples.push({ mode, ...timing, initial });
      }
      await info.attach("caja-network-and-interaction", { body: JSON.stringify(samples), contentType: "application/json" });
    } finally { await context.close(); }
  } finally { await Promise.all([owner.db.end(), reception.db.end()]); }
});
