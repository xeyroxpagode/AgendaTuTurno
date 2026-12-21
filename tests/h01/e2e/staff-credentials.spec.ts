import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { createClient, type Session } from "@supabase/supabase-js";
import { cleanupContext, createOwnerContext } from "./helpers";

const api = new URL(process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:4100");
const supabase = new URL(process.env.SUPABASE_URL ?? "http://127.0.0.1:55321");
const db = new URL(process.env.DATABASE_URL ?? "postgresql://postgres:postgres@127.0.0.1:55322/postgres");
// El SMTP local de captura corre en el puerto de supabase/config.toml (55324 en este entorno).
const mailpit = new URL(process.env.MAILPIT_URL ?? "http://127.0.0.1:55324");
const isLocal = (url: URL) => ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname);

test.use({ trace: "off", screenshot: "off", video: "off" });
test.beforeAll(() => {
  if (![api, supabase, db].every(isLocal)) throw new Error("Las pruebas de credenciales requieren servicios locales.");
});

function auth() {
  return createClient(supabase.href, process.env.SUPABASE_ANON_KEY ?? "", { auth: { autoRefreshToken: false, persistSession: false } }).auth;
}

async function login(email: string, password: string): Promise<Session> {
  const result = await auth().signInWithPassword({ email, password });
  if (result.error) throw new Error(`Falló el login QA (${result.error.code ?? "Auth"}).`);
  return result.data.session;
}

async function browserLogin(page: Page, email: string, password: string): Promise<Session> {
  await page.goto("/login");
  await page.getByLabel("Correo", { exact: true }).fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  const signed = page.waitForResponse((response) => new URL(response.url()).pathname === "/auth/v1/token" && response.request().method() === "POST");
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();
  const response = await signed;
  expect(response.status()).toBe(200);
  await expect(page).toHaveURL(/\/resumen(?:\?|$)/);
  const cookies = await page.context().cookies(page.url());
  const chunks = cookies.filter(({ name }) => /^sb-.+-auth-token(?:\.\d+)?$/.test(name))
    .sort((left, right) => left.name.localeCompare(right.name, undefined, { numeric: true }));
  const encoded = chunks.map(({ value }) => value).join("");
  if (!encoded.startsWith("base64-")) throw new Error("No se encontró la sesión SSR QA después del login.");
  return JSON.parse(Buffer.from(encoded.slice("base64-".length), "base64url").toString("utf8")) as Session;
}

function iam(session: Session, path = "/v1/iam/context", body?: object) {
  return fetch(new URL(path, api), {
    ...(body ? { method: "POST", body: JSON.stringify(body) } : {}),
    headers: { authorization: `Bearer ${session.access_token}`, ...(body ? { "content-type": "application/json" } : {}) },
  });
}

async function expectRevoked(session: Session) {
  expect((await iam(session)).status).toBe(401);
  const result = await auth().refreshSession({ refresh_token: session.refresh_token });
  expect(Boolean(result.error)).toBe(true);
}

async function recoveryMail(email: string) {
  const search = new URL("/api/v1/search", mailpit);
  search.searchParams.set("query", `to:${email}`);
  let message: { ID: string } | undefined;
  await expect.poll(async () => {
    const result = await fetch(search);
    if (!result.ok) return false;
    const items = await result.json() as { messages: { ID: string }[] };
    message = items.messages[0];
    return Boolean(message);
  }).toBe(true);
  const url = new URL(`/api/v1/message/${message!.ID}`, mailpit);
  const { HTML } = await fetch(url).then((response) => response.json()) as { HTML: string };
  const href = /href="(https?:[^"]+)"/.exec(HTML)?.[1];
  if (!href) throw new Error("Mailpit no contiene un enlace de recuperación.");
  const link = new URL(href.replaceAll("&amp;", "&"));
  if (!isLocal(link) || link.pathname !== "/auth/v1/verify") throw new Error("El enlace de recuperación QA debe ser local.");
  return { link, url };
}

