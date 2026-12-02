# 03 — BOTTLENECK_REGISTER

Inventario de cuellos de botella. Cada hallazgo lleva identificador, operación,
evidencia, tiempo medido (o explícitamente `no medido`), naturaleza de la causa,
gravedad, solución propuesta, coste, complejidad, riesgo de regresión, mejora
esperada con incertidumbre y dependencias.

**Convención de coste:** todo lo propuesto es USD 0; `Coste` indica coste
económico (siempre 0) y, entre paréntesis, coste de ejecución (horas de
ingeniería, coste de escritura en DB). **No se atribuyen porcentajes de
responsabilidad por capa**: no hay instrumentación que lo justifique.

## Resumen por gravedad

| Gravedad | IDs |
|---|---|
| P0 | BT-01, BT-02, BT-03, BT-04 |
| P1 | BT-05…BT-15 |
| P2 | BT-16…BT-25 |
| P3 / sin verificar | BT-26…BT-28 |

---

## BT-01 — Búsqueda de disponibilidad con N+1 por minuto de cadencia

- **Categorías:** `CODE-BACKEND`, `DATABASE`; magnitud `UNVERIFIED`.
- **Operación:** `POST /v1/public/businesses/:id/availability/search` y
  `/v1/availability/me/search` (disponibilidad de Agenda, reserva pública).
- **Evidencia:** `apps/api/src/modules/availability/queries.ts:119-123`: bucle
  por día y `for (minute=0; minute<1440; minute+=startStepMinutes)` con
  `await resolveSlot()`; `resolveSlot` (`:103-117`) ejecuta carga de negocio,
  política, servicios, candidatos y 4 conversiones temporales por iteración.
  Registro histórico `artifacts/h03/egm-audit/06_ELEPHANT_RECONCILIATION.md:183`.
- **Tiempo medido:** no medido. Cálculo estático corregido: `1440/30 = 48`
  iteraciones/día con `startStepMinutes=30` × ~9–10 SQL ≈ **432–480
  queries/día**; 30 días ≈ 13k–14.4k. El step es configurable (1–1440), por
  lo que el rango superior teórico llega a 1440 iteraciones/día.
- **Causa:** confirmada por código; magnitud e impacto en latencia = hipótesis.
- **Gravedad:** P0 (puede agotar el pool de 10 conexiones y bloquear el event loop).
- **Solución:** calcular buffers de intervalos y conflictos por día en una sola
  pasada; resolver cada `start` en memoria; cachear negocio/política/servicios
  fuera del bucle; `Promise.all` acotado solo donde no haya dependencia.
- **Coste:** 0 (2–4 días de ingeniería). **Complejidad:** alta.
- **Riesgo de regresión:** alto (toca disponibilidad e idempotencia de reservas).
- **Mejora esperada:** de cientos a decenas de queries por día con step=30;
  incertidumbre alta hasta medir con catálogo QA sembrado.
- **Dependencias:** medición controlada con datos sintéticos; tests de
  disponibilidad existentes; no tocar reglas de solapamiento.

## BT-02 — Autenticación remota repetida en cada request

- **Categorías:** `AUTH`, `CODE-BACKEND`, `NETWORK-LATENCY`.
- **Operación:** todos los endpoints staff (H01–H09).
- **Evidencia:** `apps/api/src/modules/iam/authorization.ts:102-106`
  (`getUser` en `:104`) por request; `tokenClaims` (`:35-37`) solo decodifica
  `session_id`/`iat`/`exp` **sin verificar firma** y no es autoritativo: la
  autoridad la verifica GoTrue en `:104`. `app.ts:54` y 14 módulos repiten
  `preHandler: authenticate`.
  Suite `evidence/auth_endpoints.json`.
- **Tiempo medido:** `/v1/iam/me` 1758 ms mediana, `/v1/iam/context` 1502 ms
  (n=10), frente a `/health` 211 ms. Diferencia ~1.5 s.
- **Causa:** confirmada (1 roundtrip a GoTrue por request); reparto exacto del
  tiempo entre GoTrue, SQL y red = hipótesis (sin spanning instrumentation).
- **Gravedad:** P0.
- **Solución:** caché de actor por token/sesión con TTL corto y *revocation
  check* ligero, o verificación JWT local + revisión de revisiones en DB;
  reutilizar un único cliente GoTrue; deduplicar concurrentes por JWT.
