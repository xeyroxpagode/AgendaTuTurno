# CES — Contratos Owner Finanzas Ventas/Cobros (T01.08 · CES-D11 complementario)

Fecha: 2026-12-08. Formato igual a ces-surface-contracts.md.

---

## CES-SUR-OWNER-FIN-SALE — Owner · Venta desde atención / Venta libre (F12/F13/F14/F15/F16/F65)

Surface ID: CES-SUR-OWNER-FIN-SALE
POV: Owner
Capability IDs: sales.create, clients.read, inventory.read
Activity IDs: crear-venta, seleccionar-atencion, incorporar-productos, lineas-descuentos, revisar-venta, venta-libre-productos
Source: O src/surfaces/FinanceSurface.tsx (SaleWorkbench, F12–F16/F65); .pcs/design/ces-inventory.md §3.2
Decision IDs: L-10, L-12, REJ-03, REJ-06, CON-07
Classification: ADAPT (workbench de venta con líneas, descuentos y revisión)
Entry conditions: desde Finanzas "Registrar venta" o desde atención; rol OWNER/STAFF con sales.create.
Composition:
  1. Header: "Venta", retorno, contexto (atención/cliente si aplica).
  2. Selección de atención (F13) o cliente (F66) si venta libre.
  3. Incorporar productos (F14): buscador de productos/catálogo.
  4. Líneas y descuentos (F15): producto, cantidad, importe, descuento.
  5. Revisar venta (F16): resumen de líneas, totales, medios estimados.
  6. Acción principal: registrar cobro (F17).