test("Staff recupera por Mailpit, bloquea sesiones previas y vuelve a entrar", async ({ browser, page, baseURL }) => {
  test.setTimeout(90_000);
  const account = await createOwnerContext();
  const unrelated = await createOwnerContext();
  const recoveryContext = await browser.newContext({ baseURL });
  let mail: Awaited<ReturnType<typeof recoveryMail>> | undefined;
  try {
    const password = randomUUID();
    const updated = randomUUID();
    const otherPassword = randomUUID();
    expect((await account.admin.auth.admin.updateUserById(account.authUserId, { password })).error).toBeNull();
    expect((await unrelated.admin.auth.admin.updateUserById(unrelated.authUserId, { password: otherPassword })).error).toBeNull();

    const oldBrowser = await browserLogin(page, account.email, password);
    const unseen = await login(account.email, password);
    const other = await login(unrelated.email, otherPassword);
    expect((await iam(oldBrowser)).status).toBe(200);
    expect((await iam(other)).status).toBe(200);

    const recovery = await recoveryContext.newPage();
    await recovery.goto(new URL("/recover", page.url()).href);
    await recovery.getByLabel("Correo", { exact: true }).fill(account.email);
    await recovery.route("**/v1/iam/password-recovery", (route) => route.abort());
    await recovery.getByRole("button", { name: "Enviar instrucciones" }).click();
    await expect(recovery.getByText("No pudimos enviar la solicitud.", { exact: false })).toBeVisible();
    await recovery.unroute("**/v1/iam/password-recovery");
    const accepted = recovery.waitForResponse((response) => new URL(response.url()).pathname === "/v1/iam/password-recovery");
    await recovery.getByRole("button", { name: "Enviar instrucciones" }).click();
    await expect(recovery.getByText("Si el correo corresponde a una cuenta, recibirás instrucciones.")).toBeVisible();
    const unknown = await fetch(new URL("/v1/iam/password-recovery", api), {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: `${randomUUID()}@example.test` }),
    });
    expect(unknown.status).toBe((await accepted).status());
    expect(await unknown.json()).toEqual(await (await accepted).json());

    mail = await recoveryMail(account.email);
    try { await recovery.goto(mail.link.href); }
    catch { throw new Error("No se pudo abrir el enlace de recuperación QA."); }
    await expect(recovery.getByLabel("Contraseña nueva")).toBeVisible();
    expect(Boolean(new URL(recovery.url()).hash)).toBe(false);
    await recovery.getByLabel("Contraseña nueva").fill(password);
    await recovery.getByRole("button", { name: "Actualizar contraseña" }).click();
    await expect(recovery.getByText("Elegí una contraseña diferente de la anterior.")).toBeVisible();
    await recovery.getByLabel("Contraseña nueva").fill(updated);
    await recovery.getByRole("button", { name: "Actualizar contraseña" }).click();
    await expect(recovery.getByText("Ingresá de nuevo con tu contraseña nueva.")).toBeVisible();

    await expectRevoked(oldBrowser);
    await expectRevoked(unseen);
    expect((await iam(other)).status).toBe(200);
    const current = await browserLogin(recovery, account.email, updated);
    const history = await iam(current, "/v1/iam/access-sessions?view=HISTORY");
    expect(history.status).toBe(200);
    expect(await history.json()).toMatchObject({ items: [{ revokedReason: "PROVIDER_SESSION_ENDED" }] });
  } finally {
    await recoveryContext.close();
    if (mail) await fetch(mail.url, { method: "DELETE" });
    await cleanupContext(account);
    await cleanupContext(unrelated);
  }
});

test("Staff cambia contraseña desde Mi cuenta y conserva la misma sesión", async ({ page }) => {
  const account = await createOwnerContext();
  try {
    const password = randomUUID();
    const updated = randomUUID();
    expect((await account.admin.auth.admin.updateUserById(account.authUserId, { password })).error).toBeNull();
    const current = await browserLogin(page, account.email, password);
    const other = await login(account.email, password);
    expect((await iam(other)).status).toBe(200);
    await page.goto("/account");
    await page.getByRole("button", { name: "Acceso y seguridad" }).click();
    await page.getByLabel("Contraseña actual", { exact: true }).fill(randomUUID());
    await page.getByLabel("Contraseña nueva", { exact: true }).fill(updated);
    await page.getByLabel("Confirmar contraseña", { exact: true }).fill(updated);
    await page.getByRole("button", { name: "Actualizar contraseña" }).click();
    await expect(page.getByText("La contraseña actual no es válida.")).toBeVisible();
    expect((await iam(other)).status).toBe(200);
    await page.getByLabel("Contraseña actual", { exact: true }).fill(password);
    await page.getByRole("button", { name: "Actualizar contraseña" }).click();
    await expect(page.getByText("Contraseña actualizada. Las demás sesiones fueron cerradas.")).toBeVisible();
    expect((await iam(current)).status).toBe(200);
    const continued = await auth().refreshSession({ refresh_token: current.refresh_token });
    expect(Boolean(continued.error)).toBe(false);
    await expectRevoked(other);
  } finally {
    await cleanupContext(account);
  }
});

test("Staff conserva el corte de sesión después de refresh y revoca el ámbito desde el servidor", async () => {
  const account = await createOwnerContext();
  try {
    const password = randomUUID();
    expect((await account.admin.auth.admin.updateUserById(account.authUserId, { password })).error).toBeNull();
    const previous = await login(account.email, password);
    expect((await iam(previous)).status).toBe(200);
    await account.db`update iam.account_security_states set sessions_valid_after=now() where account_id=${account.accountId}`;
    const refreshed = await auth().refreshSession({ refresh_token: previous.refresh_token });
    if (refreshed.error) throw new Error("El fixture debe poder renovar una sesión anterior en el proveedor.");
    const denied = await iam(refreshed.data.session!);
    expect(denied.status).toBe(401);
    expect(await denied.json()).toMatchObject({ error: { code: "SESSION_REVOKED" } });

    const current = await login(account.email, password);
    const unseen = await login(account.email, password);
    expect((await iam(current)).status).toBe(200);
    const terminated = await iam(current, "/v1/iam/access-sessions/terminate", { scope: "OTHERS" });
    expect(terminated.status).toBe(200);
    await expectRevoked(unseen);
    expect((await iam(current)).status).toBe(200);
  } finally {
    await cleanupContext(account);
  }
});
