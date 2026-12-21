import { test, expect, type Page } from "@playwright/test";
import { createClient, type Session } from "@supabase/supabase-js";
import { randomUUID, createHmac, randomInt } from "node:crypto";
import { createOwnerContext, type H01Ctx } from "./helpers";
import { readLocalBrowserAccessToken, mirrorLocalAuthUser, mirrorLocalAuthSession, requireLocalAuthFixture } from "../../support/local-auth-fixture";

const dbUrl = process.env.DATABASE_URL!;
const provider = process.env.SUPABASE_URL!;
const api = process.env.NEXT_PUBLIC_API_URL!;
const port = process.env.E2E_WEB_PORT ?? "3121";
let owner: H01Ctx;
let clientId: string | undefined;
let one: string, two: string, hidden: string;
const title = "RC Uno " + randomUUID().slice(0,8);
test.use({ trace: "off", screenshot: "off", video: "off" });

test.beforeAll(async () => {
  requireLocalAuthFixture(dbUrl, provider);
  if (!new URL(dbUrl).pathname.endsWith("_rc1") || new URL(api).hostname !== "127.0.0.1") throw Error("Local RC1 only");
  owner = await createOwnerContext();
  const { db, businessId, accountId } = owner;
  async function shop(name: string, publish: boolean, existing?: string) {
    const [row] = existing
      ? await db`update business.businesses set display_name=${name} where id=${existing} returning id,public_slug`
      : await db`insert into business.businesses(provisioning_key,display_name,timezone,status)
        values (${randomUUID()},${name},'America/Argentina/Buenos_Aires','ACTIVE') returning id,public_slug`;
    if (publish) {
      const [policy] = await db`insert into business.booking_policy_versions(business_id,version_number,public_booking_enabled,horizon_calendar_dates,min_lead_minutes,start_step_minutes,cancel_cutoff_minutes,reschedule_cutoff_minutes,created_by)
        values (${row!.id},1,true,30,0,30,120,120,${accountId}) returning id`;
      await db`insert into business.booking_policy_states(business_id,current_version_id) values (${row!.id},${policy!.id})`;
    }
    return `http://${row!.public_slug}.localhost:${port}`;
  }
  one = await shop(title, true, businessId);
  two = await shop("RC Dos " + owner.suffix, true);
  hidden = await shop("RC Privado " + owner.suffix, false);
  console.log(one, two, hidden);
});
test.afterAll(async () => {
  if (!owner) return;
  try {
    if (clientId) {
      const { error } = await owner.admin.auth.admin.deleteUser(clientId);
      if (error) throw error;
    }
  } finally { await owner.db.end(); }
});

test("landing, dos tiendas, URL manipulada y navegación", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", {name:"AgendaTuTurno"})).toBeVisible();
  await expect(page.locator("nav")).toHaveCount(0);
  await page.goto(two + "/?businessId=" + owner.businessId);
  await expect(page.getByText("RC Dos " + owner.suffix).first()).toBeVisible();
  await expect(page.getByText(title)).toHaveCount(0);
  await page.goto(one);
  await expect(page.getByText(title).first()).toBeVisible();
  await page.getByRole("navigation",{name:"Navegación de clientes"}).getByRole("link",{name:"Productos"}).click();
  await expect(page).toHaveURL(one + "/productos");
  await page.reload();
  await expect(page.getByText("Productos").first()).toBeVisible();
  await page.goBack();
  await expect(page.getByText(title).first()).toBeVisible();
  for (const path of ["/reserva","/productos","/ingresar"]) {
    expect((await page.goto(one + path))?.status()).toBe(200);
    await expect(page).toHaveURL(one + path);
  }
});
test("inexistente, privado e invitado", async ({page}) => {
  for (const host of [hidden, "http://inexistente-rc1.localhost:"+port]) {
    expect((await page.goto(host))?.status()).toBe(404);
    await expect(page.getByText(title)).toHaveCount(0);
  }
  await page.goto(one + "/staff");
  await expect(page.getByText("Acceso Staff")).toBeVisible();
  await expect(page.locator(".staff-shell")).toHaveCount(0);
});

async function attach(page: Page, url: string, session: Session) {
  await mirrorLocalAuthSession(owner.db, dbUrl, session);
  const value = "base64-" + Buffer.from(JSON.stringify(session)).toString("base64url");
  await page.context().addCookies([{ name:"sb-127-auth-token", value, url }]);
}

