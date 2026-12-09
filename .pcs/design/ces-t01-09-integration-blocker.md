# CES — T01.09 Integración real: bloqueo ambiental documentado (T01.09.09–T01.09.12)

Fecha: 2026-12-07. Unidad: T01.09. Estado: BLOCKED por dependencia ambiental, no por defecto de código.
Contrato: CES §§13, 22–23; CES-DEC-01/08; integración real en cuatro POV es criterio obligatorio de G01.5.

## 1. Estado de la infraestructura QA (verificado por subagente QA, read-only)

| Servicio | Puerto | Resultado | Medio de verificación |
|---|---|---|---|
| API Fastify | 4100 | 200 /health; listener PID 9792 | curl /health |
| Frontend Next.js | 3100 | 200 /login; build local preexistente 2026-12-07T18:02:34Z | curl /login |
| PostgreSQL QA | 55322 | Sin respuesta (pg_isready) | pg_isready -p 55322 |
| GoTrue/Supabase QA | 55321 | ECONNREFUSED | curl TCP 127.0.0.1:55321 |
| Docker daemon | — | Inaccesible; com.docker.service detenido | docker info |
| pg_ctl / psql | C:\Program Files\PostgreSQL\18\bin | Fuera de PATH; clúster QA no localizado | inspección de directorios |

## 2. ¿Por qué está BLOCKED (no es NOT_RUN)

T01.09 exige "Consumidores representativos de los cuatro POV integrados" con "Pruebas visuales y dinámicas ejecutadas", "Integraciones funcionales representativas comprobadas" y "Regresiones afectadas evaluadas" (§13.9, G01.5). Eso requiere:
- Lecturas y mutaciones contra backend real (API 4100 + PostgreSQL 55322).
- Autenticación de los cuatro roles (Owner, Reception, Barber, Client) vía GoTrue 55321.
- Fixtures QA reproducibles en base de datos propia (no negocio compartido 10000000-…-0001).
- Recorridos de navegador con UI + API + DB distinguidos (§13.5, Prime Browser Evidence).

Sin PostgreSQL ni GoTrue no se puede ejecutar ninguna mutación financiera/inventario/agenda ni autenticar roles. No se puede usar producción ni mocks para certificar integración funcional (§13.3: "no se permitirá usar mocks para certificar que una integración funcional está operando realmente contra el backend").

## 3. Qué SÍ se pudo verificar (evidencia parcial, no sustituye T01.09)

- Build Next.js: PASS (53 rutas).
- Typecheck @youngkingz/web y @youngkingz/ui: PASS.
- oxlint sobre archivos CES modificados: PASS (sin deny-warnings).
- Tests CES de componentes aislados (F04 selección, F08 overlays, MOT-VIEW-001 continuidad): 17/17 PASS en Chromium real (viewport 390×844, reduced motion, teclado, foco).
- Tests unitarios H01–H09 existentes: 155/155 PASS (regresión de lógica sin DB).
- Prototipos cuatro POV accesibles en navegador real (5311 Owner, 5312 Barber, 5313 Reception, 5314 Client, 5315 HomePlus); capturas y snapshots de accesibilidad obtenidos.
- Frontend QA en ejecución (3100): página de login accesible, formulario visible, sin overflow horizontal; axe 0 violaciones / 33 satisfactorias / 1 incompleta solo en esa superficie.

## 4. Qué se necesita para desbloquear T01.09

| Requisito | Detalle | Autoridad |
|---|---|---|
| PostgreSQL QA en puerto 55322 | Clúster con base youngkingz_h05_* / youngkingz_h06_* / bases QA especializadas; semillas locales-qa.sql | Operación de infraestructura local/QA aislada |
| GoTrue/Supabase QA en puerto 55321 | Auth para los cuatro roles | Operación de infraestructura local/QA aislada |
| Fixtures QA reproducibles | Owner, Receptionist, Barber, tenant 10000000-…-0001; semilla sin negocio compartido | QA aislada, documentada |
| Ejecutar tests E2E existentes | tests/h03/e2e/staff-agenda.spec.ts y similares contra API+DB real | QA + Playwright |
| Recorridos representativos CES | Owner inventario, Barber agenda/detalle, Reception caja/agenda/nuevo turno, Client storefront/reserva | QA + navegador real |

## 5. Alcance que NO está bloqueado (continúa sin DB)

- T01.01 baseline (hecho), T01.02 fuentes (hecho), T01.03 reconciliación (hecha, PARTIAL), T01.04 inventario (hecho, PARTIAL).
- T01.05 arquitectura y contratos (F04, F08, MOT-VIEW-001 definidos).
- T01.06 componentes F04, F08, F12 implementados y verificados (17/17 tests, build PASS).
- T01.07 motion y continuidad (MOT-VIEW-001 implementado).
- T01.08 contratos de composición de 7 superficies representativas (hecho).
- PCS consolidado (ces-campaign-01.md, ces-reconciliation.md, ces-inventory.md, ces-sources.json, checkpoint).

## 6. Condición de desbloqueo y siguiente acción

Cuando PostgreSQL 55322 y GoTrue 55321 estén disponibles en QA local (sin modificar producción, sin migraciones de producto, sin push/deploy), reanudar T01.09 desde:
1. Iniciar API 4100 y frontend 3100 (ya verificados activos).
2. Ejecutar tests E2E existentes contra DB real.
3. Integrar consumidores representativos de los cuatro POV con contratos canónicos.
4. Ejecutar pruebas visuales y dinámicas, accesibilidad, rendimiento y regresión.
5. Corregir hallazgos y revalidar.

Hasta entonces, T01.09 queda BLOCKED. G01 no puede emitirse como FULL PASS mientras G01.5 (Runtime Validation) permanezca BLOCKED. El veredicto honesto será PARTIAL con este bloqueo identificado, no FULL PASS.
