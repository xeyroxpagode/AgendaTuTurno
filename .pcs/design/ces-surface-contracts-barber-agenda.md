# CES — Contratos Barber Agenda (T01.08 · CES-D11 complementario)

Fecha: 2026-12-08. Formato igual a ces-surface-contracts.md.

---

## CES-SUR-BARBER-AGENDA — Barber · Agenda (jornada)

Surface ID: CES-SUR-BARBER-AGENDA
POV: Barber
Capability IDs: bookings.read, attendance.read, schedules.self.read
Activity IDs: consultar-jornada, ver-turno, proxima-reserva, registrar-atencion-presencial
Source: B src/barber/BarberApp.tsx (View Agenda, ReservationRow); apps/web/src/features/agenda/AgendaWorkspace.tsx; .pcs/design/ces-inventory.md §4
Decision IDs: L-15, L-17, L-19, REJ-07, CON-08
Classification: ADAPT (agenda de Barber simplificada; PRÓXIMA RESERVA; atendidos salen de pendientes)
Entry conditions: raíz Barber tras autenticación Staff; rol BARBER con bookings.read.
Composition:
  1. Header: identidad (avatar inicials + nombre), rol "Barbero", avisos (contador no leídos).
  2. Navegación temporal: día anterior / selector de fecha / día siguiente / hoy.
  3. "PRÓXIMA RESERVA": cliente, servicio, duración, estado.
  4. Listado de turnos del día: hora, cliente, servicio, profesional, estado (Atendida/Confirmada/Cancelada).
  5. Turnos restantes (excluye la próxima).
  6. Acción "Registrar atención presencial" (walk-in).
  7. Bottom navigation raíz: Agenda, Insumos, Más.
Component IDs: DateStrip/DatePicker (F09), EntityRow/SelectionRow (F06), StatusIndicator (F07), Button (F02), IconButton (F02), BottomNavigation (F05).
Content rules: hora, cliente, servicio, profesional, duración, estado; reservas restantes; no datos internos de operación.
Geometry: móvil 390px lista de turnos; desktop 1280px/1440px vista semana/grilla opcional; fila mínima 44–48px.
Data contract: lista de reservas del día desde API de agenda; lectura real.
Actions: tocar turno → detalle; registrar atención presencial; cambiar fecha; filtrar por profesional/estado.
Authorization: bookings.read para consulta; attendance.read para asistencia; server-side (H01/H03).
State model: loading, empty, normal, dense, error.
Navigation: detalle de turno → ReservationDetail; registro atención → AttendanceForm; retorno a agenda.
Interaction: fila de turno táctil; navegación temporal con flechas; selector de fecha.
Motion: transición de fecha sincronizada; fila pressed/focus; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: fecha seleccionada conservada al regresar (T01.07 continuidad); scroll preservado.
Implementation mapping: apps/web/src/features/agenda/AgendaWorkspace.tsx; B BarberApp Agenda view.
Acceptance: turno atendido sale de pendientes (L-17); estados Confirmada/Atendida/Cancelada; teclado; reduced motion; comparación visual vs prototipo Barber.

---

## CES-SUR-BARBER-BOOKING — Barber · Nuevo turno / Reprogramar (booking)

Surface ID: CES-SUR-BARBER-BOOKING
POV: Barber
Capability IDs: bookings.create, bookings.override.reschedule, clients.read, catalog.read
Activity IDs: crear-reserva, seleccionar-cliente, seleccionar-servicio, seleccionar-horario, reprogramar-turno
Source: B src/barber/BarberApp.tsx (Booking, Picker); apps/web/src/features/booking/BookingDirect.tsx; .pcs/design/ces-inventory.md §4
Decision IDs: L-08, L-11, H3-02, REJ-03
Classification: ADAPT (creación/reprogramación de turno con picker cliente/servicio/hora)
Entry conditions: desde agenda "Nuevo turno" o desde detalle "Reprogramar"; rol BARBER.
Composition:
  1. Header: "Nuevo turno" / "Reprogramar turno", retorno.
  2. Selección de cliente (buscar o alta breve contextual).
  3. Selección de servicio (servicios autorizados).
  4. Selector de hora disponible (grid de horarios, ocupados deshabilitados).
  5. Nota opcional.
  6. Acción principal: crear / reprogramar (primaria, deshabilitada si incompleto).
  7. Feedback: conflicto de disponibilidad o operación incierta sin duplicar.
Component IDs: EntitySelector (F04), DateInput (F03), TimeInput (F03), TextArea (F03), Button (F02), Dialog/Sheet (F08), StatusIndicator (F07).
Content rules: cliente, servicio, fecha, hora, nota; disponibilidad verificada; no crear si conflicto.
Geometry: móvil 390px formulario vertical; desktop 1280px/1440px panel lateral; acción principal ≥44px.
Data contract: reserva desde /v1/bookings; disponibilidad desde /v1/staff/availability/*; cliente desde /v1/clients.
Actions: seleccionar cliente; seleccionar servicio; elegir fecha/hora; nota; crear/reprogramar; cancelar.
Authorization: bookings.create/bookings.override.reschedule; clients.read; server-side (H01/H03).
State model: draft → review → processing → éxito confirmado / fallo probado / incierto; loading; disabled.
Navigation: volver a agenda tras crear/reprogramar; picker cliente/servicio/hora como sheets.
Interaction: avance explícito; hora ocupada deshabilitada; conflicto muestra mensaje sin perder datos.
Motion: transición de paso; feedback inmediato; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: borrador conservado al cerrar si dirty; operación incierta consultada por operationId; no reintentar ciego.
Implementation mapping: apps/web/src/features/booking/BookingDirect.tsx; B BarberApp Booking/Picker.
Acceptance: cliente/servicio/fecha/hora; disponibilidad; conflicto; operación incierta; teclado; reduced motion; comparación visual vs prototipo Barber.