- **Coste:** 0 (2–3 días). **Complejidad:** media-alta.
- **Riesgo de regresión:** alto (revocación, tenancy, capacidades).
- **Mejora esperada:** eliminar 1 RTT interregional por request; incertidumbre
  media: la caché debe conservar revocación inmediata.
- **Dependencias:** decidir política de revocación; tests H01 de sesiones.

## BT-03 — Reporting revalida autoridad 44–55 veces por petición

- **Categorías:** `CODE-BACKEND`, `DATABASE`.
- **Operación:** `/v1/reporting/owner-summary`, `commercial`, `operational`,
  `interventions`, `history` (H09).
- **Evidencia:** `reporting/dto.ts:93-107` llama `revalidateAuthority` por
  *requirement* dentro de `begin("isolation level repeatable read")`;
  `system/operations.ts:275-327` ejecuta 4–5 queries por llamada.
  `reporting/blocks.ts:237,242` duplica `readCourseSessions`.
- **Tiempo medido:** `owner-summary` 7792 ms mediana (n=30, p95 8073 ms);
  `commercial` 5485 ms, `operational` 6180 ms, `interventions` 6439 ms
  (**n=10, exploratorio: no se derivan conclusiones cuantitativas**).
- **Causa:** confirmada por código; atribución del tiempo a revalidación vs
  agregaciones = hipótesis (sin EXPLAIN en Cloud).
- **Gravedad:** P0.
- **Solución:** deduplicar *requirements*, validar una sola vez por transacción,
  pasar al handler un actor verificado; eliminar la query duplicada; separar
  lectura de revalidación; aumentar backoff de reintentos `40001`.
- **Coste:** 0 (1–2 días). **Complejidad:** media.
- **Riesgo de regresión:** medio (autorización; requiere tests H09).
- **Mejora esperada:** reducción grande del trabajo previo a leer datos;
  incertidumbre media-alta porque la agregación `history` puede dominar.
- **Dependencias:** BT-02; tests de permisos por capability.

## BT-04 — Cold start de Render Free

- **Categorías:** `CLOUD-FREE-LIMIT`, `NETWORK-LATENCY`.
- **Operación:** primera carga del día de Web y API.
- **Evidencia:** `01_CURRENT_BASELINE.md` §6; `02_BENCHMARK_EVIDENCE.md` §3.1;
  `FREE_LIMITS.md:8` (suspensión tras 15 min).
- **Tiempo medido:** Web ~42.8 s; API sin respuesta en 70 s (latencia real ≥70 s, no determinada).
- **Causa:** confirmada (suspensión del plan Free + arranque `tsx`).
- **Gravedad:** P0 para percepción de usuario.
- **Solución dentro de USD 0:** calentamiento controlado no permanente desde
  CI/monitorización ligera (sujeto a políticas del proveedor), reducir trabajo
  de arranque, eliminar transpilación en producción (ver BT-13). No prometer SLA.
- **Coste:** 0; **Complejidad:** baja-media.
- **Riesgo de regresión:** bajo; riesgo de política de proveedor si se automatiza tráfico.
- **Mejora esperada:** solo atenúa; **no elimina** la limitación estructural.
  Incertidumbre alta sobre el efecto real del calentamiento en el plan Free.
- **Dependencias:** autorización explícita de Actor B para calentamiento
  programado; BT-13. El calentamiento no se activó en esta auditoría.

## BT-05 — Desajuste geográfico Oregón ↔ Virginia

- **Categorías:** `CLOUD-CONFIG`, `NETWORK-LATENCY`.
- **Operación:** cada autenticación y cada query del API.
- **Evidencia:** Render API `serviceDetails.region = oregon` (ambos);
  Supabase CLI `region = us-east-1`; `ARCHITECTURE.md:17`.
- **Tiempo medido:** TCP 5 ms + TLS 12 ms hasta Render; los ~1.5 s adicionales
  de requests autenticados son compatibles con RTTs cruzados, no aislados.
- **Causa:** confirmada la topología; magnitud = hipótesis.
- **Gravedad:** P1.
- **Solución sin crear recursos:** el pooler `us-east-1` **resuelve IPv4, no
  latencia** (está en la misma región que la DB y añade un salto desde Oregón);
  la única mitigación disponible es minimizar roundtrips (BT-02/BT-03/BT-07).
  Cambiar región exige crear servicios/proyectos nuevos: **fuera del alcance
  USD 0 y sin autorización**.
