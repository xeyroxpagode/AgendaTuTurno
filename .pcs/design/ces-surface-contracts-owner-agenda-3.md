# CES — Contratos Owner Agenda Atencion/Bloqueos (T01.08 · CES-D11 complementario)

Fecha: 2026-12-08. Formato igual a ces-surface-contracts.md.

---

## CES-SUR-OWNER-AGENDA-ATTEND — Owner · Agenda Atencion/Presencial (atencion/presencial)

Surface ID: CES-SUR-OWNER-AGENDA-ATTEND
POV: Owner
Capability IDs: attendance.register, attendance.read
Activity IDs: registrar-atencion, atencion-presencial
Source: O src/surfaces/agenda/AtencionFlow.tsx (RegistrarAtencionView/AtencionPresencialView); .pcs/design/ces-inventory.md §3.6
Decision IDs: L-10, H3-04, REJ-06
Classification: ADAPT (registro de atención vinculada a reserva o walk-in)
Entry conditions: desde detalle de turno "Registrar atención" o "Atender sin turno"; rol OWNER o STAFF con attendance.register.
Composition:
  1. Header: "Registrar atención" / "Atención presencial", retorno.
  2. Cliente y reserva de origen (si aplica).
  3. Servicios realizados: selección de servicios de la reserva.
  4. Estado: completada / parcial.
  5. Nota de atención (opcional).
  6. Acción principal: confirmar atención (primaria).
  7. Feedback: éxito confirmado / fallo probado / incierto; no cobra ni descuenta insumos implícitamente.
Component IDs: EntitySelector (F04), StatusIndicator (F07), TextArea (F03), Button (F02), Dialog (F08).
Content rules: cliente, servicios realizados, estado, nota; atención ≠ reserva ≠ venta ≠ cobro.
Geometry: móvil 390px formulario vertical; desktop 1280px/1440px panel lateral; acción principal ≥44px.
Data contract: atención desde /v1/attendance; reserva desde /v1/bookings; lectura/mutación real.
Actions: seleccionar servicios; marcar completada/parcial; nota; confirmar; cancelar.
Authorization: attendance.register; server-side (H03).
State model: draft → review → processing → éxito confirmado / fallo probado / incierto; loading; disabled.
Navigation: volver a detalle de turno o agenda tras confirmar.
Interaction: selección de servicios con checkbox; botón principal deshabilitado si sin servicios o durante busy.
Motion: feedback inmediato sin éxito falso; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: borrador de atención conservado al cerrar si dirty; operación incierta consultada por operationId.
Implementation mapping: apps/web/src/features/attendance/AttendanceWorkspace.tsx; O RegistrarAtencionView/AtencionPresencialView.
Acceptance: servicios completada/parcial; nota; operación incierta; atención ≠ cobro; teclado; reduced motion; comparación visual vs prototipo Owner.

---

## CES-SUR-OWNER-AGENDA-BLOCK — Owner · Agenda Bloqueos/Impacto/Resultado (bloqueo/detalle-bloqueo/impacto/resultado)

Surface ID: CES-SUR-OWNER-AGENDA-BLOCK
POV: Owner
Capability IDs: bookings.override.reschedule, schedules.read
Activity IDs: crear-bloqueo, detalle-bloqueo, resolver-impacto
Source: O src/surfaces/agenda/BloqueosFlow.tsx (CrearBloqueoView/DetalleBloqueoView/ResolverImpactoView); .pcs/design/ces-inventory.md §3.6
Decision IDs: L-11, REJ-06
Classification: ADAPT (bloqueos de agenda y resolución de impacto)
Entry conditions: desde agenda "Crear bloqueo" o desde turno con conflicto; rol OWNER o STAFF.
Composition:
  1. Header: "Crear bloqueo" / "Detalle de bloqueo" / "Resolver impacto", retorno.
  2. Fecha y hora del bloqueo.
  3. Motivo del bloqueo.
  4. Impacto en reservas: turnos afectados, alternativas.
  5. Resolver impacto: reprogramar turnos afectados o dejar sin efecto.
  6. Acción principal: confirmar bloqueo / resolver impacto.
Component IDs: DateInput (F03), TimeInput (F03), TextArea (F03), EntityRow (F06), Button (F02), Dialog (F08), StatusIndicator (F07).
Content rules: fecha, hora, motivo, turnos afectados, resolución; disponibilidad real (H03).
Geometry: móvil 390px formulario vertical; desktop 1280px/1440px panel lateral; acción principal ≥44px.
Data contract: bloqueo desde /v1/bookings/* o /v1/schedules/*; mutación con disponibilidad verificada.
Actions: crear bloqueo; ver detalle; resolver impacto; reprogramar afectados; cancelar.
Authorization: bookings.override.reschedule/schedules.read; server-side (H01/H03).
State model: draft → review → processing → éxito confirmado / fallo probado / incierto; loading; disabled.
Navigation: volver a agenda tras crear/resolver.
Interaction: selección de franja horaria; verificación de disponibilidad; confirmación de impacto.
Motion: feedback inmediato sin éxito falso; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: operación incierta consultada por operationId; borrador de bloqueo conservado si dirty.
Implementation mapping: apps/web/src/features/agenda/AgendaWorkspace.tsx (bloqueos); O CrearBloqueoView/DetalleBloqueoView/ResolverImpactoView.
Acceptance: crear bloqueo; impacto en reservas; resolver impacto; operación incierta; teclado; reduced motion; comparación visual vs prototipo Owner.
