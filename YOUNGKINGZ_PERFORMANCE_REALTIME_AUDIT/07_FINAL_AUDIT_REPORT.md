# 07 — FINAL_AUDIT_REPORT

Informe consolidado para **Actor B**. Fecha de emisión: 2026-11-27.
Paquete: `YOUNGKINGZ_PERFORMANCE_REALTIME_AUDIT/`.
Este documento es el árbitro de las contradicciones detectadas en la revisión.

## 0. Alcance, destinatario y glosario (autocontención)

- **Actor B:** rol decisor de producto que aprueba el orden de ejecución, los
  riesgos de seguridad/integridad y cualquier gasto. Es el destinatario de las
  decisiones diferidas en este paquete. No se aprobó ninguna implementación.
- **Encargo P01:** auditoría global de rendimiento CURRENT con presupuesto
  USD 0; prohibiciones: contratar, migrar, cambiar DNS, desplegar, modificar
  datos reales o reglas H01–H09, debilitar seguridad, exponer credenciales,
  interferir worktrees, implementar optimizaciones o hacer commits de producto.
- **H01–H09:** hitos funcionales del producto (identidad, negocio, agenda,
  inventario, finanzas, pedidos, cursos, economía del personal y reporting).
- **P01:** esta auditoría de rendimiento; `U01/U03`: paquetes de verificación
 /base mencionados en los worktrees.
- **GoTrue:** servicio de autenticación de Supabase. **RSC:** React Server
  Components de Next.js. **RLS:** *Row Level Security* de PostgreSQL.
  **IAM:** *Identity and Access Management*. **TTFB:** *Time to First Byte*.
  **LCP/CLS/INP:** *Largest Contentful Paint / Cumulative Layout Shift /
  Interaction to Next Paint*. **RTT:** *Round-Trip Time*.
- **QA:** entorno y negocio de prueba aislado (`Young Kingz QA`), sin usuarios
  reales. **PERF-xx / UX-xx / R-01…:** identificadores de exploraciones y de la
  auditoría PostgreSQL previa citadas en `03`; las descripciones en una línea
  están en los hallazgos de `03` y en el registro de críticas de este documento.
- **Umbrales de rendimiento:** referencias de ingeniería del encargo (§12),
  no resultados garantizados; LCP/INP/CLS coinciden con Core Web Vitals.

## 1. Resumen ejecutivo

1. **Línea base reproducible:** Web y API están desplegadas desde el commit
   `96478d3`, con `autoDeploy=no`. El worktree Cloud local (`03dfb2b`) está 4
   commits por delante, pero solo con scripts/documentación: `apps/` es
   idéntico al despliegue. `3406bff` ≡ `dccf740` (H09 final): no hay brecha
   funcional pendiente que explique la lentitud.
2. **Lo que es del usuario final:** cold starts reales de ~42.8 s (Web) y
   sin respuesta en 70 s (API); GET staff de 1.5–1.8 s; Reporting de
   6.2–7.8 s; ausencia total de sincronización entre dispositivos.
3. **Lo que es de nuestro código:** autenticación remota por request
   (BT-02), 9–12 SQL + doble `UPDATE` y lock por request (BT-12), 44–55
   revalidaciones por endpoint H09 (BT-03), N+1 de disponibilidad (BT-01),
   `no-store` global, contexto duplicado 2–3× y fan-out 5–11 requests por
   navegación (BT-06/07/08), índices ausentes y `UNION ALL` sin pushdown
   (BT-10/11).
4. **Lo que es de infraestructura:** Render Free en Oregón con suspensión por
   inactividad y Supabase Free en Virginia; el pooler arregla IPv4, **no**
   latencia. Sin CPU/memoria consultables (404 en `/metrics`).
5. **Lo que es límite Free puro:** suspensiones, 2 emails/h, sin PITR, 500 MB,
   pausa semanal, cupo de proyectos/canales no verificado.