- **Coste:** 0 para mitigaciones de código; **Complejidad:** media.
- **Riesgo de regresión:** bajo.
- **Mejora esperada:** proporcional aroundtrips eliminados; incierta sin medición por tramo.
- **Dependencias:** BT-02, BT-03.

## BT-06 — `cache: "no-store"` en todas las lecturas del cliente

- **Categorías:** `CODE-FRONTEND`.
- **Operación:** navegación H01–H09 completa.
- **Evidencia:** `apps/web/src/lib/api/client.ts:5` (`fetch(..., cache:"no-store")`);
  `features/courses/api.ts:59`; `app/page.tsx:7`; sin `revalidate`, SWR ni React Query.
- **Tiempo medido:** indirecto: 2–11 API calls por navegación, todas repetidas
  (conteo estático, `02_BENCHMARK_EVIDENCE.md` y análisis frontend).
- **Causa:** confirmada; coste por navegación no aislado en navegador.
- **Gravedad:** P1.
- **Solución:** caché de consulta en cliente con TTL corto y clave por
  `(endpoint, actor, business, filtros)`, invalidación selectiva tras mutación;
  `revalidate` en datos públicos no sensibles. Nunca cachear respuestas
  autorizadas sin clave de tenant/sesión.
- **Coste:** 0 (2 días). **Complejidad:** media.
- **Riesgo de regresión:** alto si la clave no incluye tenant/revisión (datos stale o fugas).
- **Mejora esperada:** navegaciones con datos reutilizables bajarían de ~1.5 s
  a ~0.3 s por eliminación de auth+SQL; incertidumbre media.
- **Dependencias:** BT-02; definir política de invalidación (BT-15).

## BT-07 — Contexto IAM duplicado 2–3 veces por navegación

- **Categorías:** `CODE-FRONTEND`.
- **Operación:** `/team`, `/availability`, `/clients`, finanzas, inventario, agenda.
- **Evidencia:** `AppShell.tsx:45-57` (`api("/v1/iam/context")` en `useEffect`
  dependiente de `pathname`); `TeamLanding.tsx:13`, `TeamWorkspace.tsx:28`,
  `availability/page.tsx:6`, `AvailabilityWorkspace api.ts:18`,
  `FinanceWorkspace.tsx:46`, `InventoryWorkspace.tsx:58`.
- **Tiempo medido:** no aislado; 2–3 requests × ~1.5 s = hasta ~4.5 s de trabajo
  redundante por navegación (inferencia a partir de BT-02).
- **Causa:** confirmada (duplicidad); sobrecoste exacto = inferencia.
- **Gravedad:** P1.
- **Solución:** un único provider de contexto compartido; memoizar por
  `pathname` + revisión de autorización; eliminar guards que repiten la misma
  llamada antes de montar el workspace.
- **Coste:** 0 (1 día). **Complejidad:** baja.
- **Riesgo de regresión:** bajo-medio (menú y permisos deben seguir actualizándose).
- **Mejora esperada:** 1–2 requests menos por navegación; alta certeza estructural.
- **Dependencias:** BT-06.

## BT-08 — Fan-out y cascadas de 5–11 requests por navegación

- **Categorías:** `CODE-FRONTEND`.
- **Operación:** todas las superficies staff; peores: `/team`, `/availability`, `/cobro`.
- **Evidencia:** análisis frontend (tabla de conteo); `AvailabilityWorkspace.tsx:24-26`
  con `Promise.all` de 5 cargas y `getAvailabilityContext()` que a su vez hace 3;
  `TeamWorkspace.tsx:28-48` 8 llamadas + guard.
- **Tiempo medido:** no aislado en navegador; conteo estático 5–11 API calls
  + 1 Auth del proxy.
- **Causa:** confirmada el patrón; efecto en latencia total = inferencia.
- **Gravedad:** P1.
- **Solución:** cargar solo datos visibles, paginar, paralelizar dependencias
  independientes, eliminar guards secuenciales, precargar en el servidor.
- **Coste:** 0 (3–5 días). **Complejidad:** media.
- **Riesgo de regresión:** medio (cada workspace tiene estados propios).
- **Mejora esperada:** menor tiempo hasta datos completos; incierta sin medición de waterfall.
- **Dependencias:** BT-06, BT-07, BT-19.

## BT-09 — `getUser()` del proxy en cada documento y prefetch

