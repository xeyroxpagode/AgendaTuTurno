# CES — Contratos Owner Finanzas Pagos/Correcciones (T01.08 · CES-D11 complementario)

Fecha: 2026-12-08. Formato igual a ces-surface-contracts.md.

---

## CES-SUR-OWNER-FIN-CORRECTION — Owner · Corregir venta / Reintegro (F22/F23)

Surface ID: CES-SUR-OWNER-FIN-CORRECTION
POV: Owner
Capability IDs: sales.correct, money.refund
Activity IDs: corregir-venta, reintegro
Source: O src/surfaces/FinanceSurface.tsx (SaleCorrectionWorkbench, F22/F23); .pcs/design/ces-inventory.md §3.2
Decision IDs: L-10, REJ-06, CON-07
Classification: ADAPT (corrección de venta y reintegro)
Entry conditions: desde venta o cobro existente; rol OWNER/STAFF con sales.correct/money.refund.
Composition:
  1. Header: "Corregir venta" o "Reintegro", retorno, contexto de la operación origen.
  2. Motivo de corrección o reintegro.
  3. Importe afectado y líneas involucradas.
  4. Revisión antes de confirmar.
  5. Feedback: éxito confirmado / fallo probado / incierto.
Component IDs: TextInput (F03), Amount (F07), Button (F02), Dialog (F08), StatusIndicator (F07).
Content rules: motivo, importe, operación origen; no alterar reglas financieras.
Geometry: móvil 390px sheet vertical; desktop 1280px/1440px panel lateral; acción principal ≥44px.
Data contract: corrección desde /v1/sales/* o /v1/money/*; mutación con operationId e idempotencia.
Actions: seleccionar operación origen; especificar motivo/importe; revisar; confirmar; cancelar.
Authorization: sales.correct/money.refund; server-side (H01/H05).
State model: draft → review → processing → éxito confirmado / fallo probado / incierto; loading.
Navigation: volver a detalle de venta/cobro tras corregir.
Interaction: formulario estándar; botón principal deshabilitado durante busy.
Motion: feedback inmediato sin éxito falso; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: operación incierta consultada por operationId; no reintentar ciego.
Implementation mapping: apps/web/src/features/finance/FinanceWorkspace.tsx (FinanceView CORRECCIONES); O SaleCorrectionWorkbench.
Acceptance: motivo/importe; revisión; operación incierta; teclado; reduced motion; comparación visual vs prototipo Owner.

---

## CES-SUR-OWNER-FIN-PAYMENT — Owner · Registrar pago / Liquidación P2 (F26/F27/F58)

Surface ID: CES-SUR-OWNER-FIN-PAYMENT
POV: Owner
Capability IDs: obligations.pay, cash.movement.create
Activity IDs: registrar-pago, liquidacion-p2, handoff-liquidacion
Source: O src/surfaces/FinanceSurface.tsx (PaymentWorkbench, F26/F27/F58); .pcs/design/ces-inventory.md §3.2
Decision IDs: L-10, REJ-06
Classification: ADAPT (pago de obligaciones y liquidación P2)
Entry conditions: desde obligación por pagar o handoff liquidación; rol OWNER/STAFF.
Composition:
  1. Header: "Registrar pago" o "Liquidación P2", retorno.
  2. Obligación, importe pendiente, medio de pago.
  3. Distribución de pago si aplica.
  4. Acción principal: confirmar pago.
  5. Feedback de operación.
Component IDs: Amount (F07), PaymentMethodSelector (F10), Button (F02), StatusIndicator (F07), Dialog (F08).
Content rules: importe pendiente, medio, operación, estado.
Geometry: móvil 390px sheet vertical; desktop 1280px/1440px panel lateral.
Data contract: pago desde /v1/obligations/* o /v1/cash/*; mutación real.
Actions: elegir medio; distribuir; confirmar; cancelar.
Authorization: obligations.pay/cash.movement.create; server-side (H01/H05).
State model: draft → review → processing → éxito confirmado / fallo probado / incierto.
Navigation: volver a obligaciones tras pagar.
Interaction: medio táctil; validación antes de enviar.
Motion: feedback inmediato; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: operación incierta consultada por operationId.
Implementation mapping: apps/web/src/features/finance/FinanceWorkspace.tsx; O PaymentWorkbench.
Acceptance: importe/medio; confirmación; operación incierta; teclado; reduced motion; comparación visual vs prototipo Owner.

---

## CES-SUR-OWNER-FIN-RENTAL-P2 — Owner · Alquiler P2 / Handoff compra (F28/F59)

Surface ID: CES-SUR-OWNER-FIN-RENTAL-P2
POV: Owner
Capability IDs: sales.create, obligations.read
Activity IDs: alquiler-p2, handoff-compra
Source: O src/surfaces/FinanceSurface.tsx (RentalWorkbench, F28/F59); .pcs/design/ces-inventory.md §3.2
Decision IDs: L-10, REJ-06
Classification: ADAPT (alquiler P2 y handoff de compra)
Entry conditions: desde Finanzas acciones financieras; rol OWNER/STAFF.
Composition:
  1. Header: "Alquiler P2" o "Handoff compra", retorno.
  2. Contraparte, concepto, importe, fechas.
  3. Acción principal: registrar.
Component IDs: TextInput (F03), Amount (F07), DateInput (F03), Button (F02).
Content rules: contraparte, concepto, importe, fechas.
Geometry: móvil 390px formulario vertical; desktop 1280px/1440px panel lateral.
Data contract: alquiler/compra desde /v1/obligations/* o /v1/sales/*; mutación real.
Actions: completar datos; registrar; cancelar.
Authorization: sales.create/obligations.read; server-side (H01/H05).
State model: draft → review → processing → éxito confirmado / fallo probado / incierto.
Navigation: volver a Finanzas tras registrar.
Interaction: formulario estándar.
Motion: feedback inmediato; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: operación incierta consultada por operationId.
Implementation mapping: apps/web/src/features/finance/FinanceWorkspace.tsx; O RentalWorkbench.
Acceptance: datos completos; importe; fechas; teclado; reduced motion; comparación visual vs prototipo Owner.
