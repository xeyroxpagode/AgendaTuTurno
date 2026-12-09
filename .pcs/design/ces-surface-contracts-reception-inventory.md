# CES — Contratos Reception Inventario (T01.08 · CES-D11 complementario)

Fecha: 2026-12-08. Formato igual a ces-surface-contracts.md.

---

## CES-SUR-RECEPTION-INVENTARIO — Reception · Inventario (consulta y operaciones delegadas)

Surface ID: CES-SUR-RECEPTION-INVENTARIO
POV: Reception
Capability IDs: inventory.read, inventory.operate, inventory.consume
Activity IDs: consultar-articulos, detalle-articulo, ingreso-ajuste, pedido-detalle
Source: R src/reception/surfaces/InventarioSurface.tsx; apps/web/src/features/inventory/ReceptionInventory.tsx; .pcs/design/ces-inventory.md §7
Decision IDs: L-05, L-15, REJ-01, REJ-02
Classification: ADAPT (inventario de recepción: productos/insumos/pedidos, operaciones delegadas)
Entry conditions: raíz Reception → Inventario; rol RECEPCIONISTA con inventory.read.
Composition:
  1. Header: "Inventario", retorno.
  2. Selector de vista: Productos | Insumos | Pedidos.
  3. Listado de artículos: nombre, categoría, existencia, criticidad.
  4. Detalle de artículo: lectura, ingreso, ajuste, pérdida, confirmación local.
  5. Ingreso de mercadería.
  6. Detalle de pedido.
Component IDs: SegmentedControl (F04, modo tabs), EntityRow/SelectionRow (F06), StatusIndicator (F07), Amount (F07), Quantity (F07), Button (F02), IconButton (F02), Dialog (F08).
Content rules: nombre, categoría, existencia física/disponible/comprometida, criticidad, ubicación, propósito; sin datos ficticios.
Geometry: móvil 390px columna única; desktop 1280px/1440px dos columnas; fila mínima 44–48px táctil.
Data contract: InventorySnapshot desde /v1/inventory/*; lectura real, sin mocks.
Actions: seleccionar artículo → detalle; ingreso; ajuste; ver pedido; retorno a raíz Reception.
Authorization: inventory.read para consulta; inventory.operate para ingreso/conteo; inventory.consume para consumo; server-side (H01/H04).
State model: loading, empty, normal, dense, error, pending (operación en curso).
Navigation: detalle artículo → ArticuloDetalle; ingreso → IngresoSheet; pedido → PedidoDetalle; retorno a raíz Reception.
Interaction: selección de fila con ChevronRight; segmento cambia vista sin recargar.
Motion: transición de segmento sincronizada (MOT-VIEW-001); sheet de entrada/salida (F08); reduced motion.
Responsive: 320/360/390/430 móvil columna única; 768 transición; 1280/1440 doble columna.
Recovery: operación pendiente conservada en sessionStorage (H04); cierre de sheet con dirty pregunta descarte.
Implementation mapping: apps/web/src/features/inventory/ReceptionInventory.tsx; R InventarioSurface/ArticuloDetalle/IngresoSheet/PedidoDetalle.
Acceptance: lista vacía/uno/muchos; textos extensos; importes largos; teclado; reduced motion; comparación visual vs prototipo Reception.
