import { test, expect } from "@playwright/test";
import { mirrorLocalAuthUser } from "../../support/local-auth-fixture";
import { createOwnerContext, cleanupContext, type H01Ctx } from "./helpers";

let owner: H01Ctx;
const password = crypto.randomUUID() + "Aa1!";
const receptionEmail = () => `reception-tp39-${owner.suffix}@example.com`;

test.use({ trace: "off" });

test.beforeAll(async () => {
  owner = await createOwnerContext();
  const created = await owner.admin.auth.admin.createUser({ email: receptionEmail(), password, email_confirm: true });
  if (created.error) throw created.error;
  await mirrorLocalAuthUser(owner.db, process.env.DATABASE_URL!, created.data.user.id, receptionEmail());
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



test("Reception login opens the Staff agenda", async ({ page }, info) => {
  const [shop] = await owner.db`select public_slug from business.businesses where id=${owner.businessId}`;
  const origin = `http://${shop!.public_slug}.localhost:${process.env.E2E_WEB_PORT ?? 3100}`;
  await page.goto(origin + "/staff");
  await page.getByLabel("Correo", { exact: true }).fill(receptionEmail());
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();
  await expect(page).toHaveURL(url => url.origin === origin && url.pathname === "/staff/agenda");
  const agenda = page.getByRole("region", { name: "Agenda", exact: true });
  await expect(agenda).toBeVisible();
  await expect(agenda.getByRole("heading", { level: 1, name: "Hoy", exact: true })).toBeVisible();
  await expect(agenda.getByRole("button", { name: "Nuevo turno", exact: true })).toBeEnabled();
  await expect(page.locator('.staff-shell[data-role="RECEPTIONIST"]')).toBeVisible();
  await page.screenshot({ path: info.outputPath("reception-login-landing.png"), fullPage: true });
});
