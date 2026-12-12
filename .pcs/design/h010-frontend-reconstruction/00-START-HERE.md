# H010 — Frontend Reconstruction · Punto de entrada (DRY RUN COMPLETADO)

> Campaña: H010 / CES / Campaña 01 · Contrato maestro V1.0 ratificado por Actor A · Estado: DRY RUN COMPLETADO — Pre-Implementation Readiness Gate 24/24 PASS — Ready to Implement.

## 1. Objetivo de este documento

Ser el único punto de entrada para un agente nuevo que deba ejecutar la reconstrucción del frontend de AgendaTuTurno tras este dry run. Aquí se declara qué producto se construye, qué fuentes tienen autoridad, qué reglas preservar, qué patrones y componentes usar, y qué archivos modificar.

## 2. Estado del dry run

| Elemento | Estado |
|----------|--------|
| DR00–DR12 | Completos |
| DR-D01–DR-D20 | Completos |
| Gate de readiness | 24/24 PASS |
| Handoff de contexto vacío | Verificado (SÍ) |
| Código productivo modificado | No (árbol git limpio) |
| Push / Despliegue | No (prohibido en dry run) |
| Campaña 03 | No iniciada |

## 3. Qué producto se construye

Una única aplicación frontend productiva: **AgendaTuTurno**, con cuatro experiencias diferenciadas sobre fundamentos y componentes compartidos:

| POV | Rol | Intención |
|-----|-----|-----------|
| Owner | Dirección y administración | Resumen, equipo, finanzas, inventario, pedidos, cursos, clientes, configuración |
| Barber | Jornada profesional | Agenda, próxima atención, detalle de turno, consumos, caja personal, perfil |
| Reception | Operación multiactor | Agenda compartida, nuevo turno, ticket editable, cobros, caja, clientes, inventario, pedidos |
| Client | Descubrimiento y gestión personal | Entrada directa al negocio, servicios, profesionales, galería, reserva guiada, cuenta |

No cuatro frontends independientes. Una sola aplicación con composiciones diferenciadas por rol.

## 4. Fuentes con autoridad (orden vinculante)

1. Últimas instrucciones explícitas de Actor A (este contrato).
2. Correcciones ratificadas: REC-D001 (Fidelity First) y REC-D002 (Feedback binding).
3. Decisiones PCS vigentes (`.pcs/decisions/index.json`, `04-DECISION-REGISTER.json`).
4. Prototipo original correspondiente a cada POV (Owner, Barber, Reception, Client).
5. Reconciliación fundamentada entre prototipos (`c02-four-pov-resolution.md`, `surfaces/*/README.md`).
6. Referencias complementarias autorizadas (patrones HomePlus, solo técnicos).
7. Sistema CES existente cuando satisfaga las necesidades del TARGET.

CURRENT es evidencia técnica, no autoridad estética automática.

## 5. Reglas que preservar (H01–H09 invariantes)

- H01: identidad y aislamiento de tenant.
- H02: negocio, profesionales, catálogo, publicación.
- H03: reserva ≠ atención; horizonte público 30 días; intervalos 30 min; sin reservas en el pasado; ventana cancelación/reprogramación 120 min.
- H04: cantidades declaradas y ledger; consumo de insumos por posición.
- H05: venta ≠ cobro ≠ caja; idempotencia; snapshots.
- H06: intención ≠ pedido confirmado.
- H07: discovery sin cobros académicos.
- H08: autoridad y snapshots por operación.
- H09: temporalidad; ZERO ≠ EMPTY ≠ NOT_CONFIGURED ≠ UNKNOWN.

## 6. Estructura de entregables (DR-D01 a DR-D20)

