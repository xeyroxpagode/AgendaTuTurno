import { test, expect } from "@playwright/test";

const accounts = [
  { role: "Owner", email: "owner@youngkingz.local", password: "YoungKingZ-Owner-2026!" },
  { role: "Barber", email: "barber@youngkingz.local", password: "YoungKingZ-Barber-2026!" },
  { role: "Reception", email: "receptionist@youngkingz.local", password: "YoungKingZ-Reception-2026!" },
];

async function login(page, account) {
  await page.goto("/login");
  await page.getByLabel("Correo").fill(account.email);
  await page.getByLabel("Contraseña").fill(account.password);
  await page.getByRole("button", { name: "Ingresar" }).click();
  await page.waitForLoadState("networkidle");
}

test.describe("Visual Capture - Desktop", () => {
  for (const account of accounts) {
    test(`${account.role} - Main dashboard`, async ({ page }) => {
      await login(page, account);
      await page.waitForLoadState("networkidle");
      await page.screenshot({ path: `docs/evidence/visual/${account.role}-dashboard-desktop.png`, fullPage: true });
    });
  }

  test("Owner - Equipo", async ({ page }) => {
    await login(page, accounts[0]);
    await page.getByRole("link", { name: "Equipo" }).click();
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: "docs/evidence/visual/owner-equipo-desktop.png", fullPage: true });
  });

  test("Owner - Finanzas", async ({ page }) => {
    await login(page, accounts[0]);
    await page.getByRole("link", { name: "Finanzas" }).click();
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: "docs/evidence/visual/owner-finanzas-desktop.png", fullPage: true });
  });

  test("Owner - Inventario", async ({ page }) => {
    await login(page, accounts[0]);
    await page.getByRole("link", { name: "Inventario" }).click();
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: "docs/evidence/visual/owner-inventario-desktop.png", fullPage: true });
  });

  test("Barber - Agenda", async ({ page }) => {
    await login(page, accounts[1]);
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: "docs/evidence/visual/barber-agenda-desktop.png", fullPage: true });
  });

  test("Barber - Insumos", async ({ page }) => {
    await login(page, accounts[1]);
    await page.getByRole("link", { name: "Insumos" }).click();
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: "docs/evidence/visual/barber-insumos-desktop.png", fullPage: true });
  });

  test("Reception - Agenda", async ({ page }) => {
    await login(page, accounts[2]);
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: "docs/evidence/visual/reception-agenda-desktop.png", fullPage: true });
  });
});

test.describe("Visual Capture - Mobile (390px)", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  for (const account of accounts) {
    test(`${account.role} - Mobile dashboard`, async ({ page }) => {
      await login(page, account);
      await page.waitForLoadState("networkidle");
      await page.screenshot({ path: `docs/evidence/visual/${account.role}-dashboard-mobile.png`, fullPage: true });
    });
  }
});