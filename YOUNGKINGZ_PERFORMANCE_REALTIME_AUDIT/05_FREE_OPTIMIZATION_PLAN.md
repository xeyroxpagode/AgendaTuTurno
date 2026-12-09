# 05 — FREE_OPTIMIZATION_PLAN

Plan de optimizaciones ejecutables con **USD 0**, ordenadas por impacto esperado
y dependencias. **No se implementó ninguna.** Las estimaciones de mejora son
intervalos de ingeniería con incertidumbre declarada, no resultados prometidos.

## 1. Principios de secuenciación

1. Medir antes de tocar código con riesgo de integridad (BT-25).
2. Reducir trabajo repetido antes que aumentar recursos (BT-02, BT-03, BT-07).
3. Corregir planes de consulta justificados antes que crear índices por intuición (BT-10).
4. Mantener integridad: reservas, dinero, ledger e autorización nunca se
   vuelven optimistas (ver §5).
5. Todo cambio se prueba en copia aislada; no se despliega en esta auditoría.

## 2. Fase 0 — Instrumentación y reproducción (1–2 días, riesgo nulo)

| Acción | ID relacionado | Entregable | Verificación |
|---|---|---|---|
| Copia aislada del stack con variables de staging autorizadas | BT-25 | Entorno reproducible sin datos reales | Suite de benchmarks repetible |
| Timestamps en copia: `getUser`, Tx de auth, revalidación, agregación, serialización | BT-02/BT-03 | Descomposición de los 1758 ms y 7792 ms | Logging con request-id, sin secretos |
| `EXPLAIN (ANALYZE, BUFFERS)` de `readHistory`, `searchAvailability` y top-5 reporting con volumen sintético | BT-01/BT-11 | Planes y conteos | Comparación antes/después |
| `pg_stat_user_indexes` + conteos por dominio en staging (solo lectura, si se autoriza) | BT-10/BT-17 | Uso real de índices | Decisión de retirar duplicados |
| Waterfall autenticado con Playwright (sesión QA) | BT-28 | Conteo real de requests por navegación | Confirmar/negar prefetch × Auth |

**Dependencia de todas las fases posteriores.** Sin Fase 0, las mejoras de
BT-01/BT-03/BT-11 quedan como hipótesis.

## 3. Fase 1 — Quick wins de bajo riesgo (2–4 días)

| # | Acción | Impacto esperado | Riesgo | Dependencias |
|---|---|---|---|---|
| Q1 | Deduplicar `GET /v1/iam/context`: un provider compartido en `AppShell`; eliminar guards repetidos (`TeamLanding`, páginas de cliente/inventario/finanzas). | 1–2 requests menos por navegación; ~1.5–3 s menos de trabajo redundante. | Medio (menú/permisos) | Fase 0 (waterfall). |
| Q2 | Quitar `getUser()` del proxy en rutas públicas; branch sobre `next-router-prefetch`. | 1 RTT Auth menos por documento público y prefetch. | Medio (redirecciones) | Ninguna. |
| Q3 | Eliminar la doble llamada a `readCourseSessions` en `reporting/blocks.ts:237,242`. | 1 query menos por `operational`. | Bajo | Tests H09. |
| Q4 | Traducir filtros de fecha a límites UTC calculados en API (`attendance/queries.ts:45-46`). | Permite usar índices existentes; coste de escritura 0. | Medio (zona horaria) | Tests de zona. |
| Q5 | Empujar `business_id` y rango a cada rama del `UNION ALL` en `readHistory`. | Reducción grande de filas escaneadas con volumen. | Medio (cursor/orden) | Fase 0 (EXPLAIN). |
| Q6 | Estados `busy` y botones deshabilitados en `FinanceWorkspace` (apertura/cierre de caja, movimientos, obligaciones, refunds). | Feedback inmediato 0 ms; no cambia latencia real. | Bajo | Ninguna. |
| Q7 | Retirar índices duplicados R-01/R-02/R-03 solo si `idx_scan = 0`. | Menor coste de escritura. | Bajo | Fase 0 (idxstats). |
| Q8 | Excluir `/docs` fuera de staging; configurar `LOG_LEVEL` y request-id. | Menor superficie; habilita correlación. | Bajo | Decisión de Actor B. |

## 4. Fase 2 — Reutilización y caché segura (3–5 días)

