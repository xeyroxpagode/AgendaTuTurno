// Herramienta de medición HTTP de solo lectura para P01.
// Uso:
//   node bench-http.mjs --label WEB_COLD --url https://.../health \
//     --samples 30 --concurrency 1 --out ../../evidence/web_warm.json
// El archivo de token, si se usa, se lee pero NUNCA se imprime ni se guarda.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import https from 'node:https';
import { performance } from 'node:perf_hooks';

const argv = process.argv.slice(2);
function arg(name, fallback = undefined) {
  const i = argv.indexOf('--' + name);
  return i >= 0 ? argv[i + 1] : fallback;
}
const label = arg('label', 'unnamed');
const url = arg('url');
if (!url) { console.error('Falta --url'); process.exit(2); }
const samples = Number(arg('samples', '10'));
const concurrency = Number(arg('concurrency', '1'));
const timeoutMs = Number(arg('timeout-ms', '90000'));
const delayMs = Number(arg('delay-ms', '0'));
const keepAlive = argv.includes('--keepalive');
const out = arg('out');
const tokenFile = arg('token-file');
const extraHeaders = {};
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === '--header' && argv[i + 1]) {
    const [k, ...v] = argv[i + 1].split(':');
    extraHeaders[k.trim()] = v.join(':').trim();
  }
}
const headers = { 'user-agent': 'YKZ-P01-benchmark/1.0', ...extraHeaders };
if (tokenFile) {
  const token = fs.readFileSync(tokenFile, 'utf8').trim();
  headers.authorization = 'Bearer ' + token;
}

const agent = keepAlive
  ? new https.Agent({ keepAlive: true, maxSockets: Math.max(concurrency, 1) })
  : false;

function one() {
  return new Promise((resolve) => {
    const u = new URL(url);
    const mod = u.protocol === 'https:' ? https : http;
    const t0 = performance.now();
    let tConnect = null, tTls = null, tTtfb = null, bytes = 0, status = null;
    const req = mod.request(u, {
      method: arg('method', 'GET'), headers, timeout: timeoutMs,
      ...(u.protocol === 'https:' ? { agent } : { agent: false })
    }, (res) => {
      tTtfb = performance.now();
      status = res.statusCode;
      res.on('data', (c) => { bytes += c.length; });
      res.on('end', () => resolve({
        status, bytes,
        connectMs: tConnect === null ? null : +(tConnect - t0).toFixed(1),
        tlsMs: tTls === null ? null : +(tTls - t0).toFixed(1),
        ttfbMs: +(tTtfb - t0).toFixed(1),
        totalMs: +(performance.now() - t0).toFixed(1),
        error: null
      }));
    });
    req.on('socket', (s) => {
      if (s.connecting) s.once('connect', () => { tConnect = performance.now(); });
      if (u.protocol === 'https:') s.once('secureConnect', () => { tTls = performance.now(); });
    });
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', (e) => resolve({
      status: null, bytes: 0, connectMs: tConnect === null ? null : +(tConnect - t0).toFixed(1),
      tlsMs: tTls === null ? null : +(tTls - t0).toFixed(1), ttfbMs: null,
      totalMs: +(performance.now() - t0).toFixed(1),
      error: String(e.code || e.message)
    }));
    req.end();
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rows = [];
const startedAt = new Date().toISOString();
for (let i = 0; i < samples; i += concurrency) {
  const n = Math.min(concurrency, samples - i);
  const batch = await Promise.all(Array.from({ length: n }, () => one()));
  rows.push(...batch);
  if (delayMs) await sleep(delayMs);
}

function pct(values, p) {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const idx = Math.ceil((p / 100) * s.length) - 1;
  return +s[Math.max(0, idx)].toFixed(1);
}
const ok = rows.filter((r) => r.error === null);
const nums = (field) => ok.map((r) => r[field]).filter((v) => v !== null);
const stats = {
  requested: samples,
  completed: rows.length,
  successes: ok.length,
  errors: rows.length - ok.length,
  http4xx5xx: ok.filter((r) => r.status >= 400).length,
  medianMs: pct(nums('totalMs'), 50),
  p95Ms: pct(nums('totalMs'), 95),
  maxMs: pct(nums('totalMs'), 100),
  ttfbMedianMs: pct(nums('ttfbMs'), 50),
  ttfbP95Ms: pct(nums('ttfbMs'), 95),
  connectMedianMs: pct(nums('connectMs'), 50),
  tlsMedianMs: pct(nums('tlsMs'), 50),
  bytesMedian: pct(nums('bytes'), 50)
};
const result = {
  label, url, startedAt, finishedAt: new Date().toISOString(),
  config: { samples, concurrency, timeoutMs, delayMs, keepAlive, method: arg('method', 'GET') },
  stats, rows
};
const text = JSON.stringify(result, null, 2);
if (out) { fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, text, 'utf8'); console.log(`OK ${label} -> ${out}`); }
else console.log(text);