test("Owner en su negocio y denegación en otro aun con cookie copiada", async ({page,request}) => {
  await page.goto(one+"/staff");
  await page.getByLabel("Correo", { exact:true }).fill(owner.email);
  await page.getByLabel("Contraseña", { exact:true }).fill(owner.password);
  await page.getByRole("button", {name:"Ingresar",exact:true}).click();
  await expect(page.locator('.staff-shell[data-role="OWNER"]')).toBeVisible();
  const [policy] = await owner.db`delete from business.booking_policy_states where business_id=${owner.businessId} returning current_version_id`;
  try {
    expect((await page.goto(one))?.status()).toBe(404);
    await page.goto(one+"/staff/configuracion");
    await expect(page.locator('.staff-shell[data-role="OWNER"]')).toBeVisible();
  } finally {
    await owner.db`insert into business.booking_policy_states(business_id,current_version_id) values (${owner.businessId},${policy!.current_version_id})`;
  }
  await page.goto(one+"/staff/equipo");
  await expect(page.locator('.staff-shell[data-role="OWNER"]')).toBeVisible();
  await page.reload();
  await expect(page.locator('.staff-shell[data-role="OWNER"]')).toBeVisible();
  const token = await readLocalBrowserAccessToken(page);
  const cookies = await page.context().cookies(one);
  await page.context().addCookies(cookies.map(cookie => ({name:cookie.name,value:cookie.value,url:two})));
  await page.goto(two+"/staff");
  await expect(page.getByText("Acceso restringido")).toBeVisible();
  expect((await request.get(api+"/v1/iam/context",{headers:{origin:two,authorization:"Bearer "+token}})).status()).toBe(403);
  await owner.db`update iam.access_sessions set revoked_at=now(), revoked_reason='PROVIDER_SESSION_ENDED'
    where account_id=${owner.accountId} and business_id=${owner.businessId} and revoked_at is null`;
  await page.goto(one+"/staff");
  await expect(page.getByText("Acceso Staff")).toBeVisible();
  await expect(page.locator(".staff-shell")).toHaveCount(0);
});

function base32(value: string): Buffer {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"; let bits = "";
  for (const char of value.replace(/=+$/g, "").toUpperCase()) bits += alphabet.indexOf(char).toString(2).padStart(5, "0");
  return Buffer.from((bits.match(/.{8}/g) ?? []).map((byte) => Number.parseInt(byte, 2)));
}
function totp(secret: string): string {
  const counter = Buffer.alloc(8); counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  const digest = createHmac("sha1", base32(secret)).update(counter).digest(); const offset = digest.at(-1)! & 0x0f;
  return ((digest.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).toString().padStart(6, "0");
}

test("Client con MFA, cuenta y pedidos sin autoridad Staff", async ({page, request}) => {
  const phone = "+54911" + randomInt(10000000,99999999);
  const email = randomUUID()+"@example.test";
  const password = randomUUID()+"A!";
  const created = await owner.admin.auth.admin.createUser({ phone, email, password, phone_confirm:true, email_confirm:true });
  if (created.error) throw created.error;
  const id = created.data.user.id;
  clientId = id;
  await mirrorLocalAuthUser(owner.db, dbUrl, id, email);
  await owner.db`update auth.users set phone=${phone} where id=${id}`;
  const client = createClient(provider, process.env.SUPABASE_ANON_KEY!);
  const signed = await client.auth.signInWithPassword({phone,password});
  if (signed.error) throw signed.error;
  const post = async (path:string, data:unknown, session:Session) => {
    await mirrorLocalAuthSession(owner.db, dbUrl, session);
    const response = await request.post(api+"/v1/client-auth/"+path, {data, headers:{
      authorization:"Bearer "+session.access_token, origin:one, "x-operation-id":randomUUID()
    }});
    expect(response.status(),path).toBe(200);
    return response.json();
  };
  const profile = await post("bootstrap",{firstName:"Prueba",lastName:"Comercial"},signed.data.session!);
  const factor = await client.auth.mfa.enroll({factorType:"totp"});
  if (factor.error) throw factor.error;
  const verified = await client.auth.mfa.challengeAndVerify({factorId:factor.data.id,code:totp(factor.data.totp.secret)});
  if (verified.error) throw verified.error;
  const session = (await client.auth.getSession()).data.session!;
  const codes = await post("recovery-codes/issue",{expectedRevision:profile.revision},session);
  await post("recovery-codes/ack",{expectedRevision:codes.revision,batchVersion:codes.batchVersion},session);
  await attach(page,one,session);
  await page.goto(one+"/micuenta");
  await expect(page.getByText("Prueba Comercial")).toBeVisible();
  await page.getByRole("link",{name:"Turnos",exact:true}).click();
  await expect(page).toHaveURL(one+"/misreservas");
  await expect(page.getByRole("heading",{name:"Mis turnos",exact:true})).toBeVisible();
  await page.goto(one+"/mispedidos");
  await expect(page.getByRole("heading",{name:"Pedidos",exact:true})).toBeVisible();
  await page.goto(one+"/staff");
  await expect(page.getByText("Acceso restringido")).toBeVisible();
  await expect(page.locator(".staff-shell")).toHaveCount(0);
});
