// Medición de campo controlada en páginas PÚBLICAS (sin credenciales).
// Playwright + Chromium. Registra navegación, Web Vitals aproximados y recursos.
import fs from 'node:fs';
import { chromium, devices } from '@playwright/test';

const base = 'https://agendatuturno.qd.je';
const paths = ['/', '/reservar', '/cursos/publicos', '/cliente/ingresar'];
const profiles = [
  { name: 'desktop-1440', options: { viewport: { width: 1440, height: 900 } } },
  { name: 'mobile-390', options: devices['Pixel 7'] }
];
const samples = Number(process.argv[2] || 3);
const observer = `
window.__p01 = { lcp: 0, cls: 0, longtasks: [], events: [] };
new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__p01.lcp = e.startTime; })
  .observe({ type: 'largest-contentful-paint', buffered: true });
new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__p01.cls += e.value; })
  .observe({ type: 'layout-shift', buffered: true });
new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__p01.longtasks.push(Math.round(e.duration)); })
  .observe({ type: 'longtask', buffered: true });
`;

const out = { startedAt: new Date().toISOString(), base, samples, runs: [] };
const browser = await chromium.launch({ headless: true });
for (const profile of profiles) {
  const context = await browser.newContext({ ...profile.options, locale: 'es-AR', timezoneId: 'America/Argentina/Buenos_Aires' });
  for (const p of paths) {
    for (let i = 0; i < samples; i++) {
      const page = await context.newPage();
      await page.addInitScript(observer);
      const t0 = Date.now();
      let err = null;
      try {
        await page.goto(base + p, { waitUntil: 'load', timeout: 120000 });
        await page.waitForTimeout(1200);
      } catch (e) { err = String(e.message).slice(0, 200); }
      const data = await page.evaluate(() => {
        const nav = performance.getEntriesByType('navigation')[0] || {};
        const res = performance.getEntriesByType('resource') || [];
        const byType = {};
        let transfer = 0;
        for (const r of res) {
          const k = r.initiatorType || 'other';
          byType[k] = (byType[k] || 0) + 1;
          transfer += r.transferSize || 0;
        }
        return {
          ttfbMs: Math.round(nav.responseStart || 0),
          dclMs: Math.round(nav.domContentLoadedEventEnd || 0),
          loadMs: Math.round(nav.loadEventEnd || 0),
          resources: res.length, byType, transferKB: Math.round(transfer / 1024),
          lcpMs: Math.round(window.__p01?.lcp || 0),
          cls: +(window.__p01?.cls || 0).toFixed(4),
          longtasks: window.__p01?.longtasks || []
        };
      }).catch(() => null);
      out.runs.push({ profile: profile.name, path: p, sample: i + 1, wallMs: Date.now() - t0, error: err, ...(data || {}) });
      console.log(`${profile.name} ${p} #${i + 1} ttfb=${data?.ttfbMs} load=${data?.loadMs} lcp=${data?.lcpMs} res=${data?.resources} err=${err ? 'yes' : 'no'}`);
      await page.close();
    }
  }
  await context.close();
}
await browser.close();
out.finishedAt = new Date().toISOString();
fs.mkdirSync('evidence', { recursive: true });
fs.writeFileSync('evidence/browser_vitals.json', JSON.stringify(out, null, 2));
console.log('WROTE evidence/browser_vitals.json');
