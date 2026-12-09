// Evidencia runtime reproducible de los mecanismos C02, sin imprimir credenciales.
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("@playwright/test");
const { CRED } = require("C:/Users/thega/AppData/Local/Temp/opencode/ykz-h010-qa/r3-lib.cjs");

const root = path.resolve(__dirname, "..");
const out = path.join(root, ".pcs/evidence/c02-runtime-measurements.json");
const base = process.env.E2E_WEB_BASE ?? "http://127.0.0.1:3100";

async function readNav(page) {
  return page.evaluate(() => {
    const layer = document.querySelector(".bottom-navigation-color-layer");
    const active = document.querySelector('.bottom-navigation a[data-selected="true"]');
    const indicator = document.querySelector(".bottom-navigation-indicator");
    return {
      url: location.pathname + location.search,
      viewport: `${innerWidth}x${innerHeight}`,
      clipPath: layer ? getComputedStyle(layer).clipPath : null,
      layerStyle: layer?.getAttribute("style") ?? null,
      activeText: active?.textContent ?? null,
      activeColor: active ? getComputedStyle(active).color : null,
      indicatorTransform: indicator ? getComputedStyle(indicator).transform : null,
      indicatorTransition: indicator ? getComputedStyle(indicator).transition : null,
    };
  });
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  const result = {
    timestamp: new Date().toISOString(),
    base,
    physicalDevice: "PHYSICAL_DEVICE_NOT_TESTED",
    measurements: {},
    limitations: [
      "Headless Chromium, no dispositivo físico",
      "Sin trace frame-by-frame; se midieron estilos computados y estado final",
      "Las credenciales QA no se incluyen en el artefacto"
    ],
  };
  try {
    // Navegación pública Client y sincronización de la capa de tinta.
    const publicPage = await browser.newPage({ viewport: { width: 390, height: 844 }, locale: "es-AR" });
    await publicPage.goto(`${base}/?tienda=1&businessId=10000000-0000-4000-8000-000000000001`, { waitUntil: "domcontentloaded" });
    await publicPage.locator(".bottom-navigation a").first().waitFor({ state: "visible", timeout: 30000 });
    result.measurements.clientHomeBefore = await readNav(publicPage);
    const catalogProbe = await publicPage.evaluate(async () => {
      try {
        const response = await fetch("http://127.0.0.1:4100/v1/public/businesses/10000000-0000-4000-8000-000000000001/catalog/professionals", { cache: "no-store" });
        return { status: response.status };
      } catch (error) {
        return { status: 0, error: error instanceof Error ? error.name : "UNKNOWN" };
      }
    });
    result.measurements.catalogProbe = catalogProbe;
    if (catalogProbe.status !== 200) {
      result.measurements.clientCover = { unavailable: true, reason: "QA API/DB no disponible" };
      result.measurements.ownerSummary = { unavailable: true, reason: "QA API/DB no disponible" };
      result.measurements.ownerTeam = { unavailable: true, reason: "QA API/DB no disponible" };
      fs.mkdirSync(path.dirname(out), { recursive: true });
      fs.writeFileSync(out, JSON.stringify(result, null, 2));
      throw new Error(`QA API/DB no disponible (catalog status ${catalogProbe.status}); medición parcial persistida`);
    }
    await publicPage.locator('.bottom-navigation a').filter({ hasText: "Productos" }).click();
    await publicPage.waitForURL(/\/productos/, { timeout: 30000 });
    await publicPage.waitForFunction(() => {
      const layer = document.querySelector(".bottom-navigation-color-layer");
      const active = document.querySelector('.bottom-navigation a[data-selected="true"]');
      return layer && active?.textContent === "Productos" && layer.getAttribute("style")?.includes("25%");
    }, null, { timeout: 10000 });
    result.measurements.clientProductsAfter = await readNav(publicPage);
    result.measurements.clientCover = await publicPage.evaluate(() => ({}));
    await publicPage.goto(`${base}/?tienda=1&businessId=10000000-0000-4000-8000-000000000001`, { waitUntil: "domcontentloaded" });
    await publicPage.locator(".store-cover-media").waitFor({ state: "visible", timeout: 30000 });
    result.measurements.clientCover = await publicPage.evaluate(() => ({
      title: document.querySelector("h1")?.textContent ?? null,
      coverSrc: document.querySelector(".store-cover-media")?.getAttribute("src") ?? null,
      professionalCount: document.querySelectorAll(".store-professional-card").length,
      portraitSrc: document.querySelector(".store-professional-avatar")?.getAttribute("src") ?? null,
      workSrc: document.querySelector(".store-professional-media")?.getAttribute("src") ?? null,
      workLabel: Array.from(document.querySelectorAll(".store-professional-work")).map((node) => node.textContent).slice(0, 2),
    }));

    // Selector segmentado y navbar Staff con identidad real.
    const staffPage = await browser.newPage({ viewport: { width: 390, height: 844 }, locale: "es-AR" });
    await staffPage.goto(`${base}/login`, { waitUntil: "domcontentloaded" });
    await staffPage.waitForFunction(() => [...document.querySelectorAll("input")].every((input) => Object.keys(input).some((key) => key.startsWith("__reactProps$"))), null, { timeout: 30000 });
    await staffPage.getByLabel("Correo", { exact: true }).fill(CRED.owner[0]);
    await staffPage.getByLabel("Contraseña", { exact: true }).fill(CRED.owner[1]);
    await staffPage.getByRole("button", { name: "Ingresar", exact: true }).click();
    await staffPage.waitForURL((url) => !url.pathname.startsWith("/login"), { timeout: 30000 });
    await staffPage.goto(`${base}/resumen`, { waitUntil: "domcontentloaded" });
    await staffPage.locator("h1").first().waitFor({ state: "visible", timeout: 30000 });
    await staffPage.locator(".yk-segment-thumb").waitFor({ state: "attached", timeout: 30000 });
    result.measurements.ownerSummary = await staffPage.evaluate(() => {
      const thumb = document.querySelector(".yk-segment-thumb");
      const active = document.querySelector('.yk-segment[aria-checked="true"]');
      const track = document.querySelector(".yk-segmented-control");
      return {
        url: location.pathname + location.search,
        viewport: `${innerWidth}x${innerHeight}`,
        title: document.querySelector("h1")?.textContent ?? null,
        thumbStyle: thumb?.getAttribute("style") ?? null,
        thumbComputed: thumb ? { transform: getComputedStyle(thumb).transform, width: getComputedStyle(thumb).width, transition: getComputedStyle(thumb).transition } : null,
        activeSegment: active?.textContent ?? null,
        trackWidth: track ? Math.round(track.getBoundingClientRect().width) : null,
        attentionCount: document.querySelector(".c02-attention-signal strong")?.textContent ?? null,
      };
    });
    await staffPage.goto(`${base}/team`, { waitUntil: "domcontentloaded" });
    await staffPage.locator(".c02-team-landing .yk-segmented-control").waitFor({ state: "attached", timeout: 30000 });
    result.measurements.ownerTeam = await staffPage.evaluate(() => ({
      url: location.pathname,
      tabs: Array.from(document.querySelectorAll(".c02-team-landing .yk-segment-label")).map((node) => node.textContent),
      selected: document.querySelector(".c02-team-landing .yk-segment[aria-checked='true']")?.textContent ?? null,
      thumbStyle: document.querySelector(".c02-team-landing .yk-segment-thumb")?.getAttribute("style") ?? null,
    }));
    await publicPage.close();
    await staffPage.close();
  } finally {
    await browser.close();
  }
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(result, null, 2));
  console.log(JSON.stringify({ artifact: path.relative(root, out), measurements: Object.keys(result.measurements) }));
}
main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Fallo de medición runtime");
  process.exitCode = 1;
});
