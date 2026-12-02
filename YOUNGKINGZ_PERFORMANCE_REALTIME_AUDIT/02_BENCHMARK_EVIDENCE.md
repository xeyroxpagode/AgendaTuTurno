# 02 — BENCHMARK_EVIDENCE

Protocolo reproducible, condiciones y resultados crudos sanitizados. Ninguna
medición de esta sección incluye credenciales: los tokens se leyeron de archivos
temporales y solo se conservaron códigos de estado y tiempos.

## 1. Condiciones comunes

| Ítem | Valor |
|---|---|
| Fecha | 2026-11-26/27 |
| Zona horaria del ejecutor | `America/Argentina/Buenos_Aires` (UTC-3) |
| Equipo | Windows, Node `v24.13.0`, pnpm `12.15.0`, Chromium Playwright `153.0.8010.12` |
| Código evaluado | Despliegue Render `96478d3`; worktree local `03dfb2b` (idéntico en `apps/`) |
| Datos | Negocio QA `Young Kingz QA`, cuenta `qa-owner-cloud@example.test`; sin usuarios reales |
| SSH/Región remota | Web y API en Render `oregon`; DB/Auth en Supabase `us-east-1` |
| Estado de caché | Declarado por escenario; cliente HTTP sin keep-alive salvo indicación |
| Repeticiones | 30 en operaciones habituales; 10–12 en muestreos exploratorios y concurrencia |

Estadística: mediana, p95 (vecino de rango, `ceil(p·n)-1`), máximo y recuento
de errores para HTTP. **Las medianas de la tabla de Web Vitals (§5) usan la
mediana superior (índice `n/2`, 0-indexado)**, calculada ad hoc; por ejemplo
desktop LCP=516 ms (mediana superior) frente a 464 ms (mediana inferior). Los
percentiles con `n=10` se marcan como **exploratorios**, no concluyentes.

## 2. Protocolo reproducible

Scripts en `scripts/` (todos de solo lectura):

```powershell
# Caliente / frío / concurrencia sobre un endpoint público
node scripts/bench-http.mjs --label API_HEALTH_WARM `
  --url https://youngkingz-api-staging.onrender.com/health `
  --samples 30 --concurrency 1 --delay-ms 120 --timeout-ms 90000 `
  --out evidence/api_health_warm.json

node scripts/bench-http.mjs --label API_HEALTH_CONC_10 `
  --url https://youngkingz-api-staging.onrender.com/health `
  --samples 20 --concurrency 10 --delay-ms 200 --out evidence/api_health_conc_10.json

# Autenticación QA (token temporal, nunca impreso)
node scripts/qa-login.mjs <keys.json> <password-file> <token-file>
node scripts/bench-suite.mjs <token-file> evidence/auth_endpoints.json

# Web Vitals en páginas públicas
node scripts/browser-vitals.mjs 3

# PostgreSQL aislado (copia local + datos sintéticos)
Get-Content evidence/sql/p01_pg_probe.sql -Raw |
  docker exec -i supabase_db_youngkingz-h01 psql -U postgres -d ykz_p01_perf_probe -f -
```

`bench-http.mjs` mide por evento de socket: `connect` (TCP), `secureConnect`
(TLS), primera respuesta (TTFB) y fin de cuerpo (total). El script de suite
mide TTFB y total con agente sin keep-alive y 80 ms entre muestras.

## 3. CLOUD-COLD y CLOUD-WARM

### 3.1 Arranque en frío (suspensión natural)

| Escenario | Comando/condición | Resultado |
|---|---|---|
| Web dominio, frío | `Invoke-WebRequest https://agendatuturno.qd.je/health`, primera request tras inactividad | **200 en ~42.8 s (42809 ms)** |
| API, frío | `Invoke-WebRequest https://youngkingz-api-staging.onrender.com/health`, `TimeoutSec 70` | **Sin respuesta dentro de los 70 s de timeout**; latencia real ≥70 s, no determinada |
| Web `onrender`, caliente | misma medición inmediatamente después | **200 en 238 ms** |

El despertar se produjo por inactividad natural, no por tráfico artificial.
No se generó tráfico permanente para evitar suspensiones.

### 3.2 Steady-state, 30 muestras, concurrencia 1