- **Categorías:** `AUTH`, `CODE-FRONTEND`; prefetch `UNVERIFIED`.
- **Operación:** toda request no excluida, incluidas rutas públicas.
- **Evidencia:** `apps/web/src/proxy.ts:27-43,71`; `@supabase/auth-js` confirma
  que `getUser()` hace `GET /auth/v1/user` (network request).
- **Tiempo medido:** no aislado. Contribuye al TTFB de ~200 ms observado.
- **Causa:** confirmada la llamada; que los RSC/prefetch también la paguen = hipótesis.
- **Gravedad:** P1.
- **Solución:** excluir `next-router-prefetch` del matcher y mover `getUser()`
  (`:43`) después de calcular `isClientPublic`; omitirlo en rutas públicas y
  conservarlo en protegidas. No sustituirlo por `getSession()` sin verificación
  en servidor.
- **Coste:** 0 (1 día). **Complejidad:** baja.
- **Riesgo de regresión:** medio (redirecciones de sesión; rutas protegidas).
- **Mejora esperada:** quitar 1 Auth RTT de rutas públicas y prefetches; alta certeza.
- **Dependencias:** medición de waterfall (Fase 0 del plan); la cobertura
  incompleta del gate se describe en el análisis frontend (F3), no en BT-03.

## BT-10 — Índices ausentes en patrones de acceso confirmados

- **Categorías:** `DATABASE`.
- **Operación:** historial de pedidos, listado de clientes, reporting por período.
- **Evidencia:** `system.audit_events` solo `(business_id, occurred_at DESC)`
  (`202610280001_h01_foundation.sql:228`); `clients.client_profiles` sin índice
  de listado (`202611020001_h03_u01_clients.sql:8-25`); queries
  `orders/queries.ts:116-118` y `clients/queries.ts:34-53`. EXPLAIN en
  `02_BENCHMARK_EVIDENCE.md` §6.
- **Tiempo medido:** 32.005 → 19.390 ms (200k eventos); 11.557 → 0.116 ms
  (50k clientes), en base aislada.
- **Causa:** confirmada; magnitud en Cloud = hipótesis (volumen desconocido).
- **Gravedad:** P1.
- **Solución:** `(business_id, resource_id, occurred_at DESC) WHERE
  resource_type='PRODUCT_ORDER'` y `(business_id, lifecycle_state, updated_at
  DESC, id ASC)`; evaluar además `sales.confirmed_at` y FK `settlement_id`
  solo tras medir.
- **Coste:** 0 (1 B-tree por escritura en cada tabla). **Complejidad:** baja.
- **Riesgo de regresión:** bajo (índices no cambian semántica); coste de escritura real.
- **Mejora esperada:** alta en listados grandes; incierta en staging casi vacío.
- **Dependencias:** conteos por dominio y `pg_stat_user_indexes` en Cloud.

## BT-11 — `reporting/history` sin pushdown de tenant/fecha

- **Categorías:** `DATABASE`, `CODE-BACKEND`.
- **Operación:** `/v1/reporting/history` (H09).
- **Evidencia:** `reporting/queries.ts:488-607`: 16 fuentes unidas por
  15 operadores `UNION ALL`,
  con `WHERE business_id` y rango aplicados en CTE `scoped` **después** de la
  unión; tres `NOT EXISTS` correlacionados sobre `audit_events`.
- **Tiempo medido:** endpoint 2311 ms mediana (**n=10, exploratorio**); coste
  de la query no aislado.
- **Causa:** confirmada por estructura SQL; seq scans = hipótesis sin EXPLAIN de esa query.
- **Gravedad:** P1.
- **Solución:** empujar `business_id`, rango `[from,to)` y scope a cada rama;
  eliminar filtros booleanos constantes; medir antes de crear índices por fuente.
- **Coste:** 0 (1 día). **Complejidad:** media-alta.
- **Riesgo de regresión:** medio (paginating/cursor debe conservar orden y semántica `coalesce`).
- **Mejora esperada:** alta con volumen; incierta sin datos representativos.
- **Dependencias:** dataset sintético multi-business.

## BT-12 — Degradación bajo concurrencia moderada

- **Categorías:** `CODE-BACKEND`, `DATABASE`.
- **Operación:** cualquier request autenticado; UI con varios GET paralelos.
- **Evidencia:** `evidence/iam_me_conc_*.json`; `authorization.ts:127-153,200`
  (advisory lock + doble `UPDATE last_seen_at`); `reporting/dto.ts:68-78` documenta
  fallos `40001` por `FOR SHARE` concurrente; pool `max:10`.
