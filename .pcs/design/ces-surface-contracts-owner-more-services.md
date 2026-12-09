# CES — Contratos Owner Más Servicios (T01.08 · CES-D11 complementario)

Fecha: 2026-12-08. Formato igual a ces-surface-contracts.md.

---

## CES-SUR-OWNER-MORE-SERVICES — Owner · Más Servicios (M15–M25)

Surface ID: CES-SUR-OWNER-MORE-SERVICES
POV: Owner
Capability IDs: catalog.read, catalog.manage, staff-services.self.read
Activity IDs: detalle-servicio, crear-editar-servicio, variantes-precio-duracion, elegibilidad, publicacion, categorias, similares, impacto, lifecycle, historia
Source: O src/surfaces/MoreSurface.tsx (ServicesSurface, M15–M25); .pcs/design/ces-inventory.md §3.4
Decision IDs: L-05, CON-08
Classification: ADAPT (catálogo de servicios con variantes, precio, duración y elegibilidad)
Entry conditions: raíz Owner → Más → Servicios; rol OWNER o STAFF con catalog.read/manage.
Composition:
  1. Header: "Servicios", retorno, crear servicio.
  2. Lista de servicios: nombre, precio, duración, estado de publicación.
  3. Detalle de servicio: descripción, condiciones, variantes.
  4. Crear/editar servicio: nombre, precio, duración, categoría.
  5. Variantes, precio y duración: opciones de servicio.
  6. Profesionales habilitados: selección de quién puede ofrecerlo.
  7. Disponibilidad pública: toggle de publicación.
  8. Categorías y servicios similares.
  9. Impacto del cambio y historia de uso.
Component IDs: EntityRow (F06), Amount (F07), Quantity (F07), StatusIndicator (F07), Toggle (F04), TextInput (F03), TextArea (F03), SelectField (F03), Button (F02), IconButton (F02), Dialog (F08).
Content rules: nombre, precio, duración, categoría, descripción, condiciones, variantes, profesionales habilitados, publicación; no publicar mock.
Geometry: móvil 390px lista/formulario; desktop 1280px/1440px dos columnas (lista + detalle); fila mínima 44–48px.
Data contract: servicios desde /v1/catalog/* y /v1/staff-services/*; lectura/mutación real.
Actions: ver lista; ver detalle; crear/editar; variantes; profesionales habilitados; publicar; categorías; volver a Más.
Authorization: catalog.read para consulta; catalog.manage para crear/editar/publicar; server-side (H01/H02).
State model: loading, empty, normal, dense, error, pending (operación en curso).
Navigation: detalle servicio → variantes/elegibilidad; crear → formulario; volver a Más.
Interaction: fila de servicio táctil; toggle de publicación con confirmación; edición contextual.
Motion: transición de lista/detalle; feedback inmediato; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: borrador de servicio conservado al cerrar si dirty; operación incierta consultada por operationId.
Implementation mapping: apps/web/src/features/catalog/* y features/professionals/*; O ServicesSurface (ServiceEdit/ServiceVariants/ProfessionalEligibility/CategoryEditor/ServiceImpact).
Acceptance: lista vacía/uno/muchos; variantes; profesionales habilitados; publicación; operación incierta; teclado; reduced motion; comparación visual vs prototipo Owner.
