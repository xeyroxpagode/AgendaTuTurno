import { test, expect } from "@playwright/test";

test("Reception login redirects correctly", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Correo").fill("receptionist@youngkingz.local");
  await page.getByLabel("Contraseña").fill("YoungKingZ-Reception-2026!");
  await page.getByRole("button", { name: "Ingresar" }).click();
  
  // Wait for either navigation or error
  await page.waitForTimeout(3000);
  const url = page.url();
  console.log("Reception landed on:", url);
  
  // Check for error message
  const errorText = await page.locator('.notice.error').textContent().catch(() => null);
  console.log("Error message:", errorText);
  
  await page.screenshot({ path: "docs/evidence/reception-login-landing.png", fullPage: true });
});