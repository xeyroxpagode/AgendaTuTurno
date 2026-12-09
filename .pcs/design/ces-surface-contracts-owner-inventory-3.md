# CES — Contratos Owner Inventario Recepción/Consumo (T01.08 · CES-D11 complementario)

Fecha: 2026-12-08. Formato igual a ces-surface-contracts.md.

---

## CES-SUR-OWNER-INV-RECEIVE — Owner · Inventario Recepcionar/Comprar (I18–I21)

Surface ID: CES-SUR-OWNER-INV-RECEIVE
POV: Owner
Capability IDs: inventory.operate, inventory.manage
Activity IDs: recepcionar-mercaderia, compra-vinculada, detalle-recepcion
Source: O src/surfaces/InventorySurface.tsx (ReceiveScreen/PurchaseScreen/ReceiptDetail, I18–I21); .pcs/design/ces-inventory.md §3.3
Decision IDs: L-05, REJ-04
Classification: ADAPT (recepción de mercadería y compra vinculada)
Entry conditions: desde raíz Inventario "Registrar ingreso" o "Compras"; rol OWNER o STAFF con inventory.operate/manage.
Composition:
  1. Header: "Recepcionar mercadería" o "Compra vinculada", retorno.
  2. Proveedor, documento, fecha.
  3. Líneas de recepción: artículo, cantidad esperada, cantidad recibida.
  4. Detalle de recepción (I21).
  5. Acción principal: confirmar recepción (primaria).
Component IDs: TextInput (F03), Amount (F07), QuantityStepper (F03), EntityRow (F06), Button (F02), Dialog (F08), StatusIndicator (F07).
Content rules: proveedor, documento, fecha, artículo, cantidad esperada/recibida, estado.
Geometry: móvil 390px formulario vertical; desktop 1280px/1440px panel lateral; acción principal ≥44px.
Data contract: recepción desde /v1/inventory/*; mutación con ledger de inventario (H04).
Actions: seleccionar proveedor/documento; completar líneas; confirmar recepción; cancelar.
Authorization: inventory.operate para ingreso; inventory.manage para compra vinculada; server-side (H01/H04).
State model: draft → review → processing → éxito confirmado / fallo probado / incierto; loading; disabled.
Navigation: volver a raíz Inventario tras recibir; detalle recepción → ReceiptDetail.
Interaction: cantidad recibida editable; validación contra stock; botón principal deshabilitado durante busy.
Motion: feedback inmediato sin éxito falso; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: operación pendiente conservada en sessionStorage (H04); operación incierta consultada por operationId.
Implementation mapping: apps/web/src/features/inventory/InventoryWorkspace.tsx (ReceiveScreen/PurchaseScreen); O ReceiveScreen/PurchaseScreen/ReceiptDetail.
Acceptance: proveedor/documento; líneas de recepción; confirmación; operación incierta; teclado; reduced motion; comparación visual vs prototipo Owner.

---

## CES-SUR-OWNER-INV-CONSUME — Owner · Inventario Consumo (I22–I24)

Surface ID: CES-SUR-OWNER-INV-CONSUME
POV: Owner
Capability IDs: inventory.consume, attendance.read
Activity IDs: registrar-consumo, selecion-atencion, consumos-profesional
Source: O src/surfaces/InventorySurface.tsx (ConsumeScreen/AttentionPicker/ConsumptionByStaff, I22–I24); .pcs/design/ces-inventory.md §3.3
Decision IDs: L-15, REJ-06, CON-07
Classification: ADAPT (registro de consumo vinculado a atención)
Entry conditions: desde raíz Inventario "Registrar consumo" o desde atención; rol OWNER o STAFF con inventory.consume.
Composition:
  1. Header: "Registrar consumo", retorno.
  2. Seleccionar atención (opcional): cliente, servicio, profesional.
  3. Insumos disponibles con existencia.
  4. Cantidad por insumo (QuantityStepper).
  5. Advertencia si cantidad > disponible.
  6. Acción principal: confirmar consumo (primaria).
Component IDs: EntitySelector (F04), QuantityStepper (F03), Amount (F07), StatusIndicator (F07), Button (F02), Dialog (F08).
Content rules: insumo, cantidad, unidad, existencia disponible; atención vinculada opcional; no inferir consumos del turno (H04).
Geometry: móvil 390px formulario vertical; desktop 1280px/1440px panel lateral; acción principal ≥44px.
Data contract: consumo desde /v1/inventory/*; atención desde /v1/attendance/*; mutación con operationId.
Actions: seleccionar atención; elegir insumo; ajustar cantidad; confirmar consumo; cancelar.
Authorization: inventory.consume; attendance.read (opcional); server-side (H03/H04).
State model: draft → review → processing → éxito confirmado / fallo probado / incierto; loading; disabled.
Navigation: volver a raíz Inventario o atención tras consumir.
Interaction: insumo táctil; cantidad con límites; advertencia visual si insuficiente.
Motion: feedback inmediato (pressed/loading); reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: borrador de consumo conservado al cerrar si dirty; operación incierta consultada por operationId.
Implementation mapping: apps/web/src/features/inventory/InventoryWorkspace.tsx (ConsumeScreen); O ConsumeScreen/AttentionPicker/ConsumptionByStaff.
Acceptance: insumo/cantidad; existencia disponible; atención vinculada; operación incierta; teclado; reduced motion; comparación visual vs prototipo Owner.
