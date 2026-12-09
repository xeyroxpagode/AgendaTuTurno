# CES — Contratos Barber Sheets (T01.08 · CES-D11 complementario)

Fecha: 2026-12-08. Formato igual a ces-surface-contracts.md.

---

## CES-SUR-BARBER-SHEET-FILTERS — Barber · Sheet Filtros (filters)

Surface ID: CES-SUR-BARBER-SHEET-FILTERS
POV: Barber
Capability IDs: bookings.read
Activity IDs: filtrar-turnos
Source: B src/barber/BarberApp.tsx (Overlays sheet "filters"); apps/web/src/features/agenda/AgendaWorkspace.tsx; .pcs/design/ces-inventory.md §4
Decision IDs: L-15, REJ-04
Classification: ADAPT (filtros de agenda: todos/confirmadas/atendidas/canceladas)
Entry conditions: desde agenda Barber "Abrir filtros"; rol BARBER.
Composition:
  1. Sheet: "Filtros", subtítulo "Aplicar el filtro a la raíz actual."
  2. Opciones: Todos | Confirmadas | Atendidas | Canceladas (para agenda); Todos | Bajo stock | Agotados (para insumos).
  3. Acción "Restablecer".
  4. Cierre al seleccionar.
Component IDs: EntityRow/SelectionRow (F06), StatusIndicator (F07), Button (F02), Sheet/Dialog (F08).
Content rules: filtro de estado según raíz activa; selección única.
Geometry: móvil 390px sheet desde abajo; desktop 1280px/1440px panel lateral estrecho; fila mínima 44–48px.
Data contract: filtro aplicado a consulta de agenda/inventario; lectura real.
Actions: elegir filtro; restablecer; cerrar.
Authorization: bookings.read; server-side (H01/H03).
State model: normal, error.
Navigation: cerrar con filtro aplicado; volver a agenda.
Interaction: fila de filtro táctil con aria-pressed; cierre al seleccionar.
Motion: apertura/cierre de sheet (F08); reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: filtro conservado al regresar; restablecer limpia filtro.
Implementation mapping: apps/web/src/features/agenda/AgendaWorkspace.tsx (filtros); B BarberApp Overlays sheet filters.
Acceptance: opciones según raíz; selección única; restablecer; teclado; reduced motion; comparación visual vs prototipo Barber.

---

## CES-SUR-BARBER-SHEET-SERVICES — Barber · Sheet Servicios (services)

Surface ID: CES-SUR-BARBER-SHEET-SERVICES
POV: Barber
Capability IDs: catalog.read
Activity IDs: seleccionar-servicio
Source: B src/barber/BarberApp.tsx (Picker type="service"); apps/web/src/features/booking/BookingDirect.tsx; .pcs/design/ces-inventory.md §4
Decision IDs: L-08, REJ-03
Classification: ADAPT (selección de servicio en contexto de reserva)
Entry conditions: desde nuevo turno/reprogramar "Seleccionar servicio"; rol BARBER.
Composition:
  1. Sheet: "Servicios autorizados", cierre.
  2. Búsqueda (opcional).
  3. Lista de servicios: nombre, duración.
  4. Selección con chevron.
