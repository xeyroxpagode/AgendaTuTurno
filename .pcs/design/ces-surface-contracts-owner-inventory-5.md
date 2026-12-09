# CES — Contratos Owner Inventario Pedidos (T01.08 · CES-D11 complementario)

Fecha: 2026-12-08. Formato igual a ces-surface-contracts.md.

---

## CES-SUR-OWNER-INV-ORDERS — Owner · Inventario Pedidos (I31–I37)

Surface ID: CES-SUR-OWNER-INV-ORDERS
POV: Owner
Capability IDs: inventory.operate, orders.read, sales.read
Activity IDs: pedidos-retirar, detalle-pedido, preparar-pedido, listo-retirar, cobro-pedido, entregar-pedido, cancelar-pedido
Source: O src/surfaces/InventorySurface.tsx (OrdersList/OrderDetail/PrepareScreen/PaymentScreen/DeliveryScreen/CancelScreen, I31–I37); .pcs/design/ces-inventory.md §3.3
Decision IDs: L-05, REJ-06
Classification: ADAPT (gestión de pedidos de inventario)
Entry conditions: desde raíz Inventario "Pedidos"; rol OWNER o STAFF con inventory.operate/orders.read/sales.read.
Composition:
  1. Header: "Pedidos para retirar", retorno.
  2. Lista de pedidos: cliente, artículos, estado, fecha.
  3. Detalle de pedido: artículos, cantidades, importe.
  4. Preparar pedido: marcar artículos listos.
  5. Listo para retirar / cobro de pedido / entregar / cancelar.
  6. Feedback de operación.
Component IDs: EntityRow (F06), SelectionRow (F06), Amount (F07), StatusIndicator (F07), QuantityStepper (F03), Button (F02), IconButton (F02), Dialog (F08).
Content rules: pedido, cliente, artículos, cantidades, estado, importe; venta ≠ cobro ≠ entrega.
Geometry: móvil 390px lista/detalle; desktop 1280px/1440px dos columnas (lista + detalle); fila mínima 44–48px.
Data contract: pedidos desde /v1/orders/* o /v1/inventory/*; lectura/mutación real.
Actions: ver lista; ver detalle; preparar; listo para retirar; cobrar; entregar; cancelar.
Authorization: inventory.operate para preparar/entregar; orders.read para consulta; sales.read para cobro; server-side (H01/H05/H06).
State model: loading, empty, normal, dense, error, pending (operación en curso).
Navigation: detalle pedido → OrderDetail; preparar → PrepareScreen; volver a raíz Inventario.
Interaction: fila de pedido táctil; cambio de estado con confirmación; botón principal deshabilitado durante busy.
Motion: transición de lista/detalle; feedback inmediato sin éxito falso; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: operación pendiente conservada; borrador de pedido conservado si dirty; operación incierta consultada por operationId.
Implementation mapping: apps/web/src/features/inventory/InventoryWorkspace.tsx (OrdersList/OrderDetail); O OrdersList/OrderDetail/PrepareScreen/PaymentScreen/DeliveryScreen/CancelScreen.
Acceptance: lista vacía/uno/muchos; estados de pedido; preparar/entregar/cobrar; operación incierta; teclado; reduced motion; comparación visual vs prototipo Owner.