| ID | Entregable | Ubicación |
|----|-----------|-----------|
| DR-D01 | Baseline técnico y operativo | `02-BASELINE.md` |
| DR-D02 | Autoridad y restricciones | `01-EXECUTION-AUTHORITY.md` |
| DR-D03 | Corpus de fuentes y referencias | `03-SOURCE-REGISTER.json` |
| DR-D04 | Decisiones, contradicciones y soluciones | `04-DECISION-REGISTER.json` |
| DR-D05 | Inventario maestro y grafo de cobertura | `05-COVERAGE-GRAPH.json` |
| DR-D06 | Fundamentos visuales reconciliados | `foundations/tokens.md` |
| DR-D07 | Sistema de patrones definitivo | `patterns/navigation-root.md`, `navigation-internal.md` |
| DR-D08 | Arquitectura y contratos de componentes | `components/component-registry.md` |
| DR-D09 | Composiciones TARGET Barber | `surfaces/barber/README.md` |
| DR-D10 | Composiciones TARGET Reception | `surfaces/reception/README.md` |
| DR-D11 | Composiciones TARGET Owner | `surfaces/owner/README.md` |
| DR-D12 | Composiciones TARGET Client | `surfaces/client/README.md` |
| DR-D13 | Superficies transversales | `surfaces/shared/README.md` |
| DR-D14 | Mapa funcional, permisos, datos, operaciones | `functional-mapping/action-operation-mapping.md` |
| DR-D15 | Transformaciones archivo por archivo | `implementation/FILE-CHANGE-REGISTRY.json` + parte 2 + parte 3 |
| DR-D16 | Dependencias, secuencia y paquetes | `implementation/DEPENDENCY-GRAPH.json`, `WORK-PACKAGES.md` |
| DR-D17 | Sustitución, cutover y eliminación de legacy | `implementation/CUTOVER-PLAN.md` |
| DR-D18 | QA, cuentas, rendimiento y publicación | `qa/` + `deployment/PUBLICACION.md` |
| DR-D19 | Revisiones independientes | `acceptance/GATE-MATRIX.md`, `REVIEW-*.md`, `G01-G02-MAPPING.md` |
| DR-D20 | Handoff ejecutable y prueba de contexto vacío | `00-START-HERE.md` + `acceptance/EMPTY-CONTEXT-HANDOFF.md` + `CHECKPOINT.json` |

## 7. Cómo usar este punto de entrada

1. Leer `02-BASELINE.md` (estado del repositorio, rama, HEAD, cambios preexistentes).
2. Leer `01-EXECUTION-AUTHORITY.md` (quién decide qué, límites).
3. Recuperar fuentes desde `03-SOURCE-REGISTER.json`.
4. Consultar `04-DECISION-REGISTER.json` para decisiones tomadas.
5. Consultar `05-COVERAGE-GRAPH.json` para qué existe y qué falta.
6. Para cada superficie: leer `surfaces/<pov>/<surface-id>.md` (contrato TARGET completo).
7. Para cada transformación: leer `implementation/FILE-CHANGE-REGISTRY.json` (partes 1, 2 y 3).
8. Para QA: leer `qa/` y `deployment/`.
9. Prueba de contexto vacío: este documento + acceso al repositorio + fuentes autorizadas deben bastar.

## 8. Secuencia de implementación posterior (cortes verticales)

| Corte | Alcance | Dependencias |
|-------|---------|--------------|
| Corte 0 | Fundamentos y shell (CSS, tokens, AppShell, navegación raíz, BottomNavigation, StaffHeader, staff-navigation, DayRail, StaffDestinations, packages/ui) | Ninguna |
| Corte 1 | Auth y contexto (login, registro, recuperación, cuenta, contexto de negocio) | Corte 0 |
| Corte 2 | Barber (B01–B14) | Cortes 0, 1 |
| Corte 3 | Reception (R01–R17) | Cortes 0, 1 |
| Corte 4 | Owner (O01–O17) | Cortes 0, 1 |
| Corte 5 | Client (C01–C18; C01-C05 dependen de dependencia comercial mínima) | Cortes 0, 1; dependencia comercial mínima para C01-C05 |
| Corte 6 | Superficies transversales y QA | Todos los cortes anteriores |
| Corte 7 | Publicación y rollback | Corte 6 |

**No ejecutar durante este dry run. La implementación posterior comienza después de recibir autorización.**

## 9. Revisiones independientes ejecutadas

| Revisión | Veredicto | Hallazgos | Correcciones |
|----------|-----------|-----------|--------------|
| F01 Arquitecto | PARTIAL → corregido | 16 defectos (contratos, dependencias, trazabilidad, Legacy Register, tokens) | Todos corregidos en esta sesión |
| F02 Product & UX | PARTIAL → corregido | Fortalezas confirmadas; riesgos documentados | Documentación completada |
| F03 QA + Acceptance Auditor | PARTIAL → corregido | 16 correcciones (tests, fixtures, escenarios, evidencia, coverage graph, G01/G02) | Todas aplicadas |
| F04 Contexto vacío | SÍ (con 7 reservas no bloqueantes) | Agente independiente pudo ejecutar sin reinventar decisiones | Reservas documentadas como completitud, no bloqueo |

## 10. Próxima operación ejecutable

**Corte 0 — Fundamentos y shell**: iniciar implementación desde `implementation/FILE-CHANGE-REGISTRY.json` transformación DR-TF-001 (layout.tsx).

## 11. Restricciones vigentes

- No modificar código productivo durante el dry run (ya completado).
- No push, merge, reset, clean, despliegue.
- No iniciar Campaña 03.
- No crear cuentas remotas durante el dry run.
- No documentar contraseñas ni secretos.
- Los prototipos originales son read-only.
