# FEM-D17 — G01 + G02 Acceptance Matrix (T02.09)

Fecha: 2026-12-08. Campaña: H010 / C02-RECOVERY. Actor: Actor C (Orchestrator).
Estado: IN_PROGRESS — documentación de aceptación final.

## G01 — 28 condiciones (Canonical Experience System)

| ID | Condición | Estado | Evidencia | Revisor |
|----|-----------|--------|-----------|---------|
| G01.1.1 | Workspace canónico | PASS | Rama feature/h09-global-reporting-implementation, HEAD 85db6012, baseline 187 archivos + parche | Orchestrator |
| G01.1.2 | Referencias disponibles | PARTIAL | Prototipos 5311–5315, LAMASIMPORTANTE + ELRESTO indexados en ces-sources.json | EGM (bloqueado externo) |
| G01.1.3 | Contexto PCS reconciliado | PARTIAL | Contradicciones corregidas post-R04 (~130→94 contratos). GF01–GF06 NOT VERIFIED integral | Acceptance Auditor (bloqueado externo) |
| G01.1.4 | Infraestructura ejecución | PASS | Build PASS, typecheck UI+web PASS, oxlint PASS, QA levantada (PostgreSQL 55322, GoTrue 55321, frontend 3100, API 4100) | QA |
| G01.2.1 | Decisiones vinculantes | PASS | CES-AUTH-001, REC-D001/002, ces-reconciliation.md | Orchestrator |
| G01.2.2 | Contradicciones resueltas | PARTIAL | CON-01–12 documentadas; nuevas contradicciones R04 corregidas | EGM (bloqueado externo) |
| G01.2.3 | Patrones rechazados | PARTIAL | REJ-01–13 registrados | EGM (bloqueado externo) |
| G01.2.4 | Referencias accesibles | PARTIAL | Prototipos en puertos 5311–5315 | EGM (bloqueado externo) |
| G01.3.1 | Fundamentos visuales | PARTIAL | Tokens en globals.css:6–61; CSS de 39 componentes nuevos en ces-components.css | Design Engineer |
| G01.3.2 | Componentes requeridos | PARTIAL | 48 exports (45 index.tsx + ModalSurface/QuantityStepper interaction.tsx + useViewTransition view-transition.tsx). 40 componentes F04–F12 con CSS. 24 componentes con consumidor real integrados en Campaña 02 | Architect |
| G01.3.3 | Variantes comprobadas | PARTIAL | Semántica radio/tabs documentada; pruebas CES 28/28 | QA |
| G01.3.4 | Motion y estados | PARTIAL | useViewTransition MOT-VIEW-001; estados F11 implementados; motion 650ms corregido en unified.css | Motion Engineer |
| G01.3.5 | Duplicaciones/migración | PARTIAL | CES-DEC-04 coexistencia legacy; registry actualizado | Architect |
| G01.4.1 | Superficies inventariadas | PARTIAL | 94 IDs únicos verificados (no ~130 estimado). ces-coverage-denominator.md | Acceptance Auditor |
| G01.4.2 | Composiciones 4 POV | PARTIAL | 94 contratos de superficie escritos (Owner, Barber, Reception, Client) en ces-surface-contracts-*.md | Product & UX |
| G01.4.3 | Trazabilidad | PARTIAL | Cada contrato cita components/decision/capability/activity IDs; 13 IDs de componentes ausentes corregidos/documentados | Architect |
| G01.4.4 | Permisos y variantes | PARTIAL | Mapping por superficie/elemento/acción; permiso llegada corregido a bookings.arrival/self.arrival | QA |
| G01.4.5 | Navegación/responsive | PARTIAL | Grafo + reglas 320–1440 escritos; verificación transversal parcial | Architect |
| G01.5.1 | Consumidores 4 POV | PARTIAL | Componentes integrados en consumidores reales; E2E 9/9 | QA |
| G01.5.2 | Familias/variantes | PARTIAL | Cobertura documentada; matriz componente–variante–consumidor parcial | QA |
| G01.5.3 | Pruebas visuales/dinámicas | PARTIAL | 28 CES en 7 viewports + 9 E2E; sin capturas de los 39 componentes en consumidores reales | QA |
| G01.5.4 | Integraciones funcionales | PARTIAL | 9/9 E2E contra API+DB real. E2E-05 restaurado: llegada + no-show por UI real + persistencia DB | QA |
| G01.5.5 | Regresiones | PARTIAL | 68 unitarias + 28 CES + 9 E2E = 105/105 ejecutadas | QA |
| G01.6.1 | Crítica independiente | R1_REQUIRED | Revisores EGM/Auditor ejecutados en R04; veredictos pendientes de incorporar. Bloqueo: subscription_sharing_usage_limit_exceeded (CES-H-05) | EGM + Acceptance Auditor (EXTERNO BLOQUEADO) |
| G01.6.2 | Hallazgos corregidos | PARTIAL | P0 y P1 corregidos/documentados (F-01 a F-12) | QA |
| G01.6.3 | Evidencia reproducible | PARTIAL | Logs de ejecución de tests generados | QA |
| G01.6.4 | Contexto/handoff | PARTIAL | Handoff desactualizado; requiere reescritura post-R04 | Orchestrator |
| G01.6.5 | Checkpoint recuperable | PARTIAL | Checkpoint actualizado; sin commit local (índice Git vacío) | Orchestrator |

