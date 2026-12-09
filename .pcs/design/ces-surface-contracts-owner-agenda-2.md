# CES — Contratos Owner Agenda Seleccion/Edicion (T01.08 · CES-D11 complementario)

Fecha: 2026-12-08. Formato igual a ces-surface-contracts.md.

---

## CES-SUR-OWNER-AGENDA-SELECT — Owner · Agenda Servicio/Profesional/Disponibilidad/Cliente (servicio/profesional/disponibilidad/cliente)

Surface ID: CES-SUR-OWNER-AGENDA-SELECT
POV: Owner
Capability IDs: bookings.create, clients.read, catalog.read, staff-services.self.read
Activity IDs: seleccionar-servicio, seleccionar-profesional, seleccionar-disponibilidad, identificar-cliente
Source: O src/surfaces/agenda/NuevoTurnoView.tsx (NuevoTurnoView, Availability, ClientPicker, PickerField, SummaryLine); .pcs/design/ces-inventory.md §3.6
Decision IDs: L-08, L-11, REJ-03, REJ-06
Classification: ADAPT (reserva guiada por pasos: servicio → profesional → fecha/hora → cliente → revisión)
Entry conditions: desde agenda "Nuevo turno"; rol OWNER o STAFF con bookings.create.
Composition:
  1. Header: "Nuevo turno", retorno, cerrar.
  2. Paso actual indicado (servicio → profesional → fecha/hora → cliente → revisión).
  3. Selección de servicios (múltiple, BookingChoice).
  4. Selección de profesional (BookingChoice, "Cualquier profesional").
  5. Selector de fecha y horario (DatePicker + slots).
  6. Identificación de cliente (buscar ficha o contacto nuevo).
  7. Revisión previa a confirmar (BookingReviewRow, editar por paso).
  8. Acción de confirmación (primaria, deshabilitada si incompleto).
Component IDs: SegmentedControl (F04, modo pasos), DatePicker (F09), EntitySelector (F04), TextInput/PhoneInput (F03), Button (F02), Dialog (F08).
Content rules: servicio, profesional, fecha, hora, cliente, contacto; no pedir dos veces lo conocido (deep link conserva selección).
Geometry: móvil 390px sheet/página completa; desktop 1280px/1440px panel lateral; paso principal ≥44px.
Data contract: reserva desde /v1/bookings; servicios y profesionales desde catálogo real; cliente desde /v1/clients.
Actions: seleccionar servicio; seleccionar profesional; elegir fecha/hora; identificar cliente; revisar; confirmar; editar paso; cancelar.
Authorization: bookings.create; clients.read; server-side (H01/H03).
State model: draft → review → processing → éxito confirmado / fallo probado / incierto; loading; disabled.
Navigation: paso a paso con URL cuando convenga; retorno a agenda tras confirmar; deep link conserva selección.
Interaction: avance de paso solo con Enter/click explícito (no por focus); revisión editable por paso; confirmación deshabilitada si incompleto.
Motion: transición de paso sincronizada; feedback inmediato; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: borrador en sessionStorage; operación incierta consultada por operationId; no reintentar ciego; cierre de sheet con dirty pregunta descarte.
Implementation mapping: apps/web/src/features/booking/BookingDirect.tsx; apps/web/src/features/agenda/AgendaWorkspace.tsx (modal de creación); O NuevoTurnoView.
Acceptance: servicio/profesional/fecha/hora/cliente; revisión editable; confirmación deshabilitada si incompleto; operación incierta; teclado; reduced motion; comparación visual vs prototipo Owner/Client.

---

## CES-SUR-OWNER-AGENDA-EDIT — Owner · Agenda Editar/Reprogramar/Cancelar/Ausencia (editar/reprogramar/cancelar/ausencia)

Surface ID: CES-SUR-OWNER-AGENDA-EDIT
POV: Owner
Capability IDs: bookings.override.reschedule, bookings.override.cancel, bookings.no_show
Activity IDs: editar-turno, reprogramar-turno, cancelar-turno, ausencia-turno
Source: O src/surfaces/agenda/EditarReprogramarCancelar.tsx (EditarTurnoView/ReprogramarTurnoView/CancelarTurnoView/AusenciaTurnoView); .pcs/design/ces-inventory.md §3.6
Decision IDs: L-11, REJ-06, CON-07
Classification: ADAPT (edición, reprogramación, cancelación, ausencia de turno)
Entry conditions: desde detalle de turno; rol OWNER o STAFF con grants correspondientes.
Composition:
  1. Header: "Editar turno" / "Reprogramar turno" / "Cancelar turno" / "Ausencia", retorno.
  2. Datos actuales del turno: fecha, hora, servicio, profesional.
  3. Reprogramar: nueva fecha y hora (disponibilidad verificada).
  4. Cancelar: motivo obligatorio (mín. 3 caracteres).
  5. Ausencia: motivo opcional, estado terminal.
  6. Acción principal: confirmar (primaria/danger).
  7. Feedback: éxito confirmado / fallo probado / incierto.
Component IDs: DateInput (F03), TimeInput (F03), TextInput/TextArea (F03), Button (F02, primary/danger), Dialog (F08), StatusIndicator (F07).
Content rules: nueva fecha/hora; motivo de cancelación (obligatorio); motivo de ausencia (opcional); no confundir ausencia con cobrado.
Geometry: móvil 390px formulario vertical; desktop 1280px/1440px panel lateral; acción principal ≥44px.
Data contract: turno desde /v1/bookings/*; mutación con operationId e expectedRevision.
Actions: editar; reprogramar; cancelar; ausente; volver a agenda.
Authorization: bookings.override.reschedule/cancel/no_show; server-side (H01/H03).
State model: draft → review → processing → éxito confirmado / fallo probado / incierto; loading; disabled.
Navigation: volver a detalle de turno o agenda tras operación.
Interaction: cambio de fecha/hora con verificación de disponibilidad; confirmación deshabilitada si incompleto.
Motion: feedback inmediato sin éxito falso; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: operación incierta consultada por operationId; no reintentar ciego; borrador conservado si dirty.
Implementation mapping: apps/web/src/features/agenda/AgendaWorkspace.tsx (acciones reprogramar/cancelar/ausente); O EditarReprogramarCancelar.
Acceptance: reprogramar con disponibilidad; cancelar con motivo; ausencia terminal; operación incierta; teclado; reduced motion; comparación visual vs prototipo Owner.
