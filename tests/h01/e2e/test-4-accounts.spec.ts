import { test, expect } from "@playwright/test";

const accounts = [
  { role: "Owner", email: "owner@youngkingz.local", password: "YoungKingZ-Owner-2026!" },
  { role: "Barber", email: "barber@youngkingz.local", password: "YoungKingZ-Barber-2026!" },
  { role: "Reception", email: "receptionist@youngkingz.local", password: "YoungKingZ-Reception-2026!" },
  { role: "Client", phone: "+5491155550001", password: "YoungKingZ-Client-2026!" },
];

test.describe("4 QA Accounts - Login & Navigation", () => {
  for (const account of accounts) {
    test(`${account.role} login and navigation`, async ({ page }) => {
      if (account.role === "Client") {
        // Client uses /cliente/ingresar with phone
        await page.goto("/cliente/ingresar");
        await page.getByLabel("Teléfono").fill(account.phone);
        await page.getByLabel("Contraseña", { exact: true }).fill(account.password);
        await page.getByRole("button", { name: "Ingresar" }).click();
        await expect(page).toHaveURL(/\/cliente\/verificar/);
        await page.screenshot({ path: `docs/evidence/client-${account.role}-login.png`, fullPage: true });
      } else {
        // Staff uses /login with email
        await page.goto("/login");
        await page.getByLabel("Correo").fill(account.email);
        await page.getByLabel("Contraseña", { exact: true }).fill(account.password);
        await page.getByRole("button", { name: "Ingresar" }).click();
        
        if (account.role === "Owner") {
          await expect(page).toHaveURL(/\/resumen/);
        } else if (account.role === "Barber") {
          await expect(page).toHaveURL(/\/agenda/);
        } else if (account.role === "Reception") {
          await expect(page).toHaveURL(/\/agenda/);
          // Reception uses bottom nav - skip "Mi cuenta" click for now
        }
        
        await page.screenshot({ path: `docs/evidence/staff-${account.role}-login.png`, fullPage: true });
        
        // Test navigation (skip Reception - uses bottom nav)
        if (account.role !== "Reception") {
          // IA ratificada: cuenta y perfil viven en "Más".
          await page.getByRole("link", { name: "Más" }).first().click();
          await page.getByRole("link", { name: /Mi (cuenta|perfil)/ }).first().click();
          await expect(page.getByRole("heading", { name: "Mi cuenta" })).toBeVisible();
          await page.screenshot({ path: `docs/evidence/staff-${account.role}-account.png`, fullPage: true });
        }
      }
    });
  }
});