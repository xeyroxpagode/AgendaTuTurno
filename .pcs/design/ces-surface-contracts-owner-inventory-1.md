# CES — Contratos Owner Inventario Raíz/Creación (T01.08 · CES-D11 complementario)

Fecha: 2026-12-08. Formato igual a ces-surface-contracts.md.

---

## CES-SUR-OWNER-INV-ROOT — Owner · Inventario Raíz (I1–I4)

Surface ID: CES-SUR-OWNER-INV-ROOT
POV: Owner
Capability IDs: inventory.read, inventory.operate, inventory.manage
Activity IDs: consultar-existencias, gestionar-articulos, registrar-ingreso, contar-stock, gestionar-pedidos
Source: O src/surfaces/InventorySurface.tsx (InventorySurface, I1–I4); .pcs/design/ces-inventory.md §3.3
Decision IDs: L-05, L-15, REJ-01, REJ-02, REJ-04, CON-03, CON-06
Classification: ADAPT (raíz de inventario con selector de finalidad)
Entry conditions: raíz Owner → Más → Inventario; o /inventario directo. Rol OWNER o STAFF con inventory.read/manage/operate.
Composition:
  1. Header: "Inventario", retorno, acciones contextuales (Registro mercadería, Historial, Ubicaciones, Recuentos, Pedidos).
  2. Selector segmentado de finalidad: Productos | Insumos (F04, modo tabs).
  3. Barra de búsqueda + filtros (estado, uso, ubicación).
  4. Sección "Requieren atención": filas de stock bajo/crítico con advertencia.
  5. Sección "Otros artículos": listado de filas seleccionables.
  6. Estado vacío contextual cuando no hay coincidencias.
  7. Bottom navigation raíz (solo Staff); Owner usa navegación de Owner.
Component IDs: SegmentedControl (F04), EntityRow/SelectionRow (F06), SectionHeader (F06), EmptyList (F06), StatusIndicator (F07), Amount (F07), Quantity (F07), Button (F02), IconButton (F02), BottomSheet/Dialog (F08), StockRow (F10).
Content rules: nombre, categoría, precio, existencias física/disponible/comprometida, criticidad, ubicación, propósito (venta/interno/mixto). Sin datos ficticios.
Geometry: móvil 390px columna única; desktop 1280px/1440px dos columnas (atención + listado); fila mínima 44–48px táctil.
Data contract: InventorySnapshot desde /v1/inventory/*; lectura real, sin mocks.
Actions: seleccionar artículo → detalle; registrar mercadería; contar stock; ver historial; gestionar pedidos.
Authorization: inventory.read para consulta; inventory.operate para ingreso/conteo; inventory.manage para artículos/ubicación; server-side (H01/H04).
State model: loading, empty, normal, dense, error, pending (operación en curso), restricted (sin permiso).
Navigation: detalle artículo → ArticleDetail; registro mercadería → ReceiptSheet; pedidos → OrdersWorkspace; retorno a raíz Owner.
Interaction: selección de fila con ChevronRight; segmento cambia finalidad sin recargar; búsqueda conserva contexto.
Motion: transición de segmento sincronizada con valor (MOT-VIEW-001); sheet de entrada/salida (F08); reduced motion sin desplazamiento animado.
Responsive: 320/360/390/430 móvil columna única; 768 transición; 1280/1440 doble columna. Sin overflow horizontal.
Recovery: operación pendiente conservada en sessionStorage (H04); cierre de sheet con dirty pregunta descarte; fallback a reintentar.
Implementation mapping: apps/web/src/features/inventory/InventoryWorkspace.tsx (ROOT + ReceptionInventory); apps/web/src/app/(staff)/inventario/[...path]/page.tsx.
Acceptance: lista vacía/uno/muchos; textos extensos; importes largos; teclado; reduced motion; comparación visual vs prototipo Owner.

---

## CES-SUR-OWNER-INV-CREATE — Owner · Inventario Nuevo artículo/insumo (I5–I7)

Surface ID: CES-SUR-OWNER-INV-CREATE
POV: Owner
Capability IDs: inventory.manage
Activity IDs: nuevo-producto, nuevo-insumo, coincidencia-mixto
Source: O src/surfaces/InventorySurface.tsx (CreateArticleScreen, I5–I7); .pcs/design/ces-inventory.md §3.3
Decision IDs: L-05, REJ-04
Classification: ADAPT (creación de producto/insumo/artículo mixto)
Entry conditions: desde raíz Inventario "Nuevo producto/insumo"; rol OWNER o STAFF con inventory.manage.
Composition:
  1. Header: "Nuevo artículo", retorno, cancelar.
  2. Tipo de artículo: producto | insumo | mixto (SegmentedControl).
  3. Campos: nombre, categoría, SKU, unidad, precio, stock mínimo.
  4. Imagen (opcional) con fallback.
  5. Acción principal: crear artículo (primaria, deshabilitada si incompleto).
Component IDs: SegmentedControl (F04, modo segmented), TextInput (F03), Amount (F07), NumberInput (F03), ImageUpload (F07), Button (F02), Dialog (F08), FormFeedback (F03).
Content rules: nombre, categoría, SKU, unidad, precio, stock mínimo; tipo determina campos adicionales.
Geometry: móvil 390px formulario vertical; desktop 1280px/1440px panel lateral; acción principal ≥44px.
Data contract: artículo desde /v1/inventory/*; mutación real.
Actions: elegir tipo; completar campos; crear; cancelar.
Authorization: inventory.manage; server-side (H01/H04).
State model: draft → review → processing → éxito confirmado / fallo probado / incierto; loading; disabled.
Navigation: volver a raíz Inventario tras crear.
Interaction: segmento cambia campos mostrados; validación antes de enviar.
Motion: transición de segmento; feedback inmediato; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: borrador conservado al cerrar si dirty; operación incierta consultada por operationId.
Implementation mapping: apps/web/src/features/inventory/InventoryWorkspace.tsx (InventoryDialog/CreateArticle); O CreateArticleScreen.
Acceptance: tipo producto/insumo/mixto; campos obligatorios; imagen fallback; operación incierta; teclado; reduced motion; comparación visual vs prototipo Owner.