- **Tiempo medido:** 1758 ms (1) → 2328 ms (5) → 2590 ms (10); p95 4608 ms (10).
- **Causa:** confirmado el patrón de código; atribución exclusiva al lock = hipótesis.
- **Gravedad:** P1.
- **Solución:** deduplicar `databaseTouch` (una sola actualización por request o
  por ventana de tiempo), eliminar lock cuando la sesión ya existe, separar
  lecturas de escrituras, limitar fan-out del frontend.
- **Coste:** 0 (1–2 días). **Complejidad:** media.
- **Riesgo de regresión:** alto (sesión, revocación).
- **Mejora esperada:** reducción de p95 bajo carga; alta certeza direccional.
- **Dependencias:** BT-02, BT-07, BT-08.

## BT-13 — Transpilación `tsx` en el arranque de producción

- **Categorías:** `CLOUD-CONFIG`, `CODE-BACKEND`.
- **Operación:** arranque de la API, especialmente tras suspensión.
- **Evidencia:** `apps/api/package.json:6-13` (`start: tsx src/server.ts`);
  `render.yaml:12-14`; `ARCHITECTURE.md:28-33` (decisión documentada).
- **Tiempo medido:** no separado del cold start (BT-04).
- **Causa:** confirmada; magnitud = hipótesis.
- **Gravedad:** P1.
- **Solución:** resolver exports de workspaces a JS publicado o bundles, y
  arrancar con `node dist/server.js`; mantener `tsx` solo en desarrollo.
- **Coste:** 0 (2 días). **Complejidad:** media.
- **Riesgo de regresión:** medio (resolución de workspaces TS).
- **Mejora esperada:** reducir tiempo de arranque; incierta sin medición separada.
- **Dependencias:** prueba en entorno aislado, no en el servicio desplegado.

## BT-14 — Bloqueos sincrónicos del event loop

- **Categorías:** `CODE-BACKEND`.
- **Operación:** emisión/verificación de códigos de recuperación, disponibilidad,
  ordenación determinista de candidatos.
- **Evidencia:** `client-auth/service.ts:26-28,102-115,320-324` (`scryptSync`
  ×8); `availability/temporal.ts:94-110,128-142` (13 `Intl.DateTimeFormat` por
  conversión); `temporal.ts:155-161` (SHA256 dentro del comparador de `sort`).
- **Tiempo medido:** no medido (sin CPU profile).
- **Causa:** confirmada por código; magnitud = hipótesis.
- **Gravedad:** P1 (en combinación con BT-01).
- **Solución:** `scrypt` asíncrono, cachear formateadores por zona, precomputar
  hashes antes de `sort`.
- **Coste:** 0 (1 día). **Complejidad:** baja.
- **Riesgo de regresión:** bajo (mismos algoritmos).
- **Mejora esperada:** menos bloqueo del único hilo; incierta sin perfil.
- **Dependencias:** CPU profile local.

## BT-15 — Ausencia total de sincronización entre dispositivos

- **Categorías:** `REALTIME`, `UX-PERCEIVED`.
- **Operación:** reservas, atención, pedidos, stock, caja, reporting.
- **Evidencia:** 0 usos de `.channel(`, `postgres_changes`, `broadcast`,
  `setInterval`, `refetchOnWindowFocus`; único `storage` event en
  `AppShell.tsx:59` para revisión de contexto; ver `04_REALTIME_ASSESSMENT.md`.
- **Tiempo medido:** no aplicable (no hay mecanismo).
- **Causa:** confirmada (no existe).
- **Gravedad:** P1 para la experiencia multidispositivo; no es causa de latencia de request.
- **Solución:** ver propuesta `04_REALTIME_ASSESSMENT.md`; no implementar en esta auditoría.
- **Coste:** 0 para diseño; **Complejidad:** alta.
- **Riesgo de regresión:** alto si se publican datos sensibles o se invalidan mal cachés.
- **Mejora esperada:** objetivo p95 ≤1 s entre dispositivos; incierta, depende de diseño.
- **Dependencias:** BT-06 (caché e invalidación), política RLS/tenant.

## BT-16 — Sin actualizaciones optimistas y feedback ausente en finanzas

