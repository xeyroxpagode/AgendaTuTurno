import { expect, test, type Page } from "@playwright/test";
import { createOwnerContext, cleanupContext, type H01Ctx } from "./helpers";

/**
 * TP39 · REV-R01.01/04 · La jornada de Reception ofrece Lista Y Grilla sobre
 * el mismo dataset; el walk-in queda en el selector unificado y no como botón
 * redundante del root.
 */

let owner: H01Ctx;
const password = crypto.randomUUID() + "Aa1!";
const receptionEmail = () => `reception-tp39-${owner.suffix}@example.com`;

test.beforeAll(async () => {
  owner = await createOwnerContext();
  const created = await owner.admin.auth.admin.createUser({ email: receptionEmail(), password, email_confirm: true });
  if (created.error) throw created.error;
  const [person] = await owner.db`insert into iam.persons(first_name,last_name) values ('Rece','Pción') returning id`;
  const [staff] = await owner.db`insert into team.staff_members(business_id,person_id,employment_status,access_status) values (${owner.businessId},${person.id},'ACTIVE','ACTIVE') returning id`;
  const [account] = await owner.db`insert into iam.user_accounts(person_id,auth_user_id,verified_email,status) values (${person.id},${created.data.user.id},${receptionEmail()},'ACTIVE') returning id`;
  await owner.db`insert into iam.account_security_states(account_id) values (${account.id})`;
  await owner.db`insert into team.staff_relationship_periods(business_id,staff_member_id) values (${owner.businessId},${staff.id})`;
  await owner.db`insert into iam.staff_role_states(business_id,staff_member_id) values (${owner.businessId},${staff.id})`;
  await owner.db`insert into iam.role_assignments(business_id,staff_member_id,role,effective_at,assigned_by_account_id) values (${owner.businessId},${staff.id},'RECEPTIONIST',now(),${owner.accountId})`;
  owner.authUserIds.push(created.data.user.id);
});
test.afterAll(async () => { if (owner) await cleanupContext(owner); });

async function login(page: Page) {
  await page.goto("/login");
  await page.getByLabel("Correo", { exact: true }).fill(receptionEmail());
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();
  await expect(page).toHaveURL(/\/inicio-equipo|\/agenda/, { timeout: 15000 });
}

test("Reception: Lista y Grilla disponibles; walk-in en el turno unificado", async ({ page }) => {
  await login(page);
  await page.goto("/agenda");
  const toggle = page.getByRole("tablist", { name: "Vista de la agenda" });
  await expect(toggle).toBeVisible();
  await expect(toggle.getByRole("tab", { name: "Lista" })).toHaveAttribute("aria-selected", "true");

  await page.getByRole("tab", { name: "Grilla" }).click({ force: true });
  await expect(page.getByTestId("agenda-grid")).toBeVisible();
  await page.getByRole("tab", { name: "Lista" }).click({ force: true });
  await expect(page.getByTestId("agenda-grid")).toHaveCount(0);

  // El selector unificado reemplaza el botón redundante "Atención sin turno".
  await expect(page.getByRole("link", { name: "Atención sin turno" })).toHaveCount(0);
});
