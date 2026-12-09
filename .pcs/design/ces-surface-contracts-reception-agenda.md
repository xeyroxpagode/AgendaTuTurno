# CES — Contratos Reception Agenda (T01.08 · CES-D11 complementario)

Fecha: 2026-12-08. Formato igual a ces-surface-contracts.md.

---

## CES-SUR-RECEPTION-AGENDA — Reception · Agenda (jornada operativa)

Surface ID: CES-SUR-RECEPTION-AGENDA
POV: Reception
Capability IDs: bookings.read, bookings.create, attendance.read, clients.read
Activity IDs: nuevo-turno, llegar-cliente, atender, reprogramar, cancelar, ausente
Source: R src/reception/surfaces/AgendaSurface.tsx; apps/web/src/features/agenda/AgendaWorkspace.tsx y ReceptionAgenda.tsx; .pcs/design/ces-inventory.md §7
Decision IDs: H3-01, H3-02, H3-04, H3-07, FB-H2-01, FB-H2-02, REJ-05, CON-07
Classification: ADAPT (agenda de recepción con grupos de días, estados Presentes/Próximos/Finalizados)
Entry conditions: raíz Reception → Agenda; rol RECEPCIONISTA.
Composition:
  1. Header: "Hoy" + fecha; acción "Nuevo turno".
  2. Grupo de días de la jornada (lunes–domingo) con estado (Presentes/Próximos/Finalizados).
  3. Listado de turnos: hora, cliente, servicio, profesional, estado, llegado.
  4. Filtros: profesional, estado, búsqueda.
  5. Selector de fecha.
Component IDs: DateStrip/DatePicker (F09), EntityRow/SelectionRow (F06), StatusIndicator (F07), Button (F02), IconButton (F02), SegmentedControl (F04), Dialog (F08).
Content rules: hora, cliente, servicio, profesional, estado, llegó; no datos internos de operación.
Geometry: móvil 390px lista; desktop 1280px/1440px vista semana; fila mínima 44–48px.
Data contract: reservas del día desde API de agenda; lectura real.
Actions: nuevo turno; detalle de turno; marcar llegada; filtrar por profesional/estado; cambiar fecha.
Authorization: bookings.create para nuevo turno; bookings.arrival/bookings.self.arrival para registrar llegada (no attendance.read); bookings.read para consulta; attendance.register para registrar atención; server-side (H01/H03).
State model: loading, empty, normal, dense, error.
Navigation: detalle de turno → TurnoDetalle; nuevo turno → ReservaFlow; retorno a agenda.
Interaction: fila de turno táctil; grupo de días cambia vista; selector de fecha.
Motion: transición de fecha/grupo sincronizada; fila pressed/focus; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: fecha seleccionada conservada; filtro preservado al volver; scroll no se reinicia.
Implementation mapping: apps/web/src/features/agenda/ReceptionAgenda.tsx; R AgendaSurface.
Acceptance: turno llegado/por llegar/finalizado/cancelado; nuevo turno desde cliente existente o nuevo; teclado; reduced motion; comparación visual vs prototipo Reception.

---

## CES-SUR-RECEPTION-TURNO-DETALLE — Reception · Detalle de turno (TurnoDetalle)

Surface ID: CES-SUR-RECEPTION-TURNO-DETALLE
POV: Reception
Capability IDs: bookings.read, bookings.arrival, bookings.self.arrival, attendance.register, bookings.no_show, bookings.self.no_show, bookings.override.reschedule, bookings.override.cancel
Activity IDs: ver-turno, registrar-llegada, registrar-atencion, no-se-presento, reprogramar, cancelar
Source: R src/reception/surfaces/agenda/TurnoDetalle.tsx; apps/web/src/features/agenda/ReceptionReservationDetail.tsx; .pcs/design/ces-inventory.md §7
Decision IDs: H3-04, REJ-06, CON-07
Classification: ADAPT (detalle de turno con tareas: llegada, atención, no-show, reprogramar, cancelar)
Entry conditions: desde agenda Reception tocando un turno; rol RECEPCIONISTA.
Composition:
  1. Header: hora–hora, nombre del cliente, cerrar.
  2. Estado del turno: Confirmado / Presente / Atención registrada / Atención realizada / Cancelado / Ausente.
  3. Resumen: servicios, contacto.
  4. Tareas contextuales: "Registrar llegada" (si no llegó), "Registrar atención realizada" (si llegó), "No se presentó" (no-show).
  5. Revisión de atención: servicios realizados, nota.
  6. Historial del turno (eventos).
  7. Feedback: "Operación registrada." tras llegada/no-show.
Component IDs: Button (F02), StatusIndicator (F07), EntityRow (F06), TextArea (F03), Dialog (F08), ModalSurface (F08).
Content rules: hora, cliente, servicios, contacto, estado, eventos; no exponer IDs internos de operación.
Geometry: móvil 390px dialog vertical; desktop 1280px/1440px panel lateral; acción principal ≥44px.
Data contract: turno desde /v1/bookings/*; atención desde /v1/attendance; mutación con operationId e expectedRevision.
Actions: registrar llegada; registrar atención; no-show; reprogramar; cancelar; cerrar.
Authorization: bookings.arrival/self.arrival para llegada; attendance.register para atención; bookings.no_show/self.no_show para no-show; server-side (H03).
State model: loading, normal, error, pending (operación en curso).
Navigation: llegada → estado Presente; atención → /attendance?atención=; no-show → estado Ausente; cerrar → agenda.
Interaction: botón de tarea táctil; dialog se mantiene abierto tras operación (feedback visible); foco retorna al cerrar.
Motion: feedback inmediato (pressed/loading) sin éxito falso; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: operación incierta permite consultar estado por operationId; no reintentar ciego; borrador de atención conservado si dirty.
Implementation mapping: apps/web/src/features/agenda/ReceptionReservationDetail.tsx; R TurnoDetalle.
Acceptance: llegada/no-show con feedback y DB; estados Confirmado/Presente/Ausente; teclado; reduced motion; comparación visual vs prototipo Reception.

---

## CES-SUR-RECEPTION-RESERVA-FLOW — Reception · Reserva guiada (ReservaFlow)

Surface ID: CES-SUR-RECEPTION-RESERVA-FLOW
POV: Reception
Capability IDs: bookings.create, clients.read
Activity IDs: crear-reserva, identificar-cliente, seleccionar-servicio, seleccionar-profesional, seleccionar-horario, revisar-reserva
Source: R src/reception/surfaces/agenda/ReservaFlow.tsx; BookingDirect (revisión editable compartida); .pcs/design/ces-inventory.md §7; H3-02
Decision IDs: L-08, L-11, H3-02, REJ-03, REJ-06
Classification: ADAPT (reserva guiada por pasos; revisión editable; cliente contextual)
Entry conditions: desde agenda Reception "Nuevo turno" o desde ficha cliente; rol RECEPCIONISTA.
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
Implementation mapping: apps/web/src/features/booking/BookingDirect.tsx; apps/web/src/features/agenda/AgendaWorkspace.tsx (modal de creación); R ReservaFlow/ClientePicker.
Acceptance: servicio/profesional/fecha/hora/cliente; revisión editable; confirmación deshabilitada si incompleto; operación incierta; teclado; reduced motion; comparación visual vs prototipo Reception/Client.
