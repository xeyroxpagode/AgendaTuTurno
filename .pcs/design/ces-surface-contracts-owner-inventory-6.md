# CES — Contratos Owner Inventario Devoluciones/Resultado (T01.08 · CES-D11 complementario)

Fecha: 2026-12-08. Formato igual a ces-surface-contracts.md.

---

## CES-SUR-OWNER-INV-RETURNS — Owner · Inventario Devoluciones/Faltante (I38–I42)

Surface ID: CES-SUR-OWNER-INV-RETURNS
POV: Owner
Capability IDs: inventory.operate, inventory.adjust, sales.read
Activity IDs: devolucion-cliente, devolucion-proveedor, venta-presencial, operacion-comercial-pendiente, faltante-comprometido
Source: O src/surfaces/InventorySurface.tsx (ReturnScreen/SupplierReturnScreen/InPersonSaleScreen/ShortageScreen, I38–I42); .pcs/design/ces-inventory.md §3.3
Decision IDs: L-05, REJ-04, CON-03
Classification: ADAPT (devoluciones, faltante, operación comercial pendiente)
Entry conditions: desde raíz Inventario "Operaciones" o "Pedidos"; rol OWNER o STAFF con inventory.operate/adjust/sales.read.
Composition:
  1. Header: "Devolución de cliente" / "Devolución a proveedor" / "Venta presencial" / "Faltante comprometido", retorno.
  2. Artículo, cantidad, motivo, estado original.
  3. Para devolución: cliente/proveedor, documento original.
  4. Para faltante: cantidad comprometida, resolución.
  5. Acción principal: confirmar operación (primaria).
Component IDs: EntitySelector (F04), QuantityStepper (F03), Amount (F07), TextInput (F03), Button (F02), Dialog (F08), StatusIndicator (F07).
Content rules: artículo, cantidad, motivo, documento original, tipo de operación; no duplicar como operaciones de stock (H04/H05/H06).
Geometry: móvil 390px formulario vertical; desktop 1280px/1440px panel lateral; acción principal ≥44px.
Data contract: operación desde /v1/inventory/* o /v1/sales/*; mutación con ledger (H04).
Actions: elegir tipo; artículo/cantidad; motivo; documento; confirmar; cancelar.
Authorization: inventory.operate para devolución/venta presencial; inventory.adjust para faltante; sales.read para consulta; server-side (H01/H04/H05/H06).
State model: draft → review → processing → éxito confirmado / fallo probado / incierto; loading; disabled.
Navigation: volver a raíz Inventario tras operación.
Interaction: formulario estándar; validación antes de enviar.
Motion: feedback inmediato sin éxito falso; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: borrador conservado al cerrar si dirty; operación incierta consultada por operationId.
Implementation mapping: apps/web/src/features/inventory/InventoryWorkspace.tsx (Return/SupplierReturn/InPersonSale/Shortage); O ReturnScreen/SupplierReturnScreen/InPersonSaleScreen/ShortageScreen.
Acceptance: tipo de operación; artículo/cantidad; motivo; operación incierta; teclado; reduced motion; comparación visual vs prototipo Owner.

---

## CES-SUR-OWNER-INV-LOCATION-RESULT — Owner · Inventario Ubicación/Resultado (I43–I44)

Surface ID: CES-SUR-OWNER-INV-LOCATION-RESULT
POV: Owner
Capability IDs: inventory.read
Activity IDs: ubicacion, resultado-operacion
Source: O src/surfaces/InventorySurface.tsx (LocationDetail/ResultScreen, I43–I44); .pcs/design/ces-inventory.md §3.3
Decision IDs: L-05, REJ-04
Classification: ADAPT (detalle de ubicación y resultado de operación)
Entry conditions: desde raíz Inventario "Ubicaciones" o tras operación; rol OWNER o STAFF con inventory.read.
Composition:
  1. Header: "Ubicación" o "Resultado de operación", retorno.
  2. Ubicación: nombre, código, artículos con saldo.
  3. Resultado de operación: tipo, importe, estado, fecha, actor.
  4. Acción: volver.
Component IDs: EntityRow (F06), Amount (F07), StatusIndicator (F07), Button (F02), Dialog (F08).
Content rules: ubicación/código/saldo; tipo/importe/estado/fecha/actor de resultado.
Geometry: móvil 390px detalle vertical; desktop 1280px/1440px panel lateral.
Data contract: ubicación desde /v1/inventory/*; resultado desde contexto de operación; lectura real.
Actions: ver detalle; volver; volver a operación.
Authorization: inventory.read; server-side (H01/H04).
State model: loading, empty, normal, error.
Navigation: volver a raíz Inventario o a operación origen.
Interaction: fila táctil; drill-down.
Motion: transición de detalle; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: error de carga con reintentar.
Implementation mapping: apps/web/src/features/inventory/InventoryWorkspace.tsx (LocationDetail/ResultScreen); O LocationDetail/ResultScreen.
Acceptance: ubicación con saldo; resultado de operación; teclado; reduced motion; comparación visual vs prototipo Owner.
