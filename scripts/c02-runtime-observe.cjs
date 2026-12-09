// Observación de QA existente mediante login UI real, sin imprimir credenciales.
// No registra atenciones, ventas, cobros ni otras operaciones de negocio.
const fs = require("node:fs");
const path = require("node:path");
const { chromium, CRED, BASE, API } = require("C:/Users/thega/AppData/Local/Temp/opencode/ykz-h010-qa/r3-lib.cjs");

const root = path.resolve(__dirname, "..");
const out = path.join(root, ".pcs/evidence/c02-baseline");
const privateOut = path.join(root, ".tmp/c02-recovery/auth");
for (const url of [BASE, API]) {
  if (!["127.0.0.1", "localhost", "[::1]"].includes(new URL(url).hostname)) throw new Error("QA no local: ejecución rechazada");
}
fs.mkdirSync(out, { recursive: true });
fs.mkdirSync(privateOut, { recursive: true });

async function observe(page, role, width) {
  await page.setViewportSize({ width, height: width < 768 ? 844 : 960 });
  await page.getByRole("navigation").first().waitFor({ state: "visible", timeout: 30000 });
  await page.screenshot({ path: path.join(out, `${role}-${width}.png`), fullPage: true });
  return {
    role, width, url: new URL(page.url()).pathname,
    headings: await page.locator("h1,h2").allTextContents(),
    actions: await page.locator("main button,main a,nav a").allTextContents(),
    overflow: await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
    screenshot: `.pcs/evidence/c02-baseline/${role}-${width}.png`,
    limitation: "Observación de raíz tras login UI; no prueba operación de negocio, persistencia ni aceptación artística.",
  };
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  const results = [];
  try {
    const roles = process.argv[2] ? [process.argv[2]] : ["owner", "barber", "reception"];
    if (roles.some((role) => !["owner", "barber", "reception"].includes(role))) throw new Error("POV no autorizado");
    for (const role of roles) {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "es-AR", timezoneId: "America/Argentina/Buenos_Aires" });
      let page;
      try {
        page = await context.newPage();
        const errors = [];
        page.on("pageerror", () => errors.push("pageerror observado; detalle no incluido para evitar datos sensibles"));
        await page.goto(`${BASE}/login`, { waitUntil: "domcontentloaded" });
        // El HTML SSR puede preceder a los handlers React. Esperar hidratación
        // evita llenar un campo que el primer render vaya a reinicializar.
        await page.waitForFunction(() => [...document.querySelectorAll("input")].length >= 2
          && [...document.querySelectorAll("input")].every((input) => Object.keys(input).some((key) => key.startsWith("__reactProps$"))));
        await page.getByLabel("Correo", { exact: true }).fill(CRED[role][0]);
        await page.getByLabel("Contraseña", { exact: true }).fill(CRED[role][1]);
        await page.getByLabel("Correo", { exact: true }).fill(CRED[role][0]);
        await page.getByRole("button", { name: "Ingresar", exact: true }).click();
        await page.waitForURL((url) => !url.pathname.startsWith("/login"), { timeout: 30000 });
        if (new URL(page.url()).pathname === "/inicio-equipo") {
          const enter = page.getByRole("link", { name: /Abrir|Continuar|Entrar/ }).first();
          if (await enter.isVisible()) await enter.click();
        }
        const destination = role === "owner" ? "/resumen" : "/agenda";
        await page.waitForURL((url) => url.pathname === destination, { timeout: 30000 });
        await page.locator("h1").first().waitFor({ state: "visible", timeout: 30000 });
        if (role === "owner") await page.getByText("Cargando resumen…", { exact: true }).waitFor({ state: "hidden", timeout: 30000 });
        else await page.getByLabel("Cargando agenda", { exact: true }).waitFor({ state: "hidden", timeout: 30000 });
        results.push(await observe(page, role, 390));
        results.push(await observe(page, role, 1280));
        await context.storageState({ path: path.join(privateOut, `${role}.json`) });
        if (errors.length) results.push({ role, errors });
      } catch (error) {
        let visible = "";
        if (page) {
          await page.screenshot({ path: path.join(out, `${role}-blocked.png`), fullPage: true }).catch(() => undefined);
          visible = await page.locator("main").innerText({ timeout: 3000 }).catch(() => "Contenido no disponible");
          for (const value of CRED[role]) visible = visible.split(value).join("[identidad QA omitida]");
          visible = visible.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[correo omitido]");
        }
        results.push({ role, status: "NOT_VERIFIED", url: page ? new URL(page.url()).pathname : null, visible: visible.slice(0, 2200), reason: error.name === "TimeoutError" ? "Timeout en recorrido login/raíz; inspeccionar QA" : "Fallo de observación; no se imprimen valores privados" });
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
  const report = { timestamp: new Date().toISOString(), base: BASE, api: API, results, physicalDevice: "PHYSICAL_DEVICE_NOT_TESTED" };
  fs.writeFileSync(path.join(out, process.argv[2] ? `observations-${process.argv[2]}.json` : "observations.json"), JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ report: `.pcs/evidence/c02-baseline/${process.argv[2] ? `observations-${process.argv[2]}.json` : "observations.json"}`, rootsObserved: results.filter((r) => r.width).length, failures: results.filter((r) => r.status).length }));
  if (results.some((r) => r.status)) process.exitCode = 1;
}
main().catch(() => { console.error("Observación interrumpida; no se exponen secretos."); process.exitCode = 1; });