| Endpoint | n | Mediana | p95 | Máx. | TTFB mediana | TCP/TLS mediana | Errores |
|---|---:|---:|---:|---:|---:|---:|---:|
| `GET /health` API | 30 | 210.8 ms | 483.4 ms | 658.8 ms | 210.6 ms | 5.1 / 12.8 ms | 0 |
| `GET /health` Web `onrender` | 30 | 212.6 ms | 273.5 ms | 686.8 ms | 212.4 ms | 5.1 / 12.4 ms | 0 |
| `GET /health` dominio | 30 | 207.6 ms | 692.3 ms | 1211.1 ms | 207.5 ms | 5.1 / 12.4 ms | 0 |

Lectura: ~5 ms de conexión TCP y ~12.8 ms **hasta completar TLS** (valor
acumulativo que ya incluye TCP) explican una fracción pequeña; ~198 ms son el
TTFB posterior al handshake (ruteo Render + ejecución). El p95 de la API
(483 ms) y del Web alterno (274 ms) está por debajo de 500 ms; el p95 de
692 ms del dominio procede de una única muestra con `connectMs=692`, es decir
jitter de red del cliente, **no** una cola del servicio. No se interpreta ese
outlier como latencia del servicio.

### 3.3 CLOUD-CONCURRENT (ligero, `/health`)

| Concurrencia | n | Mediana | p95 | Máx. | Errores |
|---:|---:|---:|---:|---:|---:|
| 5 | 20 | 203.0 ms | 253.3 ms | 658.5 ms | 0 |
| 10 | 20 | 216.1 ms | 255.0 ms | 453.0 ms | 0 |
| 20 | 20 | 226.5 ms | 272.4 ms | 461.6 ms | 0 |

`/health` no satura: la degradación es insignificante. Esto **aísla** el
problema: no es capacidad bruta del proceso Node, sino el trabajo por request
autenticado (auth + SQL + reporting).

### 3.4 CLOUD-CONCURRENT sobre autenticación

| Endpoint | Concurrencia | n | Mediana | p95 | Máx. | HTTP ≥400 |
|---|---:|---:|---:|---:|---:|---:|
| `/v1/iam/me` | 1 (secuencial) | 30 | 1758.0 ms | 1882.8 ms | 2006.5 ms | 0 |
| `/v1/iam/me` | 5 | 12 | 2327.8 ms | 3396.3 ms | 3396.3 ms | 0 |
| `/v1/iam/me` | 10 | 12 | 2589.8 ms | 4607.7 ms | 4607.7 ms | 0 |

Degradación confirmada: **+32 % en mediana con 5 concurrentes y +47 % con 10**,
y p95 ×2.45 con 10 concurrentes, sin errores HTTP. Es compatible con la contención documentada en el código
(`pg_advisory_xact_lock` + doble `UPDATE last_seen_at` + pool `max: 10`),
aunque la causa última no se aisló con instrumentación de DB en Cloud.

## 4. Latencia por endpoint autenticado (QA)

| Endpoint | n | Mediana | p95 | Máx. | Notas |
|---|---:|---:|---:|---:|---|
| `/v1/iam/me` | 30 | 1758.0 | 1882.8 | 2006.5 | 200 |
| `/v1/businesses/current` | 30 | 1612.4 | 1854.1 | 2276.4 | 200 |
| `/v1/iam/context` | 10 | 1502.2 | 1708.3 | 1708.3 | exploratorio |
| `/v1/iam/me/permissions` | 10 | 1483.8 | 1715.3 | 1715.3 | exploratorio |
| `/v1/reporting/owner-summary` | 30 | **7792.4** | 8072.6 | 8267.8 | 200 |
| `/v1/reporting/commercial` | 10 | 5484.8 | 5853.1 | 5853.1 | exploratorio |
| `/v1/reporting/operational` | 10 | 6179.6 | 6604.4 | 6604.4 | exploratorio |
| `/v1/reporting/interventions` | 10 | 6438.7 | 6843.1 | 6843.1 | exploratorio |
| `/v1/reporting/history` | 10 | 2310.6 | 2967.3 | 2967.3 | exploratorio |
| `/v1/schedules/team` | 30 | 1836.9 | 2245.3 | 2344.9 | 200 |
| `/v1/staff/bookings` | 30 | 1721.6 | 1968.7 | 2001.8 | 200 |
| `/v1/inventory/items` | 30 | 202.2 | 465.2 | 504.7 | **404 ×30**: ruta inexistente, descartada como medición de negocio |
| `/v1/sales` | 30 | 1594.1 | 1796.9 | 1864.5 | 200 |
| `/v1/orders` | 30 | 1740.7 | 2144.0 | 2195.2 | 200 |
| `/v1/courses` | 10 | 1585.4 | 1761.6 | 1761.6 | exploratorio |
| `/v1/audit` | 10 | 1595.0 | 1749.1 | 1749.1 | exploratorio |

