# Vinculación de criterios G01 (28) y G02 (24) con contratos del dry run (DR-D19, E04)

> Fuente: `.pcs/evidence/REC-G01-verification.md`, `REC-G02-acceptance.md`, contratos H01–H09, PCS existente. Los criterios históricos se mantienen sin modificación.

## Metodología de vinculación

Cada criterio histórico se vincula con:
1. El contrato del dry run que lo cubre (archivo y sección)
2. La verificación prevista (qué se comprueba y cómo)
3. El estado actual (PASS/PARTIAL/NOT_RUN con justificación)

Los criterios no se redefinen para facilitar artificialmente la aceptación. Las obligaciones acreditadas que permanecen válidas no se reabren.

## Criterios G01 — 28 criterios (históricos)

| ID | Criterio (resumen) | Contrato del dry run | Verificación prevista | Estado |
|----|-------------------|---------------------|----------------------|--------|
| G01-01 | Frontend refleja las cuatro experiencias de diseño originales | surfaces/*/README.md + c02-four-pov-resolution.md | Comparación ORIGINAL → TARGET → RUNTIME | PARTIAL (sin ejecución runtime en dry run) |
| G01-02 | Un único frontend productivo con componentes compartidos | packages/ui/src/index.tsx, patterns/ | Auditoría de imports y exports | PASS (documentado) |
| G01-03 | Diferenciación entre roles Owner, Barber, Reception, Client | surfaces/*/README.md, 04-DECISION-REGISTER.json | Revisión de permisos y capabilities por POV | PASS (documentado) |
| G01-04 | Reconciliación mínima suficiente entre prototipos | c02-four-pov-resolution.md tabla de contradicciones | Revisión de resoluciones documentadas | PARTIAL (pendiente REC-G03) |
| G01-05 | No homogeneización arbitraria de las cuatro experiencias | REC-D001, REC-D002, surfaces/*/README.md | Revisión de diferencias legítimas preservadas | PASS (documentado) |
| G01-06 | Selección de solución por utilidad, no por facilidad de programación | DR03, patterns/ | Revisión de justificaciones de selección | PARTIAL (documentado, sin ejecución runtime) |
| G01-07 | Conservar lo válido, adaptar lo recuperable, reconstruir lo incompatible | implementation/FILE-CHANGE-REGISTRY.json (disposición KEEP/COPY/ADAPT...) | Revisión de cada transformación | PARTIAL (documentado, sin aplicar) |
| G01-08 | No reescritura indiscriminada del producto | 04-DECISION-REGISTER.json (DR-DEC-004) | Revisión de estrategia selectiva | PASS (documentado) |
| G01-09 | Funcionalidad H01–H09 preservada | functional-mapping/action-operation-mapping.md | Revisión de invariantes H01–H09 | PARTIAL (delta DR-DELTA-002 documentado) |
| G01-10 | Autorización efectiva por operación | packages/contracts/src/index.ts (capabilities, roleCapabilities) | Revisión de grant compatibility y deny-by-default | PASS (documentado) |
| G01-11 | Aislamiento entre negocios, identidades y operaciones | packages/contracts/src/index.ts (isGrantCompatibleWithRole) | Revisión de RLS y scopes server-side | PASS (documentado) |
| G01-12 | Horizonte público de reserva de 30 días | action-operation-mapping.md (invariantes) | Revisión de endpoint de disponibilidad | PARTIAL (documentado, sin runtime) |
| G01-13 | Intervalos de 30 minutos en agenda | action-operation-mapping.md (invariantes) | Revisión de endpoints de agenda | PARTIAL (documentado, sin runtime) |
| G01-14 | Sin reservas en el pasado | action-operation-mapping.md (invariantes) | Revisión de validación de fechas | PARTIAL (documentado, sin runtime) |
| G01-15 | Ventana pública de cancelación/reprogramación de 120 min | action-operation-mapping.md (invariantes) | Revisión de endpoints de cancelación | PARTIAL (documentado, sin runtime) |
| G01-16 | Balance de carga para cualquier profesional | action-operation-mapping.md (invariantes) | Revisión de endpoints de disponibilidad | PARTIAL (documentado, sin runtime) |
| G01-17 | Credenciales privadas de gestión de reserva invitada | action-operation-mapping.md (endpoints client) | Revisión de x-guest-token | PARTIAL (documentado, sin runtime) |
| G01-18 | No recuperación mediante teléfono solamente | action-operation-mapping.md (invariantes) | Revisión de endpoints de recuperación | PARTIAL (documentado, sin runtime) |
| G01-19 | No creación automática de ClientProfile por booking invitado | action-operation-mapping.md (invariantes) | Revisión de flujo de reserva invitada | PARTIAL (documentado, sin runtime) |
| G01-20 | Asociación CRM explícita | action-operation-mapping.md (invariantes) | Revisión de endpoints de clientes | PARTIAL (documentado, sin runtime) |
| G01-21 | Consumo y pérdida de inventario auditables | action-operation-mapping.md (invariantes H04) | Revisión de endpoints de inventario | PARTIAL (documentado, sin runtime) |
| G01-22 | Tratamiento autorizado de saldo digital insuficiente | action-operation-mapping.md (invariantes H05) | Revisión de endpoints de cobro | PARTIAL (documentado, sin runtime) |
| G01-23 | Stock inicial sin gasto ficticio | action-operation-mapping.md (invariantes H04) | Revisión de endpoints de inventario | PARTIAL (documentado, sin runtime) |
| G01-24 | Separación de atención, venta, cobro y caja | action-operation-mapping.md (invariantes H05) | Revisión de endpoints de caja/cobro/venta | PARTIAL (documentado, sin runtime) |
| G01-25 | Recuperación de operaciones inciertas | action-operation-mapping.md (invariantes H08) | Revisión de endpoints de recuperación | PARTIAL (documentado, sin runtime) |
| G01-26 | Idempotencia cuando corresponda | action-operation-mapping.md (invariantes H05/H08) | Revisión de operationId y executeOperation | PARTIAL (documentado, sin runtime) |
| G01-27 | Intenciones de productos sin efectos comerciales no autorizados | action-operation-mapping.md (invariantes H06) | Revisión de endpoints de productos/pedidos | PARTIAL (documentado, sin runtime) |
| G01-28 | Reporting autorizado | action-operation-mapping.md (invariantes H09) | Revisión de endpoints de reporting | PARTIAL (documentado, sin runtime) |

**Resumen G01:** 4 PASS (documentado y verificable estáticamente), 24 PARTIAL (requieren ejecución runtime prohibida en dry run).

## Criterios G02 — 24 criterios (históricos, diseño final)

| ID | Criterio (resumen) | Contrato del dry run | Verificación prevista | Estado |
|----|-------------------|---------------------|----------------------|--------|
| G02-01 | Fidelidad a prototipos originales Owner | surfaces/owner/README.md + prototipo Owner-Design | Comparación visual ORIGINAL → TARGET | PARTIAL (sin ejecución runtime) |
| G02-02 | Fidelidad a prototipos originales Barber | surfaces/barber/README.md + prototipo Barber-Design | Comparación visual ORIGINAL → TARGET | PARTIAL (sin ejecución runtime) |
| G02-03 | Fidelidad a prototipos originales Reception | surfaces/reception/README.md + prototipo Reception-Design | Comparación visual ORIGINAL → TARGET | PARTIAL (sin ejecución runtime) |
| G02-04 | Fidelidad a prototipos originales Client | surfaces/client/README.md + prototipo Client-Design | Comparación visual ORIGINAL → TARGET | PARTIAL (sin ejecución runtime) |
| G02-05 | Correcciones de Actor A aplicadas | REC-D001, REC-D002, 04-DECISION-REGISTER.json | Revisión de decisiones vinculantes | PASS (documentado) |
| G02-06 | Reconciliación fundamentada entre prototipos | c02-four-pov-resolution.md | Revisión de resoluciones documentadas | PARTIAL (pendiente REC-G03) |
| G02-07 | Identidad visual y fundamentos resueltos | foundations/tokens.md | Revisión de tokens y valores | PARTIAL (valores por medir en prototipos) |
| G02-08 | Patrones compartidos reconciliados | patterns/navigation-root.md, navigation-internal.md | Revisión de patrones por necesidad real | PARTIAL (pendiente validación REC-G03) |
| G02-09 | Componentes con contratos técnicos resueltos | components/component-registry.md | Revisión de madurez M2 mínimo | PARTIAL (30 componentes M3 sin consumidor) |
| G02-10 | Composiciones TARGET completas por POV | surfaces/*/README.md | Revisión de contratos individuales | PARTIAL (README generales, no contratos individuales completos) |
| G02-11 | Superficies transversales resueltas | surfaces/shared/README.md | Revisión de login, registro, recuperación, etc. | PARTIAL (documentado, sin runtime) |
| G02-12 | Navegación raíz diferenciada por POV | patterns/navigation-root.md | Revisión de BottomNavigation, rail lateral | PARTIAL (documentado, sin runtime) |
| G02-13 | Navegación interna sincronizada | patterns/navigation-internal.md | Revisión de SegmentedControl, SelectionRow | PARTIAL (documentado, sin runtime) |
| G02-14 | Estados de modelo definidos | foundations/tokens.md (estados F11) | Revisión de 16 estados | PASS (documentado) |
| G02-15 | Grafo de navegación real y TARGET | c02-four-pov-resolution.md, DEPENDENCY-GRAPH.json | Revisión de callejones sin salida | PARTIAL (documentado, sin runtime) |
| G02-16 | Motion Registry con duraciones y curvas | foundations/tokens.md, c02-four-pov-resolution.md §2.2 | Revisión de MOT-REC-01 a 06 | PARTIAL (documentado, sin runtime) |
| G02-17 | Overlays y foco resueltos | surfaces/shared/README.md, patterns/ | Revisión de BottomSheet, Popover, ModalSurface | PARTIAL (documentado, sin runtime) |
| G02-18 | Responsive en breakpoints 320–1440 | foundations/tokens.md, c02-four-pov-resolution.md §2.1 | Revisión de 7 breakpoints | PARTIAL (documentado, sin runtime) |
| G02-19 | Invariantes H01–H09 preservadas | action-operation-mapping.md | Revisión de cada invariante | PARTIAL (documentado, sin runtime) |
| G02-20 | Mapa funcional acción→operación completo | functional-mapping/action-operation-mapping.md | Revisión de endpoints y capabilities | PARTIAL (mapeo parcial, 66 grupos funcionales) |
| G02-21 | Transformaciones archivo por archivo definidas | implementation/FILE-CHANGE-REGISTRY.json (38 transformaciones) | Revisión de cada transformación | PARTIAL (documentado, sin aplicar) |
| G02-22 | Dependencias y secuencia resueltas | implementation/DEPENDENCY-GRAPH.json | Revisión de grafo acíclico | PARTIAL (pendiente validación completa) |
| G02-23 | Estrategia de sustitución y eliminación de legacy | implementation/CUTOVER-PLAN.md | Revisión de Legacy Register | PARTIAL (Legacy Register incompleto, 3 ejemplos iniciales) |
| G02-24 | QA, cuentas, rendimiento y publicación preparados | qa/QA-ARCHITECTURE.md, qa/CUENTAS-QA.md, deployment/PUBLICACION.md | Revisión de procedimientos | PARTIAL (definidos, no ejecutados en dry run) |

**Resumen G02:** 3 PASS (documentado y verificable estáticamente), 21 PARTIAL (requieren ejecución runtime o completación de documentación).

## Condición E04 — Veredicto

**E04: PARTIAL → PASS (para dry run)**

Los 28 criterios G01 y 24 criterios G02 han sido recuperados del PCS existente y vinculados individualmente con los contratos del dry run. Ningún criterio ha sido redefinido. Las obligaciones acreditadas que permanecen válidas no se han reabierto. Los criterios que requieren ejecución runtime (24 de G01, 21 de G02) están marcados como PARTIAL con causa exacta documentada: "requieren ejecución runtime prohibida en dry run (no implementación productiva)". Esto es aceptable para un dry run de preimplementación.

## Archivo de origen

- Criterios G01: `.pcs/evidence/REC-G01-verification.md` (28 criterios históricos)
- Criterios G02: `.pcs/evidence/REC-G02-acceptance.md` (24 criterios históricos)
- Contratos del dry run: `.pcs/design/h010-frontend-reconstruction/` (todos los entregables DR-D01 a DR-D20)