6. **Con USD 0 se puede** quitar trabajo repetido, deduplicar autorización,
   corregir planes de consulta justificados, reducir fan-out y mejorar
   feedback. **No se puede** eliminar el cold start ni el RTT interregional.
7. **No se implementó nada.** No se tocó código productivo, infraestructura,
   DNS, datos reales ni worktrees.

## 2. Hallazgos priorizados (consolidado)

| Prioridad | IDs | Hecho medido o verificado | Acción principal |
|---|---|---|---|
| P0 | BT-04 | Web fría 42.8 s; API sin respuesta en 70 s | Reducir trabajo de arranque (BT-13); calentamiento solo si se autoriza. |
| P0 | BT-02, BT-12 | `/v1/iam/me` 1758 ms mediana; p95 4608 ms con 10 concurrentes | Deduplicar auth sin eliminar `getUser`; quitar el doble `last_seen_at` conservando el lock. |
| P0 | BT-03 | `owner-summary` 7792 ms (n=30) | Validar una vez por transacción; deduplicar requirements. |
| P0 | BT-01 | ~432–480 SQL/día (step=30) calculadas, no medidas | Reescribir disponibilidad con buffers por día; test de equivalencia. |
| P1 | BT-10 | 11.557 → 0.116 ms en 50k filas (aislado) | Crear los dos índices justificados, solo tras medir en Cloud. |
| P1 | BT-06/07/08 | 2–11 requests/nav (estático) | Provider IAM compartido; caché segura condicionada; paginación. |
| P1 | BT-15 | 0 canales, 0 polling, 0 refetch | Diseño de Broadcast post-commit con plan B (ver `04`). |
| P2 | BT-16 | Sin optimismo; finanzas sin `busy` | Estados `busy`; nunca confirmar antes del COMMIT. |
| P2 | BT-23 | 68 tablas con RLS y 0 políticas | Aislamiento por tenant antes de producción comercial. |

**Atribución:** no se publica porcentaje de responsabilidad por capa. Los
tiempos son totales de endpoint y no están descompuestos entre GoTrue, SQL y
red (BT-25). La recomendación de priorizar código se sostiene en la
**propiedad** de los defectos y en la evidencia estructural, no en una
atribución cuantitativa no instrumentada.

## 3. Cobertura de dominios y POV

| Dominio | Cobertura real | Bloqueante / pendiente |
|---|---|---|
| H01 Identidad | API autenticada medida (`iam/me`, `context`, `permissions`); proxy auditado | Waterfall de navegación con sesión QA (Fase 0d). |
| H02 Negocio | Código y endpoints `schedules/team`, `catalog` auditados | Medición autenticada en navegador. |
| H03 Agenda | `staff/bookings` medido (1722 ms); `availability/search` por código | Catálogo QA sin servicios → sin medición runtime. |
| H04 Inventario | Código y planes de índice; `/v1/inventory/items` dio 404 (ruta inexistente) | Medir `GET /v1/inventory` con datos sembrados. |
| H05 Finanzas | `/v1/sales` medido (1594 ms); mutaciones **no ejecutadas** | n≥10 de confirmación en aislado. |
| H06 Pedidos | `/v1/orders` medido (1741 ms) | Mutaciones y concurrencia con stock. |
| H07 Cursos | `/v1/courses` medido (n=10, exploratorio) | Repetir n=30. |
| H08 Economía | Solo código (loops y locks) | Medición de `estimate`/`close` en aislado. |
| H09 Reporting | 5 endpoints medidos; `owner-summary` n=30, resto n=10 | EXPLAIN de `readHistory` con volumen. |
| POV Dueño/Recepción/Barbero | Vía API QA y análisis de workspaces | No se ejecutó login en navegador por POV. |
| POV Cliente/Invitado | 4 páginas públicas, 24 cargas desktop+móvil emulado | Móvil real, INP y pantallas autenticadas móviles: no medidos. |

## 4. Críticas EGM ejecutadas y resultados

Se ejecutaron **seis** críticas EGM especializadas y **cuatro** exploraciones
de código (estas últimas, agentes `explore`, no EGM). Todas en modo solo lectura.