Diferencia respecto de `/health`: **~1.4–1.6 s adicionales** en cualquier GET
autenticado, y **~6–7.6 s** en Reporting. El código asocia ese coste a
1 llamada remota a GoTrue + 9–12 sentencias SQL de autenticación
(`PERF-07/08`) y a 44–55 revalidaciones dentro de una transacción
`REPEATABLE READ` (`PERF-18`). La atribución exacta por capa **no está
instrumentada**: se registra como causa confirmada estructuralmente y
hipótesis de reparto de tiempo.

## 5. Frontend en navegador (páginas públicas)

Playwright/Chromium, 3 muestras por ruta y perfil, `waitUntil: load` + 1.2 s.
Sin credenciales; solo páginas públicas del dominio.

| Perfil | n | TTFB mediana | `load` mediana | LCP mediana | LCP máx. | CLS máx. |
|---|---:|---:|---:|---:|---:|---:|
| Desktop 1440×900 | 12 | 201 ms | 439 ms | 516 ms | 880 ms | 0 |
| Móvil Pixel 7 (390×844) | 12 | 199 ms | 334 ms | 372 ms | 536 ms | 0 |

- La primera navegación desktop a `/` pagó TTFB 491 ms / LCP 880 ms; las
  siguientes bajaron a 184–228 ms / 360–516 ms (caliente).
- **"Móvil" significa emulación de viewport Pixel 7 (390×844) en Chromium
  headless sobre Windows**, sin throttling de CPU/red ni interacción táctil.
  Estos valores no representan un dispositivo móvil real ni una red móvil.
- **No se cargó ninguna pantalla autenticada/staff en el perfil móvil.**
  Los 1.5–8 s de GET staff y Reporting se midieron solo a nivel de API.
- No se registraron errores de **navegación** (`error: null` en 24 cargas).
  Los errores de **consola no fueron capturados** por el script: extremo sin
  verificar.
- INP no se midió en ninguno de los dos perfiles: no hubo interacción
  scripteda con `Event Timing`. En el sondeo puntual de `/reservar` se
  registró un `long-animation-frame`, sin perfil ni duración confiable; no
  constituye una medición de INP.
- **Anomalía de instrumentación:** el script automático devolvió 0 entradas
  `resource` en las 24 cargas (también en las 12 móviles); un sondeo manual
  independiente sobre `/reservar` registró 10 recursos
  (`_next/static/chunks/*.css|js`, `turbopack-...js`) con duraciones
  227–499 ms. Por ello el desglose de recursos se toma del sondeo puntual y
  del artefacto `.next` (sección 7), no del agregado automático. No se
  presenta el conteo 0 como evidencia de "sin recursos".

## 6. PostgreSQL aislado — `EXPLAIN (ANALYZE, BUFFERS)`

Base `ykz_p01_perf_probe`, creada como copia de un QA local, con datos
**sintéticos** (200.000 eventos de auditoría y 50.000 clientes activos) en el
contenedor local `supabase_db_youngkingz-h01`. No se tocó la DB de staging ni
datos reales. Salida cruda: `evidence/pg_explain_probe.txt`.

### 6.1 Búsqueda por `(business_id, resource_id)` en `system.audit_events`

| Plan | Nodos clave | Buffers | Execution Time |
|---|---|---|---|
| Sin índice propuesto | `Parallel Seq Scan` sobre 200.000 filas; `Rows Removed by Filter: 66675` por worker | `shared hit=5570` | **32.005 ms** |
| Con `p01_audit_resource_probe (business_id, resource_id, occurred_at DESC) WHERE resource_type='PRODUCT_ORDER'` | `Index Scan using p01_audit_resource_probe` | `shared hit=1977 read=3` | **19.390 ms** |

Nota de validez: el `InitPlan` que elige un `resource_id` de ejemplo hace un
seq scan paralelo que no existe en la query real (donde el ID es parámetro),
así que la mejora atribuible al índice es **conservadora**.

### 6.2 Listado paginado de `clients.client_profiles`

Query: `WHERE business_id AND lifecycle_state='active' ORDER BY updated_at DESC, id ASC LIMIT 21`.

