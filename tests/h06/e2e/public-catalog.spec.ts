import { expect, test } from "@playwright/test";
import { createHash, createHmac, randomInt, randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";
import { createOwnerContext, signIn } from "../../h01/e2e/helpers";

function totp(secret: string): string {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const bits = [...secret].map((char) => alphabet.indexOf(char).toString(2).padStart(5, "0")).join("");
  const key = Buffer.from((bits.match(/.{8}/g) ?? []).map((byte) => Number.parseInt(byte, 2)));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  const hash = createHmac("sha1", key).update(counter).digest();
  return ((hash.readUInt32BE(hash.at(-1)! & 0x0f) & 0x7fffffff) % 1_000_000).toString().padStart(6, "0");
}

/**
 * T087 · QA visual de los tres recorridos (Cliente, Recepción, Owner).
 * Catálogo público sin sesión: éxito, vacío, error de red y sin contexto se
 * prueban por separado; un error no puede aceptarse como equivalente del éxito.
 * Los recorridos Staff se cubren en G01 con credenciales QA.
 */
test.describe("catálogo público de productos", () => {
  let stocked: string;
  let empty: string;
  const contexts: Awaited<ReturnType<typeof createOwnerContext>>[] = [];
  const sku = "H06-CATALOGO";
  const productName = `Artículo ${sku}`;
  const objects: string[] = [];
  const badBusiness = randomUUID();

  test.beforeAll(async () => {
    const target = new URL(process.env.DATABASE_URL ?? "");
    if (target.hostname !== "127.0.0.1" || !target.pathname.startsWith("/youngkingz_h06_")
        || new URL(process.env.SUPABASE_URL ?? "").hostname !== "127.0.0.1") {
      throw new Error("DB y Storage QA local requeridos");
    }
    for (const name of ["Alameda Catálogo QA", "Barrio Catálogo QA"]) {
      const actor = await createOwnerContext();
      contexts.push(actor);
      await actor.db`update business.businesses set display_name=${name} where id=${actor.businessId}`;
      const [policy] = await actor.db`insert into business.booking_policy_versions (
        business_id, version_number, public_booking_enabled, horizon_calendar_dates, min_lead_minutes,
        start_step_minutes, cancel_cutoff_minutes, reschedule_cutoff_minutes, created_by
      ) values (${actor.businessId}, 1, true, 30, 0, 30, 120, 120, ${actor.accountId}) returning id`;
      await actor.db`insert into business.booking_policy_states (business_id, current_version_id)
        values (${actor.businessId}, ${policy!.id})`;
    }
    const owner = contexts[0]!;
    stocked = owner.businessId;
    empty = contexts[1]!.businessId;
    const token = await signIn(owner.email, owner.password);
    const api = async (path: string, payload: unknown, method: "POST" | "PATCH" = "POST") => {
      const result = await fetch(`http://127.0.0.1:${process.env.E2E_API_PORT ?? "4100"}${path}`, {
        method, headers: { authorization: `Bearer ${token}`, "content-type": "application/json", "x-operation-id": randomUUID() },
        body: JSON.stringify(payload),
      });
      expect(result.status, path).toBe(200);
      return await result.json();
    };
    const { data: item } = await api("/v1/inventory/items", { sku, name: productName, use: "SALE", priceMinor: 755000, costMinor: 230000 });
    const { data: location } = await api("/v1/inventory/locations", { name: "Ubicación privada QA" });
    await api("/v1/inventory/movements", {
      kind: "OPENING", lines: [{ sku, locationId: location.id, purpose: "SALE", quantity: 11 }],
      effectiveAt: new Date().toISOString(), reason: "Stock QA de catálogo",
    });
    const png = await sharp({ create: { width: 32, height: 32, channels: 3, background: "#8f6047" } }).png().toBuffer();
    const asset = await api("/v1/media/assets", {
      kind: "SKU", mimeType: "image/png", bytes: png.length, width: 32, height: 32,
      checksumSha256: createHash("sha256").update(png).digest("hex"),
    });
    const signed = await api(`/v1/media/assets/${asset.id}/upload-intent`, {});
    objects.push(signed.path);
    const uploaded = await owner.admin.storage.from("media").uploadToSignedUrl(signed.path, signed.token, png, { contentType: "image/png" });
    expect(uploaded.error).toBeNull();
    const finalized = await api(`/v1/media/assets/${asset.id}/finalize`, {});
    expect(finalized.status).toBe("READY");
    objects.push(String(finalized.derivedKey));
    const { data: edited } = await api(`/v1/inventory/items/${item.id}`, {
      expectedRevision: item.revision, name: productName, description: "Pomada de fijación media",
      category: "Peinado", use: "SALE", priceMinor: 755000, costMinor: 230000, imageUrl: null, imageAssetId: String(asset.id),
    }, "PATCH");
    await api(`/v1/inventory/items/${item.id}/publish`, { expectedRevision: edited.revision, published: true });
  });

  test.afterAll(async () => {
    if (objects.length) {
      const result = await contexts[0]!.admin.storage.from("media").remove(objects);
      expect(result.error).toBeNull();
    }
    for (const context of contexts) {
      await context.db`delete from business.booking_policy_states where business_id=${context.businessId}`;
      await context.admin.auth.admin.deleteUser(context.authUserId);
      await context.db.end();
    }
  });

  test("carga exitosa sin exponer stock ni ubicación", async ({ page }) => {
    const data = page.waitForResponse((response) => new URL(response.url()).pathname === `/v1/public/businesses/${stocked}/products`);
    await page.goto(`/productos?businessId=${stocked}`);
    await expect(page.getByRole("heading", { name: "Productos", exact: true })).toBeVisible();
    const response = await data;
    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual({ data: { nextCursor: null, items: [{
      sku, name: productName, description: "Pomada de fijación media", category: "Peinado",
      priceMinor: 755000, currency: "ARS", availability: "AVAILABLE", variants: [],
      imageUrl: expect.stringContaining("/object/sign/media/"),
    }] } });
    const product = page.getByRole("link", { name: new RegExp(productName) });
    await expect(product).toContainText("7.550");
    await expect.poll(() => product.locator("img").evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  });

  test("sin productos publicados muestra un estado vacío honesto", async ({ page }) => {
    const data = page.waitForResponse((response) => new URL(response.url()).pathname === `/v1/public/businesses/${empty}/products`);
    await page.goto(`/productos?businessId=${empty}`);
    await expect(page.getByRole("heading", { name: "Productos", exact: true })).toBeVisible();
    await expect(page.getByText("No hay productos publicados")).toBeVisible({ timeout: 20_000 });
    const response = await data;
    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual({ data: { items: [], nextCursor: null } });
  });

  test("un error de red se informa como error, no como vacío", async ({ page }) => {
    await page.route(`**/v1/public/businesses/${stocked}/products`, (route) => route.abort("failed"));
    await page.goto(`/productos?businessId=${stocked}`);
    await expect(page.getByRole("alert").getByText("No pudimos consultar el catálogo de esta barbería.")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("No hay productos publicados")).toHaveCount(0);
  });

  test("un negocio inexistente devuelve 404 y no muestra el estado de catálogo vacío", async ({ page }) => {
    const data = page.waitForResponse((response) => new URL(response.url()).pathname === `/v1/public/businesses/${badBusiness}/products`);
    await page.goto(`/productos?businessId=${badBusiness}`);
    const response = await data;
    expect(response.status()).toBe(404);
    expect((await response.json()).error.code).toBe("NOT_FOUND");
    await expect(page.getByRole("alert").getByText("No pudimos consultar el catálogo de esta barbería.")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("No hay productos publicados")).toHaveCount(0);
  });

  test("sin contexto ofrece elegir barbería", async ({ page }) => {
    await page.goto("/productos");
    await expect(page.getByRole("heading", { name: "Productos", exact: true })).toBeVisible();
    const selector = page.getByRole("combobox", { name: "Elegí una barbería", exact: true });
    await expect(selector).toBeVisible();
    await expect(selector.getByRole("option", { name: "Alameda Catálogo QA", exact: true })).toHaveAttribute("value", stocked);
    await selector.selectOption(stocked);
    await page.getByRole("button", { name: "Continuar", exact: true }).click();
    await expect(page.getByRole("link", { name: new RegExp(productName) })).toBeVisible();
  });

  test("la entrada de la barbería abre el storefront y el cambio pide una selección", async ({ page }) => {
    await page.goto(`/?businessId=${stocked}`);
    await expect(page.getByRole("heading", { name: "Alameda Catálogo QA", exact: true })).toBeVisible();
    for (const section of ["Servicios", "Trabajos", "Quién te atiende", "Productos"]) {
      await expect(page.getByRole("heading", { name: section, exact: true })).toBeVisible();
    }
    await expect(page.getByRole("combobox", { name: "Elegí una barbería" })).toHaveCount(0);
    await page.getByRole("link", { name: "Cambiar barbería", exact: true }).click();
    const selector = page.getByRole("combobox", { name: "Elegí una barbería", exact: true });
    await expect(selector).toHaveValue("");
    await expect(selector.getByRole("option", { name: "Alameda Catálogo QA", exact: true })).toHaveAttribute("value", stocked);
  });

  test("reconcilia un pedido Guest después de perder la respuesta y recargar", async ({ page }) => {
    const { db } = contexts[0]!;
    let operationId = "";
    let lost = false;
    await page.route("**/v1/public/orders", async (route) => {
      if (lost || route.request().method() !== "POST") { await route.continue(); return; }
      const response = await route.fetch();
      expect(response.status()).toBe(200);
      expect(response.headers()["cache-control"]).toBe("no-store");
      operationId = route.request().headers()["x-operation-id"]!;
      lost = true;
      await route.abort("failed");
    });
    await page.goto(`/productos?businessId=${stocked}`);
    await page.getByRole("button", { name: `Agregar ${productName} a la solicitud` }).click();
    await page.getByRole("button", { name: "Enviar solicitud", exact: true }).click();
    await expect(page.getByRole("button", { name: "Comprobar solicitud" })).toBeVisible();
    const [initial] = await db`select id from orders.product_orders where business_id=${stocked} and operation_id=${operationId}`;
    expect(initial?.id).toBeTruthy();
    await page.reload();
    await expect(page.getByRole("button", { name: "Enviar solicitud", exact: true })).toBeDisabled();
    await page.getByRole("button", { name: "Comprobar solicitud" }).click();
    await expect(page.getByRole("heading", { name: "Solicitud enviada" })).toBeVisible();
    const rows = await db`select id, customer_kind from orders.product_orders where business_id=${stocked}`;
    expect(rows).toEqual([{ id: initial!.id, customer_kind: "GUEST" }]);
    await page.getByRole("link", { name: "Ver estado del retiro" }).click();
    await expect(page.getByText("Solicitado", { exact: true })).toBeVisible();
  });

  test("al ingresar de nuevo conserva el contexto comercial del área privada", async ({ page }) => {
    await page.goto(`/cliente/mis-reservas?businessId=${stocked}&token=private-query`);
    const login = new URL(page.url());
    expect(login.pathname).toBe("/cliente/ingresar");
    expect(login.searchParams.get("businessId")).toBe(stocked);
    expect(login.searchParams.get("returnTo")).toBe(`/cliente/mis-reservas?businessId=${stocked}`);
    expect(login.searchParams.has("token")).toBe(false);
  });

  test("Client real pasa MFA, envía a su cuenta y evita un pedido invitado implícito", async ({ page }) => {
    test.setTimeout(90_000);
    const { admin, db, accountId: owner } = contexts[0]!;
    const phone = `+54911${randomInt(10_000_000, 100_000_000)}`;
    const password = `Qa!${randomUUID()}`;
    const created = await admin.auth.admin.createUser({ phone, password, phone_confirm: true });
    expect(created.error?.code ?? null).toBeNull();
    const authUserId = created.data.user!.id;
    const client = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_ANON_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
    try {
      // GoTrue vive en la base del proveedor local. La base de dominio sólo replica la FK de esta identidad real.
      await db`insert into auth.users (id, phone) values (${authUserId},${phone})`;
      const signed = await client.auth.signInWithPassword({ phone, password });
      expect(signed.error?.code ?? null).toBeNull();
      const authApi = async (path: string, body: unknown) => {
        const { data } = await client.auth.getSession();
        const response = await fetch(`http://127.0.0.1:${process.env.E2E_API_PORT ?? "4100"}/v1/client-auth/${path}`, {
          method: "POST", headers: { authorization: `Bearer ${data.session!.access_token}`, "content-type": "application/json" },
          body: JSON.stringify(body),
        });
        expect(response.status, path).toBe(200);
        return response.json();
      };
      const identity = await authApi("bootstrap", { firstName: "Client Catálogo QA" });
      const enrolled = await client.auth.mfa.enroll({ factorType: "totp" });
      expect(enrolled.error?.code ?? null).toBeNull();
      const factor = enrolled.data!;
      const verified = await client.auth.mfa.challengeAndVerify({ factorId: factor.id, code: totp(factor.totp.secret) });
      expect(verified.error?.code ?? null).toBeNull();
      const issued = await authApi("recovery-codes/issue", { expectedRevision: identity.revision });
      await authApi("recovery-codes/ack", { batchVersion: issued.batchVersion, expectedRevision: issued.revision });
      await page.goto(`/cliente/mis-cosas?businessId=${stocked}`);
      await page.getByLabel("Teléfono", { exact: true }).fill(phone);
      await page.getByLabel("Contraseña", { exact: true }).fill(password);
      await page.getByRole("button", { name: "Ingresar", exact: true }).click();
      await expect(page).toHaveURL(/\/cliente\/seguridad\/verificar\?/);
      await page.getByLabel("Código de 6 dígitos").fill(totp(factor.totp.secret));
      await page.getByRole("button", { name: "Verificar", exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`/cliente/mis-cosas\\?businessId=${stocked}$`));

      await page.goto(`/productos?businessId=${stocked}`);
      await page.getByRole("button", { name: `Agregar ${productName} a la solicitud` }).click();
      const waitForRequest = () => page.waitForResponse((response) => response.request().method() === "POST" && new URL(response.url()).pathname === "/v1/client/orders");
      const before = await db`select
        (select count(*) from orders.product_orders where business_id=${stocked}) orders,
        (select count(*) from clients.client_profiles where business_id=${stocked}) profiles`;
      const unlinked = waitForRequest();
      await page.getByRole("button", { name: "Enviar solicitud", exact: true }).click();
      expect((await unlinked).status()).toBe(404);
      await expect(page.getByRole("alert").getByText(/Consultá con esta barbería/)).toBeVisible();
      expect(await db`select
        (select count(*) from orders.product_orders where business_id=${stocked}) orders,
        (select count(*) from clients.client_profiles where business_id=${stocked}) profiles`).toEqual(before);

      const [profile] = await db`insert into clients.client_profiles (business_id, name) values (${stocked},'Client Catálogo QA') returning id`;
      await db`insert into clients.client_account_links (
        business_id,client_profile_id,account_id,auth_method,evidence_reference,authority_id,authority_name,audit_reference
      ) values (${stocked},${profile!.id},${identity.accountId},'staff-verified','fixture autorizado',${owner},'Owner QA','fixture aislado')`;
      const request = waitForRequest();
      await page.getByRole("button", { name: "Enviar solicitud", exact: true }).click();
      const response = await request;
      expect(response.status()).toBe(200);
      const { data } = await response.json();
      expect(data).not.toHaveProperty("credential");
      const [order] = await db`select customer_kind, customer_account_id, client_profile_id from orders.product_orders where id=${data.id}`;
      expect(order).toEqual({ customer_kind: "CLIENT", customer_account_id: identity.accountId, client_profile_id: profile!.id });
      await page.getByRole("link", { name: "Ver estado del retiro" }).click();
      await expect(page.getByRole("region", { name: "Pedidos", exact: true }).getByText("Solicitado", { exact: true })).toBeVisible();
    } finally {
      const deleted = await admin.auth.admin.deleteUser(authUserId);
      expect(deleted.error?.code ?? null).toBeNull();
    }
  });
});