- **Categorías:** `UX-PERCEIVED`, `CODE-FRONTEND`.
- **Operación:** caja, movimientos, obligaciones, refunds; resto de mutaciones.
- **Evidencia:** 0 `optimistic`/`setQueryData` en apps; `FinanceWorkspace.tsx:154-181,425-446,511-525`
  sin `busy` ni botones deshabilitados antes del `await`; mensajes de éxito
  siempre después de la respuesta (`UX-07`).
- **Tiempo medido:** feedback inmediato 0 ms donde hay `setBusy`; ausente en finanzas.
- **Causa:** confirmada.
- **Gravedad:** P2.
- **Solución:** estados `busy` locales en finanzas; optimismo reversible **solo**
  en borradores y carrito; mantener confirmación obligatoria en dinero,
  reservas e inventario.
- **Coste:** 0 (1 día). **Complejidad:** baja.
- **Riesgo de regresión:** bajo si no se muestra "confirmado" prematuramente.
- **Mejora esperada:** percepción inmediata; no cambia latencia real.
- **Dependencias:** ninguna.

## BT-17 — Índices redundantes

- **Categorías:** `DATABASE`.
- **Operación:** escrituras de ventas, pagos y reservas.
- **Evidencia (IDs de la auditoría PostgreSQL previa: R-01/R-02/R-03):** `sale_lines_sale` duplica UNIQUE `(business_id,sale_id,revision,position)`;
  `money_components_operation` duplica UNIQUE `(business_id,money_operation_id,position)`;
  `booking_reservations_staff_date` es prefijo de `..._staff_date_status`.
- **Tiempo medido:** no medido; coste de escritura extra por fila.
- **Causa:** confirmada en el dump; ahorro real no medido.
- **Gravedad:** P2.
- **Solución:** retirar los duplicados tras verificar `idx_scan = 0` en Cloud.
- **Coste:** 0. **Complejidad:** baja.
- **Riesgo de regresión:** bajo; requiere verificar que ningún plan use el índice corto.
- **Mejora esperada:** menor coste de escritura; alta certeza estructural.
- **Dependencias:** `pg_stat_user_indexes`.

## BT-18 — Transacciones largas y loops de mutación (H08/H07/H06)

- **Categorías:** `CODE-BACKEND`, `DATABASE`.
- **Operación:** `calculateEstimate`, `closeSettlement`, cancelación de curso,
  creación de pedidos, resolución de stock.
- **Evidencia:** `settlement/attribution.ts:39-165` (3 queries por venta
  `COLLECTED`); `settlement/close.ts:23-92` (4 locks + revalidación al final);
  `courses/commands.ts:110-131` (~4×N); `orders/domain.ts:105-142,194-204`.
- **Tiempo medido:** no medido por endpoint H08 (no se ejecutaron mutaciones).
- **Causa:** confirmada por código.
- **Gravedad:** P2.
- **Solución:** agregar en una query con CTE/LATERAL; insertos en lote; acortar
  ventanas de lock; revalidar antes de escribir.
- **Coste:** 0 (3 días). **Complejidad:** alta.
- **Riesgo de regresión:** alto (financiero/ledger).
- **Mejora esperada:** menor latencia y contención; incierta sin medición.
- **Dependencias:** tests H05/H08 de integridad.

## BT-19 — `select *` sin límite y UNION sin poda

- **Categorías:** `DATABASE`, `CODE-BACKEND`.
- **Operación:** historial de reservas, transiciones de pedido, auditoría.
- **Evidencia:** `app.ts:92` (proyección explícita **sin `LIMIT`**, no es
  `select *`), `booking/routes.ts:320` y `orders/queries.ts:116-118`
  (`select *` sin límite), `reporting/queries.ts:488-626` (BT-11).
- **Tiempo medido:** no aislado.
- **Causa:** confirmada; impacto = hipótesis.
- **Gravedad:** P2.
- **Solución:** limitar, proyectar columnas necesarias y paginar por cursor.
- **Coste:** 0. **Complejidad:** baja.
- **Riesgo de regresión:** bajo (verificar contratos de historial).
- **Mejora esperada:** payloads menores y menos trabajo en DB.
- **Dependencias:** contratos H03/H06/H09.

## BT-20 — Listados fijos `limit=100` sin paginación real

- **Categorías:** `CODE-FRONTEND`, `DATABASE`.
- **Operación:** catálogo, profesionales, finanzas, stock, bookings, cursos.
- **Evidencia:** análisis frontend §2.6; `finance/api.ts:66-96`,
  `agenda/api.ts:123`, `courses/api.ts:16` sin límite.