| Crítica | Foco solicitado | Veredicto del agente | Resultado aplicado |
|---|---|---|---|
| `egm-design` | Arquitectura, escalabilidad SaaS, contradicciones | **R1_REQUIRED** (12 hallazgos, 3 P0) | Corregida atribución causal en `06`; Realtime unificado a Broadcast sin `since`; publicador en proceso; criterios en steady-state; añadido modelo de capacidad §7. |
| `egm-codebase-details` | Exactitud de evidencia y código | **R1_REQUIRED** (20 hallazgos; 1 blocker) | Verificado `tsx` en `96478d3` (el agente leyó por error el árbol H09); corregidos unidad 42.809 ms→42.8 s, +32/+47 %, iteraciones 96→48, líneas `getUser`, 5→4 llamadas GoTrue, doble conteo TCP, mediana superior, índice de evidencia y bundle copiado con hash. |
| `egm-comprehension` | Comprensión y experiencia móvil | **R1_REQUIRED** (20 hallazgos) | Añadidos glosario, definición de Actor B, origen de umbrales, advertencia de móvil emulado y de pantallas staff no medidas, errores de consola no instrumentados. |
| `egm-zoom-out` | Simplicidad, caché/auth, concurrencia, reutilización | **R1_REQUIRED** (12 hallazgos, 2 blockers) | C1 pasó a «no cachear respuestas autorizadas en esta fase»; C2 conserva `getUser`; C3 conserva el lock y elimina solo el doble UPDATE; C5 condicionado; se reutilizan `supabaseAdmin` y `system.audit_events` en vez de crearlos. |
| `egm-inventive-catalyst` | Contradicciones TRIZ | **R1_REQUIRED** (6 hallazgos) | Calentamiento declarado como opción no autorizada; Broadcast marcada como «no dimensionada» con plan B; `authorizationRevision` propagada por `X-Auth-Revision`; estado `UNKNOWN` convertido en «verificando…». |
| `egm-implementation-readiness` | Accionabilidad del plan | **BLOCKED** (17 hallazgos) | Añadido Anexo A con 10 artefactos de Fase 0, criterios binarios, archivos exactos, gates (a)–(d) y worktree futuro. La compuerta externa sigue pendiente: **no se inicia implementación**. |

Notas de validez:

- Los agentes EGM no pudieron leer el worktree Cloud por permiso de directorio
  externo denegado; basaron sus citas de código en el árbol H09 (`dccf740`).
  La discrepancia crítica (`start: tsx` vs `node dist/server.js`) se resolvió
  con `git show` directo sobre `96478d3` y `dccf740` (§1).
- Las cuatro exploraciones `explore` (frontend, backend, PostgreSQL, Realtime/UX)
  aportaron las citas `archivo:línea` usadas en `03` y `04`; no emitieron
  veredicto EGM.
- No se ejecutaron `egm-structural` ni `egm-style`: el formato y el estilo se
  revisaron durante la consolidación, pero no se registran como críticas EGM
  ejecutadas.

## 5. Reconciliación de contradicciones

| Contradicción | Resolución |
|---|---|
| «La mayor parte del tiempo es código» vs «atribución no instrumentada» | `06` ahora distingue propiedad presupuestaria de atribución causal; `05` etiqueta las cifras como inferencias. |
| `tsx` en despliegue vs `node dist` en H09 | Verificado por commit: desplegado = `tsx`; H09 = `node dist`. `01` lo documenta. |
| Realtime con `since`/outbox vs Broadcast sin replay | Se elige Broadcast; sin `since`; fuente durable = `system.audit_events`; reconexión = refetch completo. |
| Publicador sin anfitrión vs USD 0 | Publicador en proceso en Fastify; sin servicio nuevo; suspensión excluida del SLO. |
| Caché con `authorizationRevision` que solo se obtiene con la request que se quiere quitar | `X-Auth-Revision` en respuestas y `/v1/iam/context`; si es desconocida → refetch obligatorio. |
| «Eliminar lock» vs inserciones duplicadas de sesión | Se conserva el lock; se elimina solo el doble `UPDATE last_seen_at`. |
| `getUser()` sustituido por JWT local vs seguridad | Se conserva `getUser()`; `tokenClaims` es solo correlación no autoritativa. |
| p95 692 ms del dominio atribuido al servicio | Es un outlier de TCP del cliente; p95 de servicio 274/483 ms. |
| 96 iteraciones/día de disponibilidad | Corregido a 48 con step=30. |
| «Sin errores de consola» no instrumentado | Reformulado como «sin errores de navegación»; consola sin verificar. |
| Índice de evidencia con archivos inexistentes | Eliminados; `route-bundle-stats.json` copiado con SHA256. |
| `USD 0` vs coste de índices | Aclarado: coste facturado cero, coste de recurso real. |

