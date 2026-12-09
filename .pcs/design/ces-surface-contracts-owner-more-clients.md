# CES — Contratos Owner Más Clientes (T01.08 · CES-D11 complementario)

Fecha: 2026-12-08. Formato igual a ces-surface-contracts.md.

---

## CES-SUR-OWNER-MORE-CLIENTS — Owner · Más Clientes (M02–M14)

Surface ID: CES-SUR-OWNER-MORE-CLIENTS
POV: Owner
Capability IDs: clients.read, clients.manage
Activity IDs: buscar-cliente, ficha-cliente, alta-cliente, editar-cliente, duplicados-fusion, turnos-atenciones, compras-pedidos-cobros, notas-contacto, archivo-privacidad, historial-identidad
Source: O src/surfaces/MoreSurface.tsx (ClientsSurface, M02–M14); .pcs/design/ces-inventory.md §3.4
Decision IDs: L-05, L-06, REJ-01, REJ-02
Classification: ADAPT (gestión de clientes con ficha, duplicados y fusión)
Entry conditions: raíz Owner → Más → Clientes; rol OWNER o STAFF con clients.read/manage.
Composition:
  1. Header: "Clientes", retorno, nuevo cliente.
  2. Búsqueda y filtros (incluir archivados).
  3. Lista de clientes: nombre, contacto, turnos-atenciones, compras-pedidos-cobros.
  4. Ficha de cliente: identidad, contacto, historial.
  5. Alta/edición de cliente.
  6. Posibles duplicados y fusión de clientes.
  7. Notas y preferencias; contacto y consentimiento; archivo y privacidad; historial de identidad.
Component IDs: TextInput/SearchInput (F03), FilterControl (F04), EntityRow/SelectionRow (F06), Avatar (F07), Button (F02), IconButton (F02), Dialog/BottomSheet (F08), TextArea (F03).
Content rules: nombre, contacto, turnos/atenciones, compras/pedidos/cobros; sin datos ficticios; consentimiento y privacidad respetados.
Geometry: móvil 390px lista/ficha; desktop 1280px/1440px dos columnas (lista + ficha); fila mínima 44–48px.
Data contract: clientes desde /v1/clients/*; lectura/mutación real.
Actions: buscar; filtrar; ver ficha; nuevo/editar cliente; fusar duplicados; notas; archivo.
Authorization: clients.read para consulta; clients.manage para alta/edición/fusión/archivo; server-side (H01/H08).
State model: loading, empty, normal, dense, error, pending (operación en curso).
Navigation: ficha cliente → turnos/atenciones, compras/pedidos/cobros; nuevo → alta; duplicados → fusión.
Interaction: fila de cliente táctil; búsqueda conserva contexto; fusión con confirmación.
Motion: transición de lista/ficha; feedback inmediato; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: borrador de cliente conservado al cerrar si dirty; operación incierta consultada por operationId.
Implementation mapping: apps/web/src/features/clients/ClientsWorkspace.tsx; O ClientsSurface (ClientCreate/ClientEdit/MergeReview/ClientNotes/ClientContact/ArchiveReview).
Acceptance: lista vacía/uno/muchos; búsqueda; duplicados/fusión; notas/consentimiento; operación incierta; teclado; reduced motion; comparación visual vs prototipo Owner.