- **Tiempo medido:** no aislado; más bytes y parseo.
- **Causa:** confirmada.
- **Gravedad:** P2.
- **Solución:** cursor + filtros en servidor; cargar solo lo visible.
- **Coste:** 0 (2 días). **Complejidad:** media.
- **Riesgo de regresión:** medio (workspaces con estado local).
- **Mejora esperada:** menos payload; incierta sin medición de bytes en navegador.
- **Dependencias:** BT-08.

## BT-21 — Bundle grande y sin streaming real

- **Categorías:** `CODE-FRONTEND`.
- **Operación:** primera carga y navegación a workspaces pesados.
- **Evidencia:** `route-bundle-stats.json` 0.76–0.95 MB First Load JS;
  chunk de 258 KB con Supabase completo; 0 usos de `dynamic()`, `React.memo`,
  `generateMetadata`, `loading.tsx`; `Suspense` envuelve componentes cliente.
- **Tiempo medido:** LCP público 516/372 ms (mediana); no se midió LCP de
  workspaces autenticados.
- **Causa:** confirmada por artefacto/código; impacto en rutas staff = inferencia.
- **Gravedad:** P2.
- **Solución:** dividir import de Supabase (solo Auth), code-split por workspace,
  streaming de Server Components, memoizar lista de navegación.
- **Coste:** 0 (2–3 días). **Complejidad:** media.
- **Riesgo de regresión:** medio (hidratación).
- **Mejora esperada:** menor coste de hidratación; incierta sin medición autenticada.
- **Dependencias:** medición con sesión QA en navegador.

## BT-22 — Ausencia de graceful shutdown

- **Categorías:** `CODE-BACKEND`.
- **Operación:** suspensión/reinicio de la API con transacciones en vuelo.
- **Evidencia:** `apps/api/src/server.ts:1-5` sin `SIGTERM`/`app.close()`.
- **Tiempo medido:** no aplicable.
- **Causa:** confirmada.
- **Gravedad:** P3.
- **Solución:** manejar señales, cerrar Fastify y el pool; confiar en idempotencia.
- **Coste:** 0 (horas). **Complejidad:** baja.
- **Riesgo de regresión:** bajo.
- **Mejora esperada:** menos operaciones `UNKNOWN`; no cambia latencia media.
- **Dependencias:** none.

## BT-23 — `/docs` expuesto y RLS sin políticas

- **Categorías:** `CLOUD-CONFIG`, `DATABASE`.
- **Operación:** superficie pública de información; aislamiento multi-business.
- **Evidencia:** `app.ts:43-44` (Swagger incondicional); 68 tablas con RLS y
  0 `CREATE POLICY`; `ARCHITECTURE.md:55-60`.
- **Tiempo medido:** no aplicable (no es latencia).
- **Causa:** confirmada.
- **Gravedad:** P2 (seguridad/tenant, no rendimiento).
- **Solución:** deshabilitar `/docs` fuera de staging; definir políticas RLS por
  `business_id` antes de cualquier multi-tenancy real.
- **Coste:** 0 (1 día) para `/docs`; RLS requiere diseño y pruebas.
- **Complejidad:** baja / alta.
- **Riesgo de regresión:** bajo para `/docs`; alto para RLS mal diseñado.
- **Mejora esperada:** reducción de superficie; sin mejora de latencia.
- **Dependencias:** decisión de arquitectura SaaS.

## BT-24 — Múltiples llamadas remotas a GoTrue en flujos cliente

- **Categorías:** `AUTH`.
- **Operación:** cambio de contraseña y recuperación de cliente.
- **Evidencia:** `client-auth/service.ts:265-300` (**4** llamadas al proveedor:
  `signInWithPassword` `:269`, `signOut` local `:273`, `admin.updateUserById`
  `:278`, `admin.signOut` global `:293`; no hay `getUser` en ese archivo) y
  `:302-358` (4+N); `createClient` nuevo por request en `:266-268`.
- **Tiempo medido:** no medido (no se ejecutaron mutaciones).
- **Causa:** confirmada por código.
- **Gravedad:** P2.
- **Solución:** reutilizar cliente, agrupar operaciones del proveedor, mover
  efectos externos tras commit (ya parcial) y reportar `UNKNOWN` con recuperación.
