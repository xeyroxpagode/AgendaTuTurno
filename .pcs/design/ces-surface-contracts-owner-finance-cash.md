# CES — Contratos Owner Finanzas Gastos/Caja (T01.08 · CES-D11 complementario)

Fecha: 2026-12-08. Formato igual a ces-surface-contracts.md.

---

## CES-SUR-OWNER-FIN-EXPENSE — Owner · Gastos (F34–F36/F39)

Surface ID: CES-SUR-OWNER-FIN-EXPENSE
POV: Owner
Capability IDs: cash.movement.create, obligations.read
Activity IDs: registrar-gasto, detalle-gasto, gastos-recurrentes
Source: O src/surfaces/FinanceSurface.tsx (ExpenseWorkbench, F34–F36/F39); .pcs/design/ces-inventory.md §3.2
Decision IDs: L-10, REJ-06
Classification: ADAPT (registro de gastos y recurrentes)
Entry conditions: desde Finanzas acciones financieras; rol OWNER/STAFF.
Composition:
  1. Header: "Registrar gasto", retorno.
  2. Concepto, importe, categoría, fecha.
  3. Gasto recurrente (F39): frecuencia y reglas.
  4. Detalle de gasto (F36).
  5. Acción principal: registrar.
Component IDs: TextInput (F03), Amount (F07), DateInput (F03), SelectField (F03), Button (F02), Dialog (F08).
Content rules: concepto, importe, categoría, fecha, recurrencia.
Geometry: móvil 390px formulario vertical; desktop 1280px/1440px panel lateral.
Data contract: gasto desde /v1/cash/* o /v1/expenses/*; mutación real.
Actions: completar datos; registrar; ver detalle; cancelar.
Authorization: cash.movement.create; server-side (H01/H05).
State model: draft → review → processing → éxito confirmado / fallo probado / incierto.
Navigation: volver a Finanzas tras registrar.
Interaction: formulario estándar; validación antes de enviar.
Motion: feedback inmediato; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: operación incierta consultada por operationId.
Implementation mapping: apps/web/src/features/finance/FinanceWorkspace.tsx; O ExpenseWorkbench.
Acceptance: concepto/importe/categoría; recurrente; teclado; reduced motion; comparación visual vs prototipo Owner.

---

## CES-SUR-OWNER-FIN-CASH — Owner · Caja (F40–F51/F67)

Surface ID: CES-SUR-OWNER-FIN-CASH
POV: Owner
Capability IDs: cash.open, cash.close, cash.read, cash.movement.create
Activity IDs: estado-caja, abrir-caja, movimientos-caja, movimiento-manual, arqueo, cierre-caja, diferencia-caja, historial-caja, relevo-caja
Source: O src/surfaces/FinanceSurface.tsx (CashWorkbench, F40–F51/F67); .pcs/design/ces-inventory.md §3.2
Decision IDs: L-10, L-12, REJ-06, CON-07
Classification: ADAPT (caja: apertura, movimientos, arqueo, cierre, relevo)
Entry conditions: desde Finanzas caja; rol OWNER/STAFF con cash.* grants.
Composition:
  1. Header: "Estado Caja", retorno, estado abierta/cerrada.
  2. Resumen de sesión: saldo, movimientos, pendientes.
  3. Acciones contextuales: Abrir caja, Gasto, Ingreso, Movimiento manual, Arqueo, Cierre, Relevo.
  4. Historial de movimientos de la sesión.
  5. Diferencia de caja validada al cerrar.
Component IDs: StatusIndicator (F07), Amount (F07), Button (F02), IconButton (F02), EntityRow (F06), Dialog (F08).
Content rules: saldo confirmado, movimientos, diferencia cero al cierre, medio.
Geometry: móvil 390px columnas; desktop 1280px/1440px dos columnas (resumen + historial); acción ≥44px.
Data contract: sesiones de caja desde /v1/cash/*; lectura y mutación reales.
Actions: abrir caja; egreso/ingreso; movimiento manual; arqueo; cerrar caja; relevo; historial.
Authorization: cash.open/close/movement.create; server-side (H01/H05).
State model: abierta / cerrada / pendiente / error; loading; vacío; operación incierta.
Navigation: detalle movimiento → CashDetail; retorno a resumen caja.
Interaction: acción contextual desde fila; foco retorna al disparador al cerrar sheet.
Motion: apertura/cierre de sheet (F08); feedback sin éxito optimista; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: operación con respuesta perdida consultada por operationId; cierre con diferencia cero validada.
Implementation mapping: apps/web/src/features/finance/FinanceWorkspace.tsx (FinanceView CAJA); O CashWorkbench; apps/web/src/features/finance/CashDetail.tsx.
Acceptance: apertura/egreso/ingreso/cierre/relevo; diferencia cero; operación incierta; teclado; reduced motion; comparación visual vs prototipo Owner.

---

## CES-SUR-OWNER-FIN-THIRD-PARTY — Owner · Fondos de terceros (F53/F54)

Surface ID: CES-SUR-OWNER-FIN-THIRD-PARTY
POV: Owner
Capability IDs: cash.movement.create
Activity IDs: fondos-terceros, entrega-fondos-ajenos
Source: O src/surfaces/FinanceSurface.tsx (ThirdPartyWorkbench, F53/F54); .pcs/design/ces-inventory.md §3.2
Decision IDs: L-10, REJ-06
Classification: ADAPT (fondos de terceros y entrega)
Entry conditions: desde Finanzas caja/pagos; rol OWNER/STAFF.
Composition:
  1. Header: "Fondos de terceros", retorno.
  2. Origen, destinatario, importe, concepto.
  3. Entrega de fondos ajenos: confirmación de entrega.
  4. Acción principal: registrar.
Component IDs: TextInput (F03), Amount (F07), Button (F02), Dialog (F08).
Content rules: origen, destinatario, importe, concepto; no mezclar con fondos propios.
Geometry: móvil 390px formulario vertical; desktop 1280px/1440px panel lateral.
Data contract: fondos de terceros desde /v1/cash/*; mutación real.
Actions: completar datos; registrar entrega; cancelar.
Authorization: cash.movement.create; server-side (H01/H05).
State model: draft → review → processing → éxito confirmado / fallo probado / incierto.
Navigation: volver a caja tras registrar.
Interaction: formulario estándar.
Motion: feedback inmediato; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: operación incierta consultada por operationId.
Implementation mapping: apps/web/src/features/finance/FinanceWorkspace.tsx; O ThirdPartyWorkbench.
Acceptance: origen/destinatario/importe; entrega; teclado; reduced motion; comparación visual vs prototipo Owner.