Component IDs: TextInput/SearchInput (F03), EntityRow/SelectionRow (F06), Quantity (F07), Button (F02), Sheet/Dialog (F08).
Content rules: servicio, duración; servicios autorizados para el profesional.
Geometry: móvil 390px sheet desde abajo; desktop 1280px/1440px panel lateral estrecho; fila mínima 44–48px.
Data contract: servicios desde /v1/catalog/*; lectura real.
Actions: buscar; seleccionar servicio; cerrar.
Authorization: catalog.read; server-side (H02).
State model: loading, empty, normal, error.
Navigation: seleccionar → volver a reserva con servicio; cerrar sin selección.
Interaction: fila de servicio táctil; búsqueda sin recarga.
Motion: apertura/cierre de sheet; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: búsqueda conservada al cerrar y reabrir.
Implementation mapping: apps/web/src/features/booking/BookingDirect.tsx; B BarberApp Picker services.
Acceptance: lista de servicios; duración; selección; teclado; reduced motion; comparación visual vs prototipo Barber.

---

## CES-SUR-BARBER-SHEET-CLIENTS — Barber · Sheet Clientes (clients)

Surface ID: CES-BARBER-SHEET-CLIENTS
POV: Barber
Capability IDs: clients.read, clients.manage
Activity IDs: seleccionar-cliente, alta-breve-cliente
Source: B src/barber/BarberApp.tsx (Picker type="client"); apps/web/src/features/clients/ClientsWorkspace.tsx; .pcs/design/ces-inventory.md §4
Decision IDs: L-08, H3-02
Classification: ADAPT (selección de cliente o alta breve contextual)
Entry conditions: desde nuevo turno/reprogramar "Seleccionar cliente"; rol BARBER.
Composition:
  1. Sheet: "Seleccionar cliente", cierre.
  2. Búsqueda con autoFocus.
  3. Lista de clientes: nombre, teléfono.
  4. Alta breve: nombre y teléfono (condicional).
  5. Selección con chevron.
Component IDs: TextInput/SearchInput (F03), EntityRow/SelectionRow (F06), Button (F02), Sheet/Dialog (F08).
Content rules: cliente, nombre, teléfono; alta breve contextual sin ficha completa.
Geometry: móvil 390px sheet desde abajo; desktop 1280px/1440px panel lateral estrecho; fila mínima 44–48px.
Data contract: clientes desde /v1/clients/*; alta breve desde /v1/clients/*; lectura/mutación real.
Actions: buscar; seleccionar cliente; alta breve; cerrar.
Authorization: clients.read para consulta; clients.manage para alta breve; server-side (H01/H08).
State model: loading, empty, normal, error.
Navigation: seleccionar → volver a reserva con cliente; alta breve → crear y seleccionar; cerrar.
Interaction: fila de cliente táctil; autoFocus en búsqueda; alta breve con validación.
Motion: apertura/cierre de sheet; feedback inmediato; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: búsqueda conservada al cerrar y reabrir; alta breve con operación incierta consultada por operationId.
Implementation mapping: apps/web/src/features/clients/ClientsWorkspace.tsx; B BarberApp Picker clients.
Acceptance: lista de clientes; alta breve; selección; teclado; reduced motion; comparación visual vs prototipo Barber.

---

## CES-SUR-BARBER-SHEET-TIME — Barber · Sheet Horario (time)

Surface ID: CES-BARBER-SHEET-TIME
POV: Barber
Capability IDs: bookings.read, schedules.self.read
Activity IDs: seleccionar-hora
Source: B src/barber/BarberApp.tsx (Picker type="time"); apps/web/src/features/booking/BookingControls.tsx (BookingCalendar/TimeSlot); .pcs/design/ces-inventory.md §4
Decision IDs: L-08, REJ-04
Classification: ADAPT (selección de horario disponible)
Entry conditions: desde nuevo turno/reprogramar "Seleccionar horario"; rol BARBER.
Composition:
  1. Sheet: "Disponibilidad", subtítulo fecha · horarios libres para este día.
  2. Grid de horarios (ej. 09:00, 10:00, 11:00, 12:00, 14:00, 15:30, 17:00, 18:00).
  3. Horarios ocupados deshabilitados con etiqueta "Ocupado".
  4. Selección de hora libre.
Component IDs: TimeSlot (F09), Button (F02), Sheet/Dialog (F08).
Content rules: hora, estado (libre/ocupado); disponibilidad real del profesional.
Geometry: móvil 390px sheet desde abajo; desktop 1280px/1440px panel lateral estrecho; fila mínima 44–48px.
Data contract: disponibilidad desde /v1/staff/availability/*; lectura real.
Actions: elegir hora libre; cerrar.
Authorization: bookings.read/schedules.self.read; server-side (H01/H03).
State model: loading, normal, error.
Navigation: seleccionar → volver a reserva con hora; cerrar sin selección.
Interaction: botón de hora táctil; ocupado deshabilitado; selección única.
Motion: apertura/cierre de sheet; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: fecha seleccionada conservada; error de disponibilidad con reintentar.
Implementation mapping: apps/web/src/features/booking/BookingControls.tsx (TimeSlot/BookingCalendar); B BarberApp Picker time.
Acceptance: horarios libres/ocupados; selección única; teclado; reduced motion; comparación visual vs prototipo Barber.

---

## CES-SUR-BARBER-SHEET-MATERIALS — Barber · Sheet Materiales (materials)

Surface ID: CES-BARBER-SHEET-MATERIALS
POV: Barber
Capability IDs: inventory.read, inventory.consume
Activity IDs: seleccionar-material, ver-existencia
Source: B src/barber/BarberApp.tsx (Overlays sheet "materials"); apps/web/src/features/inventory/InventoryWorkspace.tsx; .pcs/design/ces-inventory.md §4
Decision IDs: L-15, REJ-06
Classification: ADAPT (selección de insumo/material para consumo)
Entry conditions: desde atención "Insumos utilizados"; rol BARBER.
Composition:
  1. Sheet: "Insumos utilizados", cierre.
  2. Lista de insumos con existencia y cantidad actual.
  3. QuantityStepper por insumo.
  4. Advertencia si cantidad > disponible.
Component IDs: QuantityStepper (F03), EntityRow (F06), StatusIndicator (F07), Amount (F07), Sheet/Dialog (F08).
Content rules: insumo, existencia, unidad, cantidad; no inferir consumos (H04).
Geometry: móvil 390px sheet desde abajo; desktop 1280px/1440px panel lateral estrecho; fila mínima 44–48px.
Data contract: insumos desde /v1/inventory/*; lectura real.
Actions: ajustar cantidad por insumo; cerrar.
Authorization: inventory.read para consulta; inventory.consume para consumo; server-side (H04).
State model: loading, normal, error, disabled (stock insuficiente).
Navigation: cerrar con cantidades aplicadas; volver a atención.
Interaction: QuantityStepper con límites; advertencia si insuficiente.
Motion: apertura/cierre de sheet; feedback inmediato; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: cantidades conservadas al cerrar si dirty; error de carga con reintentar.
Implementation mapping: apps/web/src/features/inventory/InventoryWorkspace.tsx (InventoryDialog); B BarberApp Overlays sheet materials.
Acceptance: lista de insumos; cantidad con límites; advertencia stock; teclado; reduced motion; comparación visual vs prototipo Barber.

---

## CES-SUR-BARBER-SHEET-CALENDAR — Barber · Sheet Calendario (calendar)

Surface ID: CES-BARBER-SHEET-CALENDAR
POV: Barber
Capability IDs: bookings.read, schedules.self.read
Activity IDs: seleccionar-fecha
Source: B src/barber/BarberApp.tsx (Overlays sheet "calendar"); apps/web/src/features/booking/BookingControls.tsx (BookingCalendar/DatePicker); .pcs/design/ces-inventory.md §4
Decision IDs: L-08, REJ-04
Classification: ADAPT (selección de fecha en calendario)
Entry conditions: desde agenda "Abrir calendario"; rol BARBER.
Composition:
  1. Sheet: "Calendario", subtítulo "Elegí una fecha de la jornada demo."
  2. Grid de fechas (offsets -1, 0, 1, 2, 3, 4 días).
  3. Fecha seleccionada con aria-pressed.
  4. Selección cierra el sheet.
Component IDs: DatePicker (F09), Button (F02), Sheet/Dialog (F08).
Content rules: fecha, estado seleccionada; jornada del profesional.
Geometry: móvil 390px sheet desde abajo; desktop 1280px/1440px panel lateral estrecho; fila mínima 44–48px.
Data contract: fechas desde contexto de agenda; lectura real.
Actions: elegir fecha; cerrar.
Authorization: bookings.read/schedules.self.read; server-side (H01/H03).
State model: normal, error.
Navigation: seleccionar → volver a agenda con fecha; cerrar sin cambio.
Interaction: botón de fecha táctil; selección única; cierre al seleccionar.
Motion: apertura/cierre de sheet; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: fecha seleccionada conservada al regresar.
Implementation mapping: apps/web/src/features/booking/BookingControls.tsx (BookingCalendar/DatePicker); B BarberApp Overlays sheet calendar.
Acceptance: fechas disponibles; selección única; cierre al seleccionar; teclado; reduced motion; comparación visual vs prototipo Barber.
