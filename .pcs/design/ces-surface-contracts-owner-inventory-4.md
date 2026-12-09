# CES — Contratos Owner Inventario Traslado/Recuento/Pérdida (T01.08 · CES-D11 complementario)

Fecha: 2026-12-08. Formato igual a ces-surface-contracts.md.

---

## CES-SUR-OWNER-INV-TRANSFER — Owner · Inventario Traslado/Recuento/Pérdida (I25–I30)

Surface ID: CES-SUR-OWNER-INV-TRANSFER
POV: Owner
Capability IDs: inventory.operate, inventory.adjust
Activity IDs: trasladar, recuento-diferencia, perdida-cuarentena, destino-uso
Source: O src/surfaces/InventorySurface.tsx (TransferScreen/CountScreen/LossScreen/InspectScreen/AllocationScreen, I25–I30); .pcs/design/ces-inventory.md §3.3
Decision IDs: L-05, REJ-04, CON-03
Classification: ADAPT (traslado, recuento, pérdida, cuarentena, destino)
Entry conditions: desde raíz Inventario "Movimientos" o "Operaciones"; rol OWNER o STAFF con inventory.operate/adjust.
Composition:
  1. Header: "Trasladar" / "Recuento" / "Pérdida" / "Inspección" / "Destino", retorno.
  2. Origen y destino (traslado) o ubicación (recuento/pérdida).
  3. Artículo y cantidad.
  4. Motivo (pérdida/cuarentena/destino de uso).
  5. Acción principal: confirmar operación (primaria).
Component IDs: EntitySelector (F04), QuantityStepper (F03), Amount (F07), TextInput (F03), Button (F02), Dialog (F08), StatusIndicator (F07).
Content rules: origen/destino, artículo, cantidad, motivo, tipo de operación; no inferir consumos (H04).
Geometry: móvil 390px formulario vertical; desktop 1280px/1440px panel lateral; acción principal ≥44px.
Data contract: operación de inventario desde /v1/inventory/*; mutación con ledger (H04).
Actions: elegir tipo; origen/destino; artículo; cantidad; motivo; confirmar; cancelar.
Authorization: inventory.operate para traslado/recuento; inventory.adjust para pérdida/cuarentena; server-side (H01/H04).
State model: draft → review → processing → éxito confirmado / fallo probado / incierto; loading; disabled.
Navigation: volver a raíz Inventario tras operación.
Interaction: selector de artículo táctil; cantidad con validación; motivo obligatorio para pérdida.
Motion: feedback inmediato sin éxito falso; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: borrador conservado al cerrar si dirty; operación incierta consultada por operationId.
Implementation mapping: apps/web/src/features/inventory/InventoryWorkspace.tsx (Transfer/Count/Loss/Inspect/Allocation); O TransferScreen/CountScreen/LossScreen/InspectScreen/AllocationScreen.
Acceptance: tipo de operación; origen/destino; cantidad; motivo; operación incierta; teclado; reduced motion; comparación visual vs prototipo Owner.