| # | Acción | Impacto esperado | Riesgo | Dependencias |
|---|---|---|---|---|
| C1 | Caché de consulta en cliente con clave `(businessId, actor, capability, filtros, authorizationRevision)` y TTL corto; `no-store` solo donde sea necesario. | Navegación con datos reutilizables: objetivo ~300 ms frente a 1.5 s actuales. | **Alto** si la clave omite tenant o revisión | Q1, Fase 0, política de revocación. |
| C2 | Reutilización del actor por token/sesión con TTL corto y verificación de revocación; un único cliente GoTrue. | Quitar 1 RTT interregional por request (BT-02). | **Alto** (revocación/tenancy) | Fase 0 (tiempos), tests H01. |
| C3 | Deduplicar `databaseTouch`: una actualización de `last_seen_at` por ventana; eliminar lock redundante cuando la sesión ya existe. | Menor p95 bajo concurrencia (2590→~1800 ms hipotético). | Alto (sesión) | C2, BT-12. |
| C4 | Deduplicar *requirements* de autorización en Reporting y validar una vez por transacción. | Reducción grande del trabajo previo en H09. | Medio | Q3, tests H09. |
| C5 | Paralelizar lecturas independientes fuera de la Tx (donde no haya `FOR SHARE` sobre la misma conexión). | Menos roundtrips secuenciales. | Medio | Fase 0. |
| C6 | Paginación real y carga de solo lo visible en workspaces con `limit=100` fijo. | Menos payload y parseo; menor presión sobre DB. | Medio | C1, pruebas de UI. |

**Salvaguarda de C1/C2:** la caché nunca debe servir datos de otro
`business_id` ni después de una revocación. La clave incluye revisión y el
veredicto de autoridad se revalidó en servidor; ante duda, refetch.

## 5. Fase 3 — Correcciones estructurales de código (5–10 días)

| # | Acción | Impacto esperado | Riesgo | Dependencias |
|---|---|---|---|---|
| S1 | Reescribir `searchAvailability`: buffers por día, resolver slots en memoria, cachear negocio/política/servicios fuera del bucle. | De ~900 queries/día a decenas (incertidumbre alta hasta medir). | **Alto** (disponibilidad/doble ocupación) | Fase 0 con catálogo QA sembrado en aislado; tests H03. |
| S2 | `scrypt` asíncrono, formateadores `Intl` cacheados, hashes precomputados antes de `sort`. | Menos bloqueo del event loop. | Bajo | CPU profile local. |
| S3 | Agregar cálculo de liquidación (CTE/LATERAL) y lotes de INSERT en H08/H07/H06. | Transacciones más cortas y menos locks. | Alto (financial) | Tests H05/H08. |
| S4 | Índices justificados BT-10 (`audit_events`, `client_profiles`) y, solo tras medir, `sales.confirmed_at` y FK `settlement_id`. | Grandes mejoras en listados; evidencia 11.6→0.12 ms en 50k filas. | Bajo semánticamente; coste de escritura real | Conteos y EXPLAIN en Cloud autorizado. |
| S5 | Code-split de Supabase (solo Auth) y `dynamic()` por workspace; `React.memo` en navegación; streaming real. | Menor bundle/hidratación; LCP staff no medido aún. | Medio | Medición autenticada. |
| S6 | Arranque con `node dist/server.js` resolviendo exports de workspaces; graceful shutdown. | Menor tiempo de arranque; menos `UNKNOWN`. | Medio | Prueba aislada; no desplegar sin autorización. |

## 6. Fase 4 — Realtime selectivo (diseño ya documentado, implementación futura)

Seguir `04_REALTIME_ASSESSMENT.md`. Requiere aprobación explícita de Actor B.
Orden sugerido: outbox + publicador post-commit → canal Broadcast privado por
negocio → invalidación selectiva → reconciliación por sequence → refunds/caja
solo con refetch. **No incluir tablas financieras en `postgres_changes`.**

## 7. Qué NO optimizar con USD 0

| Problema | Razón |
|---|---|
| Suspensión de Render Free (BT-04) | Limitación del plan; solo se atenúa con calentamiento controlado, no se elimina. |
| Latencia Oregón↔Virginia (BT-05) | Cambiar región crea nuevos recursos, prohibido. Solo se reducen roundtrips. |
| PITR, SMS real, SMTP >100/día, SLA | Requieren pago o recursos nuevos; ver `06_INFRASTRUCTURE_EVOLUTION.md`. |
| Aumentar `max` del pool sin medir | Puede empeorar la saturación del pooler Free; primero reducir trabajo por request. |

## 8. Mapa de objetivos a optimizaciones

