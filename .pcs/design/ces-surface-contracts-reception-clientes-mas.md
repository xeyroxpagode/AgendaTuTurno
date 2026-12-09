# CES — Contratos Reception Clientes/Más (T01.08 · CES-D11 complementario)

Fecha: 2026-12-08. Formato igual a ces-surface-contracts.md.

---

## CES-SUR-RECEPTION-CLIENTES — Reception · Clientes (búsqueda, ficha, turnos, pedidos)

Surface ID: CES-SUR-RECEPTION-CLIENTES
POV: Reception
Capability IDs: clients.read, bookings.read, orders.read
Activity IDs: buscar-cliente, ficha-cliente, turnos-cliente, pedidos-cliente
Source: R src/reception/surfaces/ClientesSurface.tsx; apps/web/src/features/clients/ClientsWorkspace.tsx; .pcs/design/ces-inventory.md §7
Decision IDs: L-05, REJ-01, REJ-02
Classification: ADAPT (clientes de recepción: búsqueda, ficha, actividad contextual)
Entry conditions: raíz Reception → Más → Clientes; o desde turno cliente; rol RECEPCIONISTA.
Composition:
  1. Header: "Clientes", retorno, nuevo cliente.
  2. Búsqueda y filtros.
  3. Lista de clientes: nombre, contacto.
  4. Ficha de cliente: turnos, pedidos, actividad contextual.
  5. Alta/edición de cliente.
Component IDs: TextInput/SearchInput (F03), FilterControl (F04), EntityRow/SelectionRow (F06), Avatar (F07), Button (F02), IconButton (F02), Dialog (F08).
Content rules: nombre, contacto, turnos, pedidos; sin datos ficticios.
Geometry: móvil 390px lista/ficha; desktop 1280px/1440px dos columnas; fila mínima 44–48px.
Data contract: clientes desde /v1/clients/*; turnos desde /v1/bookings/*; pedidos desde /v1/orders/*; lectura real.
Actions: buscar; filtrar; ver ficha; nuevo/editar cliente; ver turnos/pedidos; volver a Más.
Authorization: clients.read para consulta; clients.manage para alta/edición; server-side (H01/H08).
State model: loading, empty, normal, dense, error.
Navigation: ficha cliente → turnos/pedidos; nuevo → alta; volver a Más.
Interaction: fila de cliente táctil; búsqueda conserva contexto.
Motion: transición de lista/ficha; feedback inmediato; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: filtros conservados al regresar; búsqueda vacía muestra mensaje contextual.
Implementation mapping: apps/web/src/features/clients/ClientsWorkspace.tsx; R ClientesSurface.
Acceptance: lista vacía/uno/muchos; búsqueda; ficha con turnos/pedidos; teclado; reduced motion; comparación visual vs prototipo Reception.

---

## CES-SUR-RECEPTION-MAS — Reception · Más (clientes, servicios, cursos, cuenta)

Surface ID: CES-SUR-RECEPTION-MAS
POV: Reception
Capability IDs: clients.read, catalog.read, courses.read
Activity IDs: ir-a-clientes, ir-a-servicios, ir-a-cursos, ir-a-cuenta
Source: R src/reception/surfaces/MasSurface.tsx; apps/web/src/components/StaffHeader.tsx; .pcs/design/ces-inventory.md §7
Decision IDs: L-05, L-07, REJ-05
Classification: ADAPT (Más de recepción: clientes, servicios, cursos, cuenta como destinos secundarios)
Entry conditions: raíz Reception → Más; rol RECEPCIONISTA.
Composition:
  1. Header: "Más", retorno.
  2. Destinos: Clientes, Servicios, Cursos, Cuenta.
  3. Cada destino con icono, título y subtítulo.
  4. No apilar Mi cuenta como regreso obligado; retorno conserva origen pertinente.
Component IDs: EntityRow (F06), IconButton (F02), Button (F02).
Content rules: destinos de recepción; sin identidad de marca ajena.
Geometry: móvil 390px lista; desktop 1280px/1440px dos columnas; fila mínima 44–48px.
Data contract: navegación contextual (no datos de negocio); lectura local de contexto.
Actions: ir a clientes; ir a servicios; ir a cursos; ir a cuenta; volver a agenda.
Authorization: clients.read/catalog.read/courses.read; server-side (H01/H02/H07).
State model: loading, normal, error.
Navigation: cada destino a su surface correspondiente; volver a agenda raíz.
Interaction: fila táctil con chevron.
Motion: transición de navegación; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: error de carga con reintentar.
Implementation mapping: apps/web/src/components/StaffHeader.tsx; R MasSurface/ServiciosView/CursosView/CuentaView.
Acceptance: 4 destinos; navegación; teclado; reduced motion; comparación visual vs prototipo Reception.
