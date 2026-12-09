# CES — Contratos Owner Agenda (T01.08 · CES-D11 complementario)

Fecha: 2026-12-08. Formato igual a ces-surface-contracts.md.

---

## CES-SUR-OWNER-AGENDA-LIST — Owner · Agenda Lista (lista/detalle/nuevo)

Surface ID: CES-SUR-OWNER-AGENDA-LIST
POV: Owner
Capability IDs: bookings.read, bookings.create, attendance.read, clients.read
Activity IDs: consultar-jornada, ver-turno, nuevo-turno
Source: O src/surfaces/agenda/AgendaSurface.tsx (AgendaSurface, lista/detalle/nuevo); .pcs/design/ces-inventory.md §3.6
Decision IDs: L-15, L-17, L-19, REJ-05, CON-07
Classification: ADAPT (agenda de Owner compartida con filtros por profesional)
Entry conditions: raíz Owner → Agenda; rol OWNER o STAFF con bookings.read.
Composition:
  1. Header: "Agenda", retorno, filtro de agenda, nuevo turno.
  2. Navegación temporal: día anterior / selector de fecha / día siguiente / hoy.
  3. Filtros: profesional, estado, búsqueda.
  4. Listado de turnos: hora, cliente, servicio, profesional, estado, llegado.
  5. Detalle de turno al tocar una fila.
  6. Nuevo turno (reserva guiada).
Component IDs: DateStrip/DatePicker (F09), EntityRow/SelectionRow (F06), StatusIndicator (F07), Button (F02), IconButton (F02), SegmentedControl (F04), Dialog (F08), TextInput/SearchInput (F03).
Content rules: hora, cliente, servicio, profesional, estado, llegó; no datos internos de operación.
Geometry: móvil 390px lista; desktop 1280px/1440px vista semana; fila mínima 44–48px.
Data contract: reservas del día desde API de agenda; lectura real.
Actions: nuevo turno; detalle de turno; marcar llegada; filtrar por profesional/estado; cambiar fecha.
Authorization: bookings.read para consulta; bookings.create para nuevo turno; bookings.arrival/bookings.self.arrival para registrar llegada (no attendance.read — la llegada es un hecho de reserva, no de atención); server-side (H01/H03).
State model: loading, empty, normal, dense, error.
Navigation: detalle de turno → TurnoDetalle; nuevo turno → ReservaFlow; retorno a agenda.
Interaction: fila de turno táctil; navegación temporal con flechas; selector de fecha.
Motion: transición de fecha sincronizada; fila pressed/focus; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: fecha seleccionada conservada al regresar; filtro preservado al volver; scroll no se reinicia.
Implementation mapping: apps/web/src/features/agenda/AgendaWorkspace.tsx; O AgendaSurface (lista/detalle/nuevo).
Acceptance: turno llegado/por llegar/finalizado/cancelado; filtro profesional; teclado; reduced motion; comparación visual vs prototipo Owner.