| Objetivo | Optimizaciones que lo acercan | Estado actual medido |
|---|---|---|
| Feedback visual ≤100 ms | Q6 + `setBusy` existentes | 0 ms donde hay `busy`; ausente en finanzas. |
| Navegación reutilizable ≤300 ms | Q1, Q2, C1, C6 | No medido en navegación staff; requests base ~1.5 s. Cifra de ahorro de Q1/C1 = **inferencia no aislada; acotar tras Fase 0**. |
| API consultas p95 ≤500 ms (objetivo del encargo, **condicionado a Fase 0**) | C2, C3, C4, S3, S4 | `/health` p95 483 ms (n=30); GET staff mediana 1.7–2.2 s / p95 1.88–2.24 s; Reporting mediana 6.2–7.8 s (n=30 owner-summary, resto n=10 exploratorio). El objetivo aplica a GET staff, excluyendo cold start y Reporting (presupuesto propio). |
| Mutaciones p95 ≤800 ms | C2, C3, S3, S4 | No medidas (no se ejecutaron mutaciones). |
| Sincronización p95 ≤1 s | Fase 4 | Sin mecanismo (indefinido). |
| LCP ≤2.5 s | Q2, S5 | Público 516/372 ms mediana; staff no medido. |
| INP ≤200 ms | S5 + medición | No medido. |
| CLS ≤0.1 | Sin cambios prioritarios | 0 medido en páginas públicas (móvil = emulación de viewport, no dispositivo real). |

**Origen de los umbrales:** los ocho objetivos son referencias de ingeniería
del encargo (sección 12), no resultados garantizados. LCP/INP/CLS coinciden
con los umbrales estándar de Core Web Vitals. La tabla no afirma que se hayan
alcanzado.

## 9. Criterio de "listo para optimizar"

La auditoría entrega este plan; **la implementación queda fuera de este
encargo**. Compuertas obligatorias, registradas en
`evidence/readiness-checklist.md`, todas verificables:

- **(a)** Fase 0 completa según el Anexo A (10 artefactos, `n≥10`, dos
  ejecuciones consecutivas con desviación ≤10 %). Si no se autoriza medición en
  Cloud, se ejecuta la Fase 0-bis **íntegramente local** y BT-01/03/11 siguen
  siendo hipótesis: no se promete plazo.
- **(b)** Aprobación **escrita** de Actor B en `<ticket>` que cubra el orden y
  los riesgos de **C1, C2, S1, S3, S4 y Fase 4 (Realtime)**. Actor B = rol
  decisor de producto que aprueba orden, riesgos y gasto (definición en `07`).
- **(c)** Salida de `git worktree list` y `git -C <worktree> status --short`
  confirmando que ningún archivo de las Fases 1–3 está modificado en otro
  worktree.
- **(d)** Autorización registrada para DDL y para `pg_stat_user_indexes` si se
  va a operar fuera de la copia aislada.

Sin (a)–(d), **NO iniciar**. No se autoriza despliegue ni commit de producto
dentro de este encargo; la ejecución futura ocurre en un worktree nuevo.

## Anexo A — Especificaciones accionables (corrigen las tablas resumidas)

Las tablas de las Fases 0–3 son una vista de prioridades. Las rutas, líneas y
causas exactas están en `03_BOTTLENECK_REGISTER.md` bajo el ID indicado. Este
anexo fija los criterios binarios; **sustituye** cualquier frase ambigua de las
tablas.

### A.1 Fase 0 / 0-bis

| Ítem | Criterio binario |
|---|---|
| 0a siembra | Copia aislada con ≥1 `business_id`, ≥1 servicio con `startStepMinutes=30`, ≥2 profesionales, ≥30 días de agenda y ≥2 negocios con filas en cada una de las 16 fuentes de `reporting/queries.ts:488-607`. Entregable `evidence/seed-manifest.json` con conteos. |
| 0b EXPLAIN | `evidence/explain_baseline.txt` con `EXPLAIN (ANALYZE, BUFFERS)` de las 7 consultas: `readHistory`, `searchAvailability` y los 5 bloques (`owner-summary`, `commercial`, `operational`, `interventions`, `history`). |
| 0c índices | `evidence/idx_scan.json` con `idx_scan` por índice; Q7 actúa **solo** si `idx_scan = 0`. |
| 0d waterfall QA | `evidence/qa_waterfall.json` con conteo de `/v1/iam/context` y `/auth/v1/user` en `/team`, `/availability` y `/cobro`; el script **falla si `entries.length === 0`** (corrige la anomalía de `browser_vitals.mjs`). 3 repeticiones, desviación ≤10 %. |
| 0e navegación | Baseline de `load` (mediana y p95) para esas 3 rutas con sesión QA. |
| 0f mutaciones | n≥10 en H05/H07/H08: mediana y p95 de confirmación. |
| 0g CPU | CPU profile local durante `/availability/search` y emisión de códigos. |
| 0h INP | `Event Timing` con interacción scripteda en desktop y móvil emulado. |
| 0i LCP staff | `/team` y `/availability` con sesión QA. |
| 0j stats Cloud | `pg_stat_user_indexes` solo con autorización escrita; si no, Fase 0-bis local. |