Component IDs: EntitySelector (F04), TextInput/SearchInput (F03), QuantityStepper (F03), Amount (F07), Button (F02), Dialog/BottomSheet (F08).
Content rules: producto, cantidad, precio, descuento, total; intención no es venta confirmada hasta cobro.
Geometry: móvil 390px formulario vertical por pasos; desktop 1280px/1440px panel lateral; acción principal ≥44px.
Data contract: venta desde /v1/sales/*; productos desde catálogo real; atención desde /v1/attendance.
Actions: seleccionar atención/cliente; agregar producto; ajustar cantidad/descuento; revisar; confirmar cobro.
Authorization: sales.create; clients.read; server-side (H01/H03/H05).
State model: draft → review → processing → éxito confirmado / fallo probado / incierto; loading; disabled.
Navigation: volver a Finanzas o atención tras confirmar; detalle de producto.
Interaction: avance de paso explícito; revisión editable por paso; confirmación deshabilitada si incompleto.
Motion: transición de paso sincronizada; feedback inmediato sin éxito falso; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: borrador en sessionStorage; operación incierta consultada por operationId; no reintentar ciego.
Implementation mapping: apps/web/src/features/finance/FinanceWorkspace.tsx (FinanceView VENTAS/COBRO); O SaleWorkbench/CollectionWorkbench.
Acceptance: líneas/cantidades; descuentos; totales; revisión editable; operación incierta; teclado; reduced motion; comparación visual vs prototipo Owner.

---

## CES-SUR-OWNER-FIN-COLLECTION — Owner · Cobro y medios de pago (F17–F21/F68/F69)

Surface ID: CES-SUR-OWNER-FIN-COLLECTION
POV: Owner
Capability IDs: sales.confirm, payments.read, cash.read
Activity IDs: registrar-cobro, objeto-cobrar, distribuir-medios, revisar-cobro, detalle-cobro, verificar-cobro-externo, distribuir-cobro
Source: O src/surfaces/FinanceSurface.tsx (CollectionWorkbench, F17–F21/F68/F69); .pcs/design/ces-inventory.md §3.2
Decision IDs: L-10, REJ-06, CON-07
Classification: ADAPT (cobro con medios de pago y revisión)
Entry conditions: desde venta pendiente o atención; rol OWNER/STAFF con sales.confirm/payments.read.
Composition:
  1. Header: "Registrar cobro", retorno, objeto a cobrar (venta/atención/pedido).
  2. Importe pendiente y medio de pago.
  3. Distribuir por medios (efectivo, transferencia, tarjeta, mixto).
  4. Revisar cobro (F20): resumen antes de confirmar.
  5. Detalle de cobro (F21) y verificar cobro externo (F68).
  6. Feedback: pending / éxito / error / incierto.
Component IDs: Amount (F07), PaymentMethodSelector (F10), Button (F02), StatusIndicator (F07), Dialog (F08).
Content rules: importe confirmado/desconocido/vacío; medio de pago; operación; estado.
Geometry: móvil 390px sheet vertical; desktop 1280px/1440px panel lateral; acción principal ≥44px.
Data contract: cobro desde /v1/sales/* y /v1/checkout/*; mutación con operationId.
Actions: elegir medio; distribuir importe; revisar; confirmar; verificar externo.
Authorization: sales.confirm; payments.read; server-side (H01/H05).
State model: draft → review → processing → éxito confirmado / fallo probado / incierto; loading.
Navigation: confirmado → detalle de cobro o resumen; incierto → consultar estado por operationId.
Interaction: medio de pago táctil; botón principal deshabilitado durante busy.
Motion: feedback inmediato (pressed/loading) sin éxito falso; animación de confirmación tras resultado verificado; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: operación con respuesta perdida consultada por operationId; borrador de cobro conservado.
Implementation mapping: apps/web/src/features/finance/FinanceWorkspace.tsx (FinanceView COBRO); O CollectionWorkbench.
Acceptance: medios de pago; pago mixto; revisión; operación incierta; teclado; reduced motion; comparación visual vs prototipo Owner.

---

## CES-SUR-OWNER-FIN-RENTAL — Owner · Alquiler P2 (F28)

Surface ID: CES-SUR-OWNER-FIN-RENTAL
POV: Owner
Capability IDs: sales.create, obligations.read
Activity IDs: alquiler-p2
Source: O src/surfaces/FinanceSurface.tsx (RentalWorkbench, F28); .pcs/design/ces-inventory.md §3.2
Decision IDs: L-10, REJ-06
Classification: ADAPT (alquiler entre pares P2)
Entry conditions: desde Finanzas acciones financieras; rol OWNER/STAFF.
Composition:
  1. Header: "Alquiler P2", retorno.
  2. Datos del alquiler: contraparte, concepto, importe, vencimiento.
  3. Acción principal: registrar.
Component IDs: TextInput (F03), Amount (F07), DateInput (F03), Button (F02).
Content rules: contraparte, concepto, importe, fecha de vencimiento.
Geometry: móvil 390px formulario vertical; desktop 1280px/1440px panel lateral.
Data contract: alquiler desde /v1/obligations/* o /v1/sales/*; lectura/mutación real.
Actions: completar datos; registrar alquiler.
Authorization: sales.create/obligations.read; server-side (H01/H05).
State model: draft → review → processing → éxito confirmado / fallo probado / incierto.
Navigation: volver a Finanzas tras registrar.
Interaction: formulario estándar; validación antes de enviar.
Motion: feedback inmediato; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: operación incierta consultada por operationId.
Implementation mapping: apps/web/src/features/finance/FinanceWorkspace.tsx; O RentalWorkbench.
Acceptance: datos completos; importe; vencimiento; teclado; reduced motion; comparación visual vs prototipo Owner.

---

## CES-SUR-OWNER-FIN-ADVANCE — Owner · Anticipos, seña y crédito (F29–F32/F72)

Surface ID: CES-SUR-OWNER-FIN-ADVANCE
POV: Owner
Capability IDs: sales.create, obligations.read, clients.read
Activity IDs: anticipo, aplicar-anticipo, seña-reserva, resolver-seña, credito-cliente
Source: O src/surfaces/FinanceSurface.tsx (AdvanceWorkbench, F29–F32/F72); .pcs/design/ces-inventory.md §3.2
Decision IDs: L-10, REJ-06
Classification: ADAPT (anticipos y señas)
Entry conditions: desde Finanzas acciones financieras; rol OWNER/STAFF.
Composition:
  1. Header: "Anticipo / Seña", retorno.
  2. Tipo: anticipo | aplicación | seña de reserva | crédito de cliente.
  3. Cliente, importe, concepto, vencimiento si aplica.
  4. Acción principal: registrar.
Component IDs: SegmentedControl (F04, modo toggle), TextInput (F03), Amount (F07), DateInput (F03), Button (F02).
Content rules: tipo, cliente, importe, concepto; crédito de cliente sin cobro académico.
Geometry: móvil 390px formulario vertical; desktop 1280px/1440px panel lateral.
Data contract: anticipo/seña desde /v1/sales/* o /v1/obligations/*; mutación real.
Actions: elegir tipo; completar datos; registrar.
Authorization: sales.create/obligations.read/clients.read; server-side (H01/H05/H08).
State model: draft → review → processing → éxito confirmado / fallo probado / incierto.
Navigation: volver a Finanzas tras registrar.
Interaction: segmento cambia campos mostrados; validación antes de enviar.
Motion: transición de segmento; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: operación incierta consultada por operationId.
Implementation mapping: apps/web/src/features/finance/FinanceWorkspace.tsx; O AdvanceWorkbench.
Acceptance: tipo anticipo/seña/crédito; importe; cliente; teclado; reduced motion; comparación visual vs prototipo Owner.