| Plan | Nodos clave | Buffers | Execution Time |
|---|---|---|---|
| Sin índice propuesto | `Seq Scan` de 50.000 filas + `top-N heapsort` | `shared hit=771` | **11.557 ms** |
| Con `p01_clients_list_probe (business_id, lifecycle_state, updated_at DESC, id ASC)` | `Index Scan`, 21 filas | `shared hit=3 read=3` | **0.116 ms** |

Mejora observada ~100× en tiempo y ~257× en buffers, con 50k filas. Es
evidencia de plan y de magnitud en volumen sintético; **no** implica el mismo
factor en Cloud con otros volúmenes o concurrencia.

## 7. Evidencia de bundle (artefacto preexistente)

`apps/web/.next/diagnostics/route-bundle-stats.json` (BUILD_ID
`L5AemxFgQEiH3-Goew7oW`, 2026-11-25), First Load JS sin comprimir:

| Ruta | Bytes |
|---|---:|
| `/inventario`, `/insumos` | 951.138 |
| `/team` | 926.998 |
| `/availability` | 905.865 |
| `/caja`, `/ventas`, `/cobro`, `/finanzas`, `/resumen`, `/historial` | 766.049–768.302 |
| `/`, `/cursos/publicos` | 465.154 |

Chunks: `3jgjhtub1fcq5.js` 258.716 B contiene `@supabase/auth-js`, Realtime,
Functions y Storage; `3s08b34yyo4ev.js` 229.285 B; Zod ~151 KB. Total
`static/chunks` 1.544.333 B en 53 archivos. No se ejecutó un build nuevo para
no interferir con worktrees paralelos; el código web es idéntico entre el
artefacto y el despliegue. Se conserva una copia verificable en
`evidence/route-bundle-stats.json` (SHA256 `ECA3AB3B680DAD03C5A3548BB01032A058C47BA671928EB8B791EA34DC337E34`, 32.004 bytes).

## 8. Escenarios no ejecutados y motivos

| Escenario | Motivo | Impacto en la auditoría | Comprobación pendiente |
|---|---|---|---|
| `LOCAL` build de producción + PostgreSQL local en ejecución | Requiere levantar Web/API locales y sembrar datos; se priorizó no interferir con worktrees activos y no desplegar. Existe artefacto `.next` y stack local activo. | No se comparan dev vs prod: toda medición de Cloud es sobre build de producción desplegado. | Ejecutar servidor local con build de producción y repetir suite. |
| `LOCAL-REMOTE` con entorno remoto de pruebas | Compartiría DB/Auth de staging con el benchmarking público; se limitó el tráfico a QA. | Se midió Cloud remoto con datos QA, no LOCAL-REMOTE. | Repetir con copia aislada y variables de staging autorizadas. |
| `availability/search` con datos reales | El negocio QA no tiene servicios en catálogo; sembrar uno sería una mutación y el encargo prohíbe modificar datos. | El hallazgo P0 `PERF-14` queda confirmado por código, **sin medición runtime**. | Sembrar catálogo QA autorizado en entorno aislado y medir 1 día. |
| CPU/memoria de Render | `/v1/services/{id}/metrics` → 404. | Sin afirmaciones de uso de recursos. | Obtener métricas por dashboard o endpoint correcto. |
| INP real | Sin interacción scripteda. | No se evalúa el objetivo INP ≤200 ms. | Script de interacción con `Event Timing` en Chromium. |
| Realtime con dos sesiones | No hay ningún canal ni tabla publicada (verificado por código). | No era aplicable medir sincronización; se auditó el mecanismo existente. | Tras implementar, medir con dos sesiones QA. |

## 9. Índice de evidencia cruda

- `evidence/api_health_warm.json`, `web_onrender_health_warm.json`, `domain_health_warm.json`
- Intento `api_cold_wake.json`: la request se completó pero la versión original
  del script no creaba `evidence/` antes de escribir (se corrigió después con
  `mkdirSync`). No se conservó artefacto; el único dato de frío es la medición
  manual de §3.1.
- `evidence/api_health_conc_5.json`, `_10.json`, `_20.json`
- `evidence/iam_me_smoke.json`, `iam_me_conc_5.json`, `iam_me_conc_10.json`
- `evidence/auth_endpoints.json` (16 endpoints, filas individuales)
- `evidence/browser_vitals.json` (24 cargas)
- `evidence/route-bundle-stats.json` (copia del artefacto `.next`, con hash)
- `evidence/pg_explain_probe.txt`, `evidence/sql/p01_pg_probe.sql`
- No se generó `availability_search.json`: el negocio QA no tiene servicios y
  el script termina antes de escribir (ver §8).
