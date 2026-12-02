// Suite de benchmarks autenticados de solo lectura (GET) sobre staging QA.
// El token se lee de un archivo temporal y nunca se imprime ni se guarda.
import fs from 'node:fs';
import path from 'node:path';
import https from 'node:https';
import { performance } from 'node:perf_hooks';

const tokenFile = process.argv[2];
const out = process.argv[3] || 'evidence/auth_endpoints.json';
const base = 'https://youngkingz-api-staging.onrender.com';
const token = fs.readFileSync(tokenFile, 'utf8').trim();
const headers = { authorization: 'Bearer ' + token, accept: 'application/json' };

const plan = [
  ['/v1/iam/me', 30], ['/v1/businesses/current', 30], ['/v1/iam/context', 10],
  ['/v1/iam/me/permissions', 10], ['/v1/reporting/owner-summary', 30],
  ['/v1/reporting/commercial', 10], ['/v1/reporting/operational', 10],
  ['/v1/reporting/interventions', 10], ['/v1/reporting/history', 10],
  ['/v1/schedules/team', 30], ['/v1/staff/bookings', 30],
  ['/v1/inventory/items', 30], ['/v1/sales', 30], ['/v1/orders', 30],
  ['/v1/courses', 10], ['/v1/audit', 10]
];
const agent = new https.Agent({ keepAlive: false });
function one(p) {
  return new Promise((resolve) => {
    const t0 = performance.now();
    const req = https.request(base + p, { method: 'GET', headers, agent, timeout: 90000 }, (res) => {
      let bytes = 0;
      const tTtfb = performance.now();
      res.on('data', (c) => { bytes += c.length; });
      res.on('end', () => resolve({ status: res.statusCode, bytes, ttfbMs: +(tTtfb - t0).toFixed(1), totalMs: +(performance.now() - t0).toFixed(1), error: null }));
    });
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', (e) => resolve({ status: null, bytes: 0, ttfbMs: null, totalMs: +(performance.now() - t0).toFixed(1), error: String(e.code || e.message) }));
    req.end();
  });
}
function stats(rows) {
  const ok = rows.filter((r) => r.error === null);
  const v = ok.map((r) => r.totalMs).sort((a, b) => a - b);
  const pick = (p) => v.length ? +v[Math.max(0, Math.ceil(p / 100 * v.length) - 1)].toFixed(1) : null;
  return { n: rows.length, ok: ok.length, httpErrors: ok.filter((r) => r.status >= 400).length,
    medianMs: pick(50), p95Ms: pick(95), maxMs: pick(100),
    medianBytes: ok.length ? +ok.map((r) => r.bytes).sort((a, b) => a - b)[Math.floor(ok.length / 2)].toFixed(0) : null };
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const report = { startedAt: new Date().toISOString(), base, results: [] };
for (const [p, n] of plan) {
  const warm = await one(p);
  const rows = [];
  for (let i = 0; i < n; i++) { rows.push(await one(p)); await sleep(80); }
  const s = stats(rows);
  report.results.push({ path: p, planned: n, warmupMs: warm.totalMs, warmupStatus: warm.status, stats: s, rows });
  console.log(`${p} n=${s.n} ok=${s.ok} httpErr=${s.httpErrors} median=${s.medianMs} p95=${s.p95Ms} max=${s.maxMs} warmup=${warm.totalMs}`);
}
report.finishedAt = new Date().toISOString();
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(report, null, 2), 'utf8');
console.log('WROTE ' + out);
