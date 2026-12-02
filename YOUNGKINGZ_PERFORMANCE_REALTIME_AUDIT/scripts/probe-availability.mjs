// Prueba controlada de SOLO LECTURA del endpoint público de disponibilidad.
// No crea reservas. Usa el negocio QA aislado y un servicio de su catálogo.
import fs from 'node:fs';
const base = 'https://youngkingz-api-staging.onrender.com';
const businessId = fs.readFileSync(process.argv[2], 'utf8').trim();
const cat = await fetch(`${base}/v1/public/businesses/${businessId}/catalog/services`);
const catJson = await cat.json();
const services = catJson.services ?? catJson.data ?? catJson.catalog ?? [];
const serviceId = services[0]?.id;
if (!serviceId) { console.error(`NO_SERVICE status=${cat.status} keys=${Object.keys(catJson).join(',')}`); process.exit(1); }
const payload = { serviceIds: [serviceId], fromDate: '2026-11-27', throughDate: '2026-11-27', professionalPreference: { type: 'ANY' } };
const rows = [];
for (let i = 0; i < 3; i++) {
  const t0 = performance.now();
  const res = await fetch(`${base}/v1/public/businesses/${businessId}/availability/search`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload)
  });
  const text = await res.text();
  rows.push({ status: res.status, totalMs: +(performance.now() - t0).toFixed(1), bytes: text.length });
}
const result = { label: 'PUBLIC_AVAILABILITY_SEARCH_1DAY', businessId: '[QA]', serviceId: '[QA]', date: '2026-11-27', rows };
fs.mkdirSync('evidence', { recursive: true });
fs.writeFileSync('evidence/availability_search.json', JSON.stringify(result, null, 2));
console.log(`CATALOG status=${cat.status} services=${services.length}`);
console.log(rows.map((r) => `status=${r.status} ms=${r.totalMs} bytes=${r.bytes}`).join('\n'));
