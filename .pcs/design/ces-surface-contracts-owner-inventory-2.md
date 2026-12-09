# CES — Contratos Owner Inventario Detalle/Existencias (T01.08 · CES-D11 complementario)

Fecha: 2026-12-08. Formato igual a ces-surface-contracts.md.

---

## CES-SUR-OWNER-INV-DETAIL — Owner · Inventario Detalle/Edición (I8–I13)

Surface ID: CES-SUR-OWNER-INV-DETAIL
POV: Owner
Capability IDs: inventory.read, inventory.manage
Activity IDs: detalle-producto, detalle-insumo, editar-articulo, disponibilidad-publica, imagen, stock-minimo
Source: O src/surfaces/InventorySurface.tsx (ArticleDetail/ArticleEditor, I8–I13); .pcs/design/ces-inventory.md §3.3
Decision IDs: L-05, REJ-04
Classification: ADAPT (detalle y edición de artículo)
Entry conditions: desde raíz Inventario tocando un artículo; rol OWNER o STAFF con inventory.read/manage.
Composition:
  1. Header: "Detalle de artículo", retorno, editar.
  2. Resumen: nombre, categoría, SKU, unidad, precio, existencia.
  3. Disponibilidad pública (toggle).
  4. Imagen con fallback.
  5. Stock mínimo y umbral de atención.
  6. Edición: campos editables, guardar cambios.
  7. Acción principal: guardar (primaria, deshabilitada si sin cambios).
Component IDs: EntityRow (F06), Amount (F07), Quantity (F07), StatusIndicator (F07), Toggle (F04), ImageUpload (F07), Button (F02), TextInput (F03), Dialog (F08).
Content rules: nombre, categoría, SKU, unidad, precio, existencia física/disponible/comprometida, disponibilidad pública, stock mínimo.
Geometry: móvil 390px formulario vertical; desktop 1280px/1440px panel lateral; acción principal ≥44px.
Data contract: artículo desde /v1/inventory/*; mutación real.
Actions: ver detalle; editar; guardar; desactivar artículo; cancelar.
Authorization: inventory.read para consulta; inventory.manage para editar/desactivar; server-side (H01/H04).
State model: draft → review → processing → éxito confirmado / fallo probado / incierto; loading; disabled.
Navigation: volver a raíz Inventario tras guardar; desactivar → confirmación.
Interaction: edición solo al hacer clic "Editar"; guardar explícito; no por focus.
Motion: feedback inmediato (pressed/loading); reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: cambios sin guardar protegidos al cerrar (dirty); operación incierta consultada por operationId.
Implementation mapping: apps/web/src/features/inventory/InventoryWorkspace.tsx (ArticleDetail/Editor); O ArticleDetail/ArticleEditor.
Acceptance: detalle completo; edición; disponibilidad pública; stock mínimo; teclado; reduced motion; comparación visual vs prototipo Owner.

---

## CES-SUR-OWNER-INV-LOCATIONS — Owner · Inventario Ubicaciones y Movimientos (I14–I17)

Surface ID: CES-SUR-OWNER-INV-LOCATIONS
POV: Owner
Capability IDs: inventory.read, inventory.operate
Activity IDs: existencias-ubicacion, historial-movimientos, detalle-movimiento, registrar-movimiento
Source: O src/surfaces/InventorySurface.tsx (LocationBalances/MovementHistory/MovementDetail/OperationsSheet, I14–I17); .pcs/design/ces-inventory.md §3.3
Decision IDs: L-05, REJ-04
Classification: ADAPT (existencias por ubicación, historial y movimientos)
Entry conditions: desde raíz Inventario "Ubicaciones" o "Movimientos"; rol OWNER o STAFF con inventory.read/operate.
Composition:
  1. Header: "Existencias por ubicación" o "Historial de movimientos", retorno.
  2. Lista de ubicaciones con saldo por artículo.
  3. Historial de movimientos: tipo, artículo, importe, fecha, actor.
  4. Detalle de movimiento.
  5. Registrar movimiento: tipo, artículo, cantidad, origen.
Component IDs: EntityRow (F06), Amount (F07), StatusIndicator (F07), Button (F02), TextInput (F03), QuantityStepper (F03), Dialog (F08).
Content rules: ubicación, artículo, saldo, tipo de movimiento, cantidad, fecha, actor; no inferir consumos del turno (H04).
Geometry: móvil 390px lista; desktop 1280px/1440px tabla de dos columnas; fila mínima 44–48px.
Data contract: ubicaciones y movimientos desde /v1/inventory/*; lectura/mutación real.
Actions: ver ubicación; ver historial; registrar movimiento; detalle movimiento; cancelar.
Authorization: inventory.read para consulta; inventory.operate para registrar movimiento; server-side (H01/H04).
State model: loading, empty, normal, dense, error, pending.
Navigation: detalle movimiento → MovementDetail; registrar movimiento → formulario; volver a raíz.
Interaction: fila táctil; registro de movimiento con validación de stock disponible.
Motion: transición de lista; feedback inmediato; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: operación pendiente conservada; borrador de movimiento conservado si dirty.
Implementation mapping: apps/web/src/features/inventory/InventoryWorkspace.tsx (LocationBalances/MovementHistory); O LocationBalances/MovementHistory/MovementDetail/OperationsSheet.
Acceptance: lista de ubicaciones; historial de movimientos; registro de movimiento; teclado; reduced motion; comparación visual vs prototipo Owner.