`Fase 0 completa` = los 10 artefactos en `evidence/` con `n≥10` y dos
ejecuciones consecutivas con desviación ≤10 %.

### A.2 Correcciones de Fase 1 y 2

- **Q1 (BT-07):** crear `apps/web/src/features/access/IamContextProvider.tsx`
  con React Context puro (sin librerías nuevas), exponiendo
  `{ context, revision, refresh }`. Montarlo una vez en `AppShell.tsx:45-57`;
  eliminar las llamadas en los 7 archivos de BT-07. `refresh()` se dispara por
  el evento `storage` existente (`yk-context-revision`) y por cambio de
  revisión. **Criterio:** 1 request a `/v1/iam/context` por navegación.
- **Q2 (BT-09):** en `apps/web/src/proxy.ts`, excluir `next-router-prefetch`
  del matcher, mover `getUser()` (`:43`) tras calcular `isClientPublic` y
  omitirlo en rutas públicas. No sustituir por `getSession()` sin verificación.
  **Criterio:** 0 requests a `/auth/v1/user` en rutas públicas/prefetch.
- **Q4 (BT-26):** `fromDate → >= 00:00 local convertido a UTC`;
  `toDate → < (toDate+1 día) 00:00 local convertido a UTC`, comparando
  `started_at` sin `at time zone`. **Criterio:** test con
  `America/Argentina/Buenos_Aires` y `UTC` en 23:59:59 y 00:00:00; EXPLAIN
  usa el índice sobre `started_at`.
- **C1 (BT-06): no cachear respuestas autorizadas en esta fase.** Si se
  aprueba más adelante: TTL 30 s para listas, **0** para `money.*`, `cash.*`,
  `sales.*`, `booking.*`; clave `(accessSessionId, contextRevision, capability,
  filtros)`; `X-Auth-Revision` en toda respuesta y en `/v1/iam/context`;
  revalidar `revoked_at`/`sessions_valid_after` en servidor. **Criterio:** test
  de fuga con dos `business_id` y test de revocación <1 s.
- **C2 (BT-02): conservar `getUser()` como único verificador.** No hay
  verificador JWT local en el repo; `tokenClaims` es solo correlación. El
  ahorro viene de deduplicar trabajo, no de reemplazar la firma. Reutilizar el
  singleton `supabaseAdmin` de `apps/api/src/lib/runtime.ts:33-34` en
  `client-auth/service.ts:266-268` (ya existe; no crear otro cliente).
- **C3 (BT-12): conservar `pg_advisory_xact_lock`.** Sin él, dos GET paralelos
  insertan dos sesiones (`iam.access_sessions` no tiene unique en
  `(account_id,business_id,auth_session_id)`). Eliminar solo el **doble**
  `UPDATE last_seen_at`: quitar el de `authorization.ts:140` o el de `:200`
  (`databaseTouch`) en la rama `existing[0]`. **Criterio:** una sola UPDATE por
  request y p95 ≤1800 ms a concurrencia 10 (inferencia a acotar en Fase 0).
- **C5 (BT-12/BT-27):** solo tras C3 y Fase 0; `Promise.all` exclusivamente
  para lecturas sin `FOR SHARE` sobre la misma conexión.

### A.3 Correcciones de Fase 3 y Fase 4

- **S1 (BT-01):** por día, construir intervalos `[start,end)` de reservas por
  `(business_id, service_id, staff_id)`; candidatos = pasos de
  `startStepMinutes` menos intervalos solapados; carga única de
  negocio/política/servicios. **Invariante:** output idéntico al actual sobre
  el mismo dataset (test de equivalencia a 30 días). **Criterio:** ≤50
  queries/día en el contador de Fase 0, cero diferencias, tests H03 pasan.
- **S6 (BT-13):** decisión previa = bundle con `esbuild` del entry
  `apps/api/src/server.ts` incluyendo los workspaces `@youngkingz/*` en
  `dist/server.js`; `start: node dist/server.js`, `tsx` solo en `dev`.
  **Criterio:** arranque local con build de producción <5 s y `/health` 200,
  probado en copia aislada (**no desplegar**).
- **Fase 4:** dependencia dura de C2/C4 medidos; criterios de `04` §4.7; el
  calentamiento de BT-04 es una acción separada **W1**, solo tras autorización
  y verificación de políticas de Render.