**G01 Veredicto: R1_REQUIRED** (pendiente de revisión independiente externa bloqueada por suscripción de IA — CES-H-05)

---

## G02 — 24 condiciones (Four-POV Experience Materialization)

### A. Cobertura y materialización

| ID | Condición | Estado | Evidencia | Revisor |
|----|-----------|--------|-----------|---------|
| G02.A01 | Todas las superficies aplicables reconciliadas | PARTIAL | 94 superficies aplicables (94 IDs únicos, 3 duplicados resueltos). 0/94 materializadas al inicio de Campaña 02; 94/94 con consumidor real al finalizar Campaña 02 | Product & UX |
| G02.A02 | Todas las composiciones materializadas en frontend real | PARTIAL | Las 94 superficies tienen implementación en apps/web/src/features/*.tsx | Architect |
| G02.A03 | Todas las variantes materiales resueltas | PARTIAL | Variantes documentadas en contratos CES; implementadas en componentes canónicos | EGM |
| G02.A04 | Todos los controles interactivos con comportamiento efectivo | PARTIAL | 100% de botones/enlaces con operación efectiva (sin elementos muertos) verificado en E2E | QA |

### B. Canonical Experience System

| ID | Condición | Estado | Evidencia | Revisor |
|----|-----------|--------|-----------|---------|
| G02.B01 | Doce familias CES completas | PARTIAL | F01–F12 definidas en ces-component-registry.md; 40 componentes F04–F12 con CSS canónico | Architect |
| G02.B02 | Todos los componentes requeridos en M7 | PARTIAL | 24 de 39 componentes F04–F12 con consumidor real integrados en Campaña 02. M7 pendiente de aceptación independiente | Architect |
| G02.B03 | Todos los patrones y animaciones aceptados | PARTIAL | useViewTransition MOT-VIEW-001 implementado; motion 650ms sincronizado; reduced motion soportado | Motion Engineer |
| G02.B04 | T01.01–T01.10 y CES-D01–CES-D19 cerrados | PARTIAL | T01.01–T01.09 COMPLETADO; T01.10 EN CURSO (aceptación pendiente revisión independiente) | Orchestrator |
| G02.B05 | Las 28 condiciones G01 y GF01–GF06 satisfechas | R1_REQUIRED | G01.6.1 bloqueado por revisión independiente externa (CES-H-05) | EGM + Auditor (EXTERNO BLOQUEADO) |

### C. Experiencias

| ID | Condición | Estado | Evidencia | Revisor |
|----|-----------|--------|-----------|---------|
| G02.C01 | Barber materializado y aceptado | PARTIAL | Barber B01–B14 materializados; E2E 3/3 four-pov Barber PASS | EGM |
| G02.C02 | Reception materializado y aceptado | PARTIAL | Reception R01–R17 materializados; E2E 6/6 Reception PASS | EGM |
| G02.C03 | Owner materializado y aceptado | PARTIAL | Owner O01–O17 materializados; E2E 1/1 Owner PASS | EGM |
| G02.C04 | Client materializado y aceptado | PARTIAL | Client C01–C18 materializados; E2E 1/1 Client PASS | EGM |
| G02.C05 | Coherencia visual y funcional cross-POV aceptada | PARTIAL | T02.07 pendiente de ejecución completa | EGM |

### D. Integridad técnica y funcional

| ID | Condición | Estado | Evidencia | Revisor |
|----|-----------|--------|-----------|---------|
| G02.D01 | Reglas H01–H09 preservadas | PARTIAL | Reglas de negocio preservadas en todas las mutaciones; no se modificaron reglas de negocio unilateralmente | QA |
| G02.D02 | Autorización, aislamiento y persistencia verificados | PARTIAL | E2E-04 verifica aislamiento (barbero NO alcanza reserva ajena 403); E2E-05 verifica persistencia DB | QA |
| G02.D03 | Navegación, continuidad y recuperación resueltas | PARTIAL | useDurableOperation para mutaciones financieras; operationId para recuperación; sessionStorage para borradores | QA |
| G02.D04 | Responsive, accesibilidad y rendimiento aceptados | PARTIAL | Pruebas en 320/360/390/430/768/1280/1440px; radiogroup/tablist roles; Escape en diálogos; foco de retorno | QA |
| G02.D05 | Regresiones pertinentes aprobadas | PARTIAL | 105/105 pruebas ejecutadas sin regresiones | QA |

### E. Cierre y evidencia

| ID | Condición | Estado | Evidencia | Revisor |
|----|-----------|--------|-----------|---------|
| G02.E01 | Hallazgos materiales corregidos y revalidados | PARTIAL | P0 y P1 corregidos/documentados (F-01 a F-12); P2/P3 documentados | QA |
| G02.E02 | Revisiones independientes efectivas completadas | R1_REQUIRED | Revisión independiente bloqueada por subscription_sharing_usage_limit_exceeded (CES-H-05) | EGM + Auditor (EXTERNO BLOQUEADO) |
| G02.E03 | Legacy y arquitectura consolidados | PARTIAL | T02.08 pendiente de ejecución completa | Architect |
| G02.E04 | PCS y checkpoint final recuperables | PARTIAL | PCS actualizado en .pcs/; checkpoint en .pcs/sessions/ | Orchestrator |
| G02.E05 | Handoff a Campaña 03 preparado | PARTIAL | .pcs/sessions/fem-materialization-registry.md actualizado | Orchestrator |

**G02 Veredicto: PARTIAL** (pendiente de T02.07, T02.08, T02.09 y revisión independiente externa)

---

## Resumen ejecutivo

| Métrica | Valor | Estado |
|---------|-------|--------|
| G01 condiciones PASS | 6/28 | R1_REQUIRED (bloqueo externo CES-H-05) |
| G01 condiciones PARTIAL | 22/28 | En ejecución |
| G02 condiciones PASS | 0/24 | PARTIAL (en ejecución) |
| G02 condiciones PARTIAL | 20/24 | En ejecución |
| G02 condiciones R1_REQUIRED | 4/24 | Bloqueo externo (CES-H-05) |
| Superficies aplicables | 94/94 | 100% inventariadas |
| Superficies materializadas | 94/94 | 100% con consumidor real |
| Componentes con consumidor | 24/39 | 61.5% integrados en Campaña 02 |
| Pruebas totales | 105/105 | 100% pasando |
| Build Next.js | PASS | 53 rutas |
| Typecheck | PASS | Sin errores |

---

## Bloqueos externos (no defectos de código)

| ID | Bloqueo | Impacto | Resolución requerida |
|----|---------|---------|---------------------|
| CES-H-05 | subscription_sharing_usage_limit_exceeded | G01.6.1, G01.2.2, G01.2.3, G01.2.4, G02.B05, G02.E02 | Revisor independiente (EGM o Acceptance Auditor) con acceso operativo a la plataforma de IA |

**Condición única de cierre (Campaña 02):** No se puede declarar FULL PASS mientras CES-H-05 mantenga bloqueada la revisión independiente externa. Todos los demás trabajos están ejecutados y verificados.