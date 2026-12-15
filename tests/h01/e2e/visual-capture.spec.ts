import { test, expect, type Page } from "@playwright/test";
import { visualQaCredentials } from "../../support/visual-qa";

const accounts = [
  { role: "Owner", profile: "OWNER" as const },
  { role: "Barber", profile: "BARBER" as const },
  { role: "Reception", profile: "RECEPTIONIST" as const },
];

async function login(page: Page, account: typeof accounts[number]) {
  const { identifier, password } = visualQaCredentials(account.profile);
  await page.goto("/login");
  await page.getByLabel("Correo").fill(identifier);
  await page.getByLabel("Contraseña").fill(password);
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();
  await expect(page).not.toHaveURL(url => url.pathname === "/login");
}

test.describe("Visual Capture - Desktop", () => {
  for (const account of accounts) {
    test(`${account.role} - Main dashboard`, async ({ page }, info) => {
      await login(page, account);
      await page.waitForLoadState("networkidle");
      await page.screenshot({ path: info.outputPath(`${account.role}-dashboard-desktop.png`), fullPage: true });
    });
  }

  test("Owner - Equipo", async ({ page }, info) => {
    await login(page, accounts[0]);
    await page.getByRole("link", { name: "Equipo" }).click();
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: info.outputPath("owner-equipo-desktop.png"), fullPage: true });
  });

  test("Owner - Finanzas", async ({ page }, info) => {
    await login(page, accounts[0]);
    await page.getByRole("link", { name: "Finanzas" }).click();
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: info.outputPath("owner-finanzas-desktop.png"), fullPage: true });
  });

  test("Owner - Inventario", async ({ page }, info) => {
    await login(page, accounts[0]);
    await page.getByRole("link", { name: "Inventario" }).click();
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: info.outputPath("owner-inventario-desktop.png"), fullPage: true });
  });

  test("Barber - Agenda", async ({ page }, info) => {
    await login(page, accounts[1]);
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: info.outputPath("barber-agenda-desktop.png"), fullPage: true });
  });

  test("Barber - Insumos", async ({ page }, info) => {
    await login(page, accounts[1]);
    await page.getByRole("link", { name: "Insumos" }).click();
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: info.outputPath("barber-insumos-desktop.png"), fullPage: true });
  });

  test("Reception - Agenda", async ({ page }, info) => {
    await login(page, accounts[2]);
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: info.outputPath("reception-agenda-desktop.png"), fullPage: true });
  });
});

test.describe("Visual Capture - Mobile (390px)", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  for (const account of accounts) {
    test(`${account.role} - Mobile dashboard`, async ({ page }, info) => {
      await login(page, account);
      await page.waitForLoadState("networkidle");
      await page.screenshot({ path: info.outputPath(`${account.role}-dashboard-mobile.png`), fullPage: true });
    });
  }
});