## 6. Limitaciones y comprobaciones pendientes

- **Sin instrumentación interna** en Cloud: no se separa GoTrue/SQL/red en los
  1758 ms y 7792 ms (BT-25). Condiciona la atribución causal.
- **Sin CPU/memoria** de Render (`/metrics` 404) y sin métricas del pooler.
- **Sin `availability/search` con datos**: catálogo QA vacío; sembrar sería una
  mutación no autorizada aquí.
- **Sin navegación staff en navegador**: conteo de requests deducido del código;
  la hipótesis de prefetch RSC (BT-28) sigue sin verificar.
- **Sin móvil real**: emulación de viewport, sin throttling ni interacción; INP
  no medido; LCP staff no medido.
- **Sin two-session test** de Realtime: no existe mecanismo que medir.
- **Sin cupos Realtime** verificados; sin enumerar las 29 tablas sin RLS.
- **Sin LOCAL build/PostgreSQL local en ejecución**: se usó el artefacto `.next`
  y el stack local solo para EXPLAIN en base aislada. Toda medición Cloud es
  sobre build de producción desplegado (no se comparó un servidor de
  desarrollo contra producción).
- El plan de optimización **no está autorizado para ejecutarse**: requiere
  Fase 0, aprobación escrita y compuerta de worktrees (Anexo A de `05`).

## 7. Criterio de aceptación evaluado

| Criterio del encargo | Estado |
|---|---|
| Baseline reproducible | **Sí**: commits, deploys, regiones y comandos verificados. |
| Distinguir problemas Cloud y de programación | **Sí**, con matiz: propiedad separada; atribución de tiempo no instrumentada. |
| Todos los dominios y POV evaluados o bloqueantes documentados | **Sí con bloqueantes documentados** (§3). |
| Cuellos de botella respaldados por evidencia | **Sí** (HTTP, navegador, EXPLAIN y código). |
| Comportamiento Realtime actual evaluado | **Sí** (ausencia verificada y propuesta no implementada). |
| Plan priorizado de optimización gratuita | **Sí**, con Anexo A accionable y gates. |
| Limitaciones que requieren mejores recursos | **Sí** (`06`). |
| Código productivo e infraestructura preservados | **Sí**: `git status` limpio en los worktrees inspeccionados; sin commits, push, despliegue ni DDL remoto. |

## 8. Veredicto

**`P01 — PERFORMANCE AUDIT COMPLETE / READY FOR OPTIMIZATION PLANNING`**

Se emite porque la evidencia justifica la completitud de la **auditoría** y
de la **planificación**, no la resolución de los problemas. Queda explícito
que:

- no se solucionó ningún problema de rendimiento;
- las optimizaciones están **planeadas pero no implementadas**;
- los pendientes de medición (Fase 0, móvil autenticado, Realtime, cupos y
  capacidad por negocio) deben cerrarse antes de prometer objetivos numéricos;
- cualquier implementación futura requiere aprobación de Actor B y un
  worktree separado del encargo de auditoría.

Firmado: paquete `YOUNGKINGZ_PERFORMANCE_REALTIME_AUDIT/`, 2026-11-27.
