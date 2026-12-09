# CES — Contratos Owner Finanzas Administración (T01.08 · CES-D11 complementario)

Fecha: 2026-12-08. Formato igual a ces-surface-contracts.md.

---

## CES-SUR-OWNER-FIN-CORRECTION-FIN — Owner · Corrección financiera / Recuperación (F55–F57)

Surface ID: CES-SUR-OWNER-FIN-CORRECTION-FIN
POV: Owner
Capability IDs: money.refund, obligations.read, cash.read
Activity IDs: correccion-financiera, recuperacion, historial-financiero
Source: O src/surfaces/FinanceSurface.tsx (RecoveryWorkbench, F55–F57); .pcs/design/ces-inventory.md §3.2
Decision IDs: L-10, REJ-06
Classification: ADAPT (corrección y recuperación financiera)
Entry conditions: desde Finanzas caja/pagos; rol OWNER/STAFF.
Composition:
  1. Header: "Corrección financiera" o "Recuperación", retorno.
  2. Operación origen, motivo, importe.
  3. Historial financiero relacionado.
  4. Acción principal: aplicar corrección.
Component IDs: TextInput (F03), Amount (F07), EntityRow (F06), Button (F02), Dialog (F08).
Content rules: operación origen, motivo, importe, estado.
Geometry: móvil 390px sheet vertical; desktop 1280px/1440px panel lateral.
Data contract: corrección desde /v1/money/* o /v1/cash/*; mutación con operationId.
Actions: seleccionar operación; especificar motivo/importe; aplicar; cancelar.
Authorization: money.refund/cash.read; server-side (H01/H05).
State model: draft → review → processing → éxito confirmado / fallo probado / incierto.
Navigation: volver a caja o historial tras aplicar.
Interaction: formulario estándar; validación antes de enviar.
Motion: feedback inmediato; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: operación incierta consultada por operationId.
Implementation mapping: apps/web/src/features/finance/FinanceWorkspace.tsx; O RecoveryWorkbench.
Acceptance: operación/motivo/importe; historial; operación incierta; teclado; reduced motion; comparación visual vs prototipo Owner.

---

## CES-SUR-OWNER-FIN-CATEGORY — Owner · Categorías financieras (F62)

Surface ID: CES-SUR-OWNER-FIN-CATEGORY
POV: Owner
Capability IDs: obligations.read, cash.read
Activity IDs: categorias-financieras
Source: O src/surfaces/FinanceSurface.tsx (CategoryWorkbench, F62); .pcs/design/ces-inventory.md §3.2
Decision IDs: L-02, REJ-04
Classification: ADAPT (gestión de categorías financieras)
Entry conditions: desde Finanzas ajustes; rol OWNER/STAFF.
Composition:
  1. Header: "Categorías financieras", retorno.
  2. Lista de categorías con nombre y tipo.
  3. Acción: crear/editar categoría.
Component IDs: EntityRow (F06), Button (F02), TextInput (F03), Dialog (F08).
Content rules: nombre, tipo (ingreso/egreso), sin duplicados.
Geometry: móvil 390px lista; desktop 1280px/1440px dos columnas.
Data contract: categorías desde /v1/obligations/* o /v1/categories/*; lectura real.
Actions: ver lista; crear/editar; eliminar si sin uso; cancelar.
Authorization: obligations.read/cash.read; server-side (H01/H05).
State model: loading, empty, normal, error.
Navigation: editar categoría → formulario; volver a Finanzas.
Interaction: fila táctil; formulario estándar.
Motion: transición de lista; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: cambios sin guardar protegidos al cerrar (dirty).
Implementation mapping: apps/web/src/features/finance/FinanceWorkspace.tsx; O CategoryWorkbench.
Acceptance: lista vacía/uno/muchos; crear/editar; teclado; reduced motion; comparación visual vs prototipo Owner.

---

## CES-SUR-OWNER-FIN-PERMISSIONS — Owner · Permisos financieros (F63)

Surface ID: CES-SUR-OWNER-FIN-PERMISSIONS
POV: Owner
Capability IDs: iam.manage, obligations.read
Activity IDs: revisar-permisos-financieros
Source: O src/surfaces/FinanceSurface.tsx (FinancePermissionsSurface, F63); .pcs/design/ces-inventory.md §3.2
Decision IDs: L-05, REJ-02
Classification: ADAPT (revisión de permisos financieros por persona)
Entry conditions: desde Finanzas ajustes; rol OWNER.
Composition:
  1. Header: "Permisos financieros", retorno.
  2. Lista de personas con grants financieros.
  3. Revisar permiso: otorgar/revocar.
Component IDs: EntityRow (F06), StatusIndicator (F07), Button (F02), IconButton (F02), Dialog (F08).
Content rules: persona, rol, grants activos, estado.
Geometry: móvil 390px lista; desktop 1280px/1440px tabla.
Data contract: permisos desde /v1/iam/*; lectura real.
Actions: revisar; otorgar/revocar grant; cancelar.
Authorization: iam.manage; server-side (H01).
State model: loading, normal, error.
Navigation: editar permiso → diálogo; volver a Finanzas.
Interaction: fila táctil; cambio de permiso con confirmación.
Motion: feedback inmediato; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: autorización server-side; UI refleja resultado real.
Implementation mapping: apps/web/src/features/team/TeamWorkspace.tsx (RoleReview/AccessSection); O FinancePermissionsSurface.
Acceptance: lista de personas; grants; otorgar/revocar; teclado; reduced motion; comparación visual vs prototipo Owner.

---

## CES-SUR-OWNER-FIN-DOCUMENTS — Owner · Comprobantes (F70)

Surface ID: CES-SUR-OWNER-FIN-DOCUMENTS
POV: Owner
Capability IDs: cash.read, sales.read, obligations.read
Activity IDs: comprobantes
Source: O src/surfaces/FinanceSurface.tsx (DocumentWorkbench, F70); .pcs/design/ces-inventory.md §3.2
Decision IDs: L-02, REJ-04
Classification: ADAPT (comprobantes financieros)
Entry conditions: desde Finanzas lecturas; rol OWNER/STAFF.
Composition:
  1. Header: "Comprobantes", retorno.
  2. Lista de comprobantes con tipo, fecha, importe.
  3. Detalle de comprobante.
Component IDs: EntityRow (F06), Amount (F07), Button (F02), Dialog (F08).
Content rules: tipo, fecha, importe, referencia.
Geometry: móvil 390px lista; desktop 1280px/1440px tabla.
Data contract: comprobantes desde /v1/cash/* o /v1/sales/*; lectura real.
Actions: ver lista; ver detalle; cancelar.
Authorization: cash.read/sales.read; server-side (H01/H05).
State model: loading, empty, normal, error.
Navigation: detalle comprobante → vista de detalle; volver a Finanzas.
Interaction: fila táctil.
Motion: transición de detalle; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: error de carga con reintentar.
Implementation mapping: apps/web/src/features/finance/FinanceWorkspace.tsx; O DocumentWorkbench.
Acceptance: lista vacía/uno/muchos; detalle; teclado; reduced motion; comparación visual vs prototipo Owner.

---

## CES-SUR-OWNER-FIN-APPROVALS — Owner · Autorizaciones (F71)

Surface ID: CES-SUR-OWNER-FIN-APPROVALS
POV: Owner
Capability IDs: obligations.manage
Activity IDs: autorizaciones
Source: O src/surfaces/FinanceSurface.tsx (ApprovalWorkbench, F71); .pcs/design/ces-inventory.md §3.2
Decision IDs: L-10, REJ-06
Classification: ADAPT (autorizaciones de obligaciones)
Entry conditions: desde Finanzas obligaciones; rol OWNER/STAFF.
Composition:
  1. Header: "Autorizaciones", retorno.
  2. Lista de autorizaciones pendientes.
  3. Aprobar/rechazar con motivo.
Component IDs: EntityRow (F06), StatusIndicator (F07), Button (F02), TextInput (F03), Dialog (F08).
Content rules: obligación, solicitante, motivo, estado.
Geometry: móvil 390px lista; desktop 1280px/1440px tabla.
Data contract: autorizaciones desde /v1/obligations/*; lectura real.
Actions: revisar; aprobar/rechazar; cancelar.
Authorization: obligations.manage; server-side (H01/H05).
State model: loading, empty, normal, pending, error.
Navigation: detalle autorización → formulario; volver a obligaciones.
Interaction: fila táctil; acción con confirmación.
Motion: feedback inmediato; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: operación incierta consultada por operationId.
Implementation mapping: apps/web/src/features/finance/FinanceWorkspace.tsx; O ApprovalWorkbench.
Acceptance: lista pendientes; aprobar/rechazar; teclado; reduced motion; comparación visual vs prototipo Owner.
