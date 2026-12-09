# CES — Contratos Owner Equipo Horario/Servicios (T01.08 · CES-D11 complementario)

Fecha: 2026-12-08. Formato igual a ces-surface-contracts.md.

---

## CES-SUR-OWNER-PERSONAL-SCHEDULE — Owner · Equipo Horario (schedule)

Surface ID: CES-SUR-OWNER-PERSONAL-SCHEDULE
POV: Owner
Capability IDs: schedules.self.read, schedules.read
Activity IDs: ver-horario, gestionar-excepciones
Source: O src/surfaces/personal/PersonalSurface.tsx (schedule); .pcs/design/ces-inventory.md §3.5
Decision IDs: L-05, CON-08
Classification: ADAPT (horario semanal del profesional)
Entry conditions: desde perfil "Mi horario"; rol OWNER o STAFF propio.
Composition:
  1. Header: "Mi horario", retorno.
  2. Vista semana: días con bloques de horario.
  3. Días libres marcados.
  4. Acción: ver ausencias y cambios.
Component IDs: DateStrip (F09), EntityRow (F06), StatusIndicator (F07), Button (F02), IconButton (F02).
Content rules: día, horario, descanso, estado (trabajo/libre).
Geometry: móvil 390px lista de días; desktop 1280px/1440px vista semana grilla.
Data contract: horario desde /v1/schedules/*; lectura real.
Actions: ver semana; gestionar excepciones (exceptions); volver a perfil.
Authorization: schedules.self.read; server-side (H02/H03).
State model: loading, empty, normal, error.
Navigation: excepciones → Personal exceptions; volver a perfil.
Interaction: fila de día táctil; navegación semana anterior/siguiente.
Motion: transición de semana; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: semana seleccionada conservada al regresar.
Implementation mapping: apps/web/src/features/schedules/WeeklyScheduleEditor.tsx; O PersonalSurface schedule.
Acceptance: semana completa; días libres; teclado; reduced motion; comparación visual vs prototipo Owner.

---

## CES-SUR-OWNER-PERSONAL-EXCEPTIONS — Owner · Equipo Ausencias (exceptions/absence-form)

Surface ID: CES-SUR-OWNER-PERSONAL-EXCEPTIONS
POV: Owner
Capability IDs: absence.read, absence.manage
Activity IDs: solicitar-ausencia, ver-solicitudes, retirar-solicitud
Source: O src/surfaces/personal/PersonalSurface.tsx (exceptions/absence-form); .pcs/design/ces-inventory.md §3.5
Decision IDs: L-05
Classification: ADAPT (solicitudes de ausencia y cambios de horario)
Entry conditions: desde horario "Ver ausencias y cambios"; rol OWNER o STAFF propio.
Composition:
  1. Header: "Ausencias y cambios", retorno, nueva solicitud.
  2. Lista de solicitudes: tipo, fechas, motivo, estado.
  3. Nueva solicitud: tipo, fechas, motivo requerido.
  4. Acción: enviar solicitud / retirar.
Component IDs: DateInput (F03), TextInput/TextArea (F03), SelectField (F03), Button (F02), StatusIndicator (F07), Dialog (F08).
Content rules: tipo, fechas, motivo, estado; impacto no altera disponibilidad hasta revisar.
Geometry: móvil 390px lista/formulario; desktop 1280px/1440px panel lateral.
Data contract: ausencias desde /v1/absence/*; lectura/mutación real.
Actions: ver lista; nueva solicitud; retirar solicitud; cancelar.
Authorization: absence.read/absence.manage; server-side (H03).
State model: loading, empty, normal, pending, error.
Navigation: nueva solicitud → formulario; volver a horario.
Interaction: formulario estándar; validación motivo antes de enviar.
Motion: feedback inmediato; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: borrador de solicitud conservado al cerrar si dirty.
Implementation mapping: apps/web/src/features/absence/AbsenceWorkspace.tsx; O PersonalSurface exceptions.
Acceptance: lista vacía/uno/muchos; nueva solicitud; estado pendiente; teclado; reduced motion; comparación visual vs prototipo Owner.

---

## CES-SUR-OWNER-PERSONAL-SERVICES — Owner · Equipo Servicios (services/services-editor)

Surface ID: CES-SUR-OWNER-PERSONAL-SERVICES
POV: Owner
Capability IDs: catalog.read, staff-services.self.read
Activity IDs: ver-servicios, editar-servicios-propio
Source: O src/surfaces/personal/PersonalSurface.tsx (services); .pcs/design/ces-inventory.md §3.5
Decision IDs: L-05, CON-08
Classification: ADAPT (servicios del profesional y elegibilidad)
Entry conditions: desde perfil "Servicios"; rol OWNER o STAFF propio.
Composition:
  1. Header: "Mis servicios", retorno.
  2. Lista de servicios ofrecidos con precio y duración.
  3. Elegibilidad por profesional.
  4. Acción: editar servicio.
Component IDs: EntityRow (F06), Amount (F07), StatusIndicator (F07), Button (F02), IconButton (F02).
Content rules: servicio, precio, duración, elegibilidad.
Geometry: móvil 390px lista; desktop 1280px/1440px tabla.
Data contract: servicios desde /v1/catalog/* y /v1/staff-services/*; lectura real.
Actions: ver lista; editar servicio (service editor); volver a perfil.
Authorization: catalog.read/staff-services.self.read; server-side (H02).
State model: loading, empty, normal, error.
Navigation: editar → servicio detail; volver a perfil.
Interaction: fila táctil; edición contextual.
Motion: transición de detalle; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: error de carga con reintentar.
Implementation mapping: apps/web/src/features/catalog/* y features/professionals/*; O PersonalSurface services.
Acceptance: lista de servicios; precio/duración; teclado; reduced motion; comparación visual vs prototipo Owner.

---

## CES-SUR-OWNER-PERSONAL-ACTIVITY — Owner · Equipo Actividad (activity-detail)

Surface ID: CES-SUR-OWNER-PERSONAL-ACTIVITY
POV: Owner
Capability IDs: attendance.read, economy.self.read
Activity IDs: ver-actividad, ver-historial-atenciones
Source: O src/surfaces/personal/PersonalSurface.tsx (activity-detail); .pcs/design/ces-inventory.md §3.5
Decision IDs: L-05, CON-08
Classification: ADAPT (historial de atenciones y movimientos)
Entry conditions: desde perfil "Mi historial"; rol OWNER o STAFF propio.
Composition:
  1. Header: "Mi actividad", retorno.
  2. Pestañas: Atenciones | Movimientos.
  3. Lista de atenciones: cliente, servicios, fecha, estado.
  4. Lista de movimientos: tipo, importe, fecha, actor.
  5. Detalle de atención/movimiento.
Component IDs: SegmentedControl (F04, modo tabs), EntityRow (F06), Amount (F07), StatusIndicator (F07), Button (F02).
Content rules: atención vs movimiento; no mezclar semánticas distintas.
Geometry: móvil 390px lista con pestañas; desktop 1280px/1440px dos columnas.
Data contract: atenciones desde /v1/attendance/*; movimientos desde /v1/cash/*; lectura real.
Actions: ver lista; ver detalle (attendance/movement); volver a perfil.
Authorization: attendance.read/economy.self.read; server-side (H03/H05).
State model: loading, empty, normal, error.
Navigation: detalle atención → attendance detail; detalle movimiento → movement detail.
Interaction: cambio de pestaña sincronizado; fila táctil.
Motion: transición de pestaña; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: pestaña activa conservada al regresar.
Implementation mapping: apps/web/src/features/attendance/AttendanceWorkspace.tsx y features/finance/*; O PersonalSurface activity-detail.
Acceptance: pestañas atenciones/movimientos; detalle; teclado; reduced motion; comparación visual vs prototipo Owner.