- **Coste:** 0 (1 día). **Complejidad:** media.
- **Riesgo de regresión:** alto (seguridad de cuenta).
- **Mejora esperada:** menos RTTs; incierta sin medición.
- **Dependencias:** tests H03 cliente.

## BT-25 — Sin instrumentación de tiempos internos ni correlación

- **Categorías:** `CODE-BACKEND`, `CLOUD-CONFIG`; `UNVERIFIED` parcial.
- **Operación:** toda medición causal.
- **Evidencia:** `app.ts:41` logger Pino sin `LOG_LEVEL`, sin `genReqId`;
  `operationId` solo en mutaciones; `/metrics` de Render → 404.
- **Tiempo medido:** no aplicable.
- **Causa:** confirmada la ausencia.
- **Gravedad:** P2 (impide atribuir los ~1.5 s y los 7.8 s por capa).
- **Solución:** instrumentación mínima temporal en copia aislada: timestamps
  antes/después de `getUser`, de la Tx de auth, de revalidación y de agregación;
  request-id; contador de queries por request.
- **Coste:** 0 (1 día en copia aislada). **Complejidad:** baja.
- **Riesgo de regresión:** nulo si no se despliega.
- **Mejora esperada:** convierte hipótesis en evidencia; no mejora latencia por sí sola.
- **Dependencias:** autorización para instrumentar copia; no desplegar.

## BT-26 — Expresiones sobre columna que anulan índices

- **Categorías:** `DATABASE`.
- **Operación:** asistencia por fecha local, reporting por `coalesce`.
- **Evidencia:** `attendance/queries.ts:45-46` (`started_at at time zone
  (select timezone ...)::date`); `reporting/queries.ts:64-66,87-89`
  (`coalesce(resolved_at, created_at)`); índices existentes sobre `created_at`.
- **Tiempo medido:** no medido.
- **Causa:** confirmada el desajuste; impacto = hipótesis.
- **Gravedad:** P3.
- **Solución:** calcular límites UTC en la API y comparar la columna directamente
  (coste 0) antes de proponer índices de expresión.
- **Coste:** 0. **Complejidad:** baja.
- **Riesgo de regresión:** medio (semántica de zona horaria).
- **Mejora esperada:** uso de índices existentes; incierta sin volumen.
- **Dependencias:** tests de zona horaria.

## BT-27 — Pool de 10 conexiones sin ajuste

- **Categorías:** `DATABASE`, `CLOUD-CONFIG`.
- **Operación:** concurrencia de la instancia única del API.
- **Evidencia:** `packages/database/src/index.ts:9-12` (`max:10, prepare:false`).
- **Tiempo medido:** degradación observada en BT-12; atribución al pool no aislada.
- **Causa:** hipótesis (no hay métricas de conexiones).
- **Gravedad:** P3.
- **Solución:** reducir trabajo por request y fan-out antes de subir `max`;
  medir saturación con instrumentación temporal.
- **Coste:** 0. **Complejidad:** baja.
- **Riesgo de regresión:** bajo.
- **Mejora esperada:** menos espera de conexión; incierta.
- **Dependencias:** BT-25.

## BT-28 — Prefetch/RSC no verificado en runtime

- **Categorías:** `CODE-FRONTEND`, `AUTH`; `UNVERIFIED`.
- **Operación:** navegación por los 29 enlaces de `AppShell.tsx:63`.
- **Evidencia:** 0 usos de `prefetch={false}`; hipótesis de que los RSC prefetch
  pasan por el matcher de `proxy.ts`.
- **Tiempo medido:** no medido; no se capturó tráfico autenticado en navegador.
- **Causa:** hipótesis.
- **Gravedad:** P3.
- **Solución:** capturar waterfall con sesión QA en navegador; decidir con evidencia.
- **Coste:** 0. **Complejidad:** baja.
- **Riesgo de regresión:** nulo (solo medición).
- **Mejora esperada:** evitaría Auth requests innecesarios si se confirma.
- **Dependencias:** BT-25 y sesión QA en navegador.

## Notas de atribución

- No se calculó "% de responsabilidad" por capa: los tiempos medidos son
  totales de endpoint y no están descompuestos por GoTrue/SQL/red.
- Las causas `CLOUD-FREE-LIMIT` (BT-04) y `NETWORK-LATENCY`/`CLOUD-CONFIG`
  (BT-05) son estructurales; las de código se pueden corregir con USD 0.
- `BT-15` y `BT-16` afectan a percepción/consistencia, no a la latencia de una
  request individual.
