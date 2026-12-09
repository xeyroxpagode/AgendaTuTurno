# CES — Contratos Owner Más Cursos (T01.08 · CES-D11 complementario)

Fecha: 2026-12-08. H07 DISCOVERY_ONLY: no matrícula, ni cobro académico, ni simulaciones como negocio real. Formato igual a ces-surface-contracts.md.

---

## CES-SUR-OWNER-MORE-COURSES — Owner · Más Cursos (M26–M42)

Surface ID: CES-SUR-OWNER-MORE-COURSES
POV: Owner
Capability IDs: courses.read
Activity IDs: detalle-curso, crear-editar-curso, programa-contenidos, sesiones, nueva-sesion, reprogramar-sesion, instructor-recursos, inscripciones, capacidad-espera, asistencia, progreso, cancelar-curso-sesion, situacion-economica, cursos-historicos
Source: O src/surfaces/MoreSurface.tsx (CoursesSurface, M26–M42); .pcs/design/ces-inventory.md §3.4
Decision IDs: L-06, L-19, HIST-03
Classification: ADAPT (presentación comercial de cursos, discovery-only)
Entry conditions: raíz Owner → Más → Cursos; rol OWNER o STAFF con courses.read.
Composition:
  1. Header: "Cursos", retorno.
  2. Lista de cursos: título, programa, sesiones, capacidad.
  3. Detalle de curso: programa y contenidos.
  4. Crear/editar curso: título, descripción, programa.
  5. Sesiones: nueva sesión, reprogramar sesión.
  6. Instructor y recursos.
  7. Capacidad y espera: cupos, lista de espera.
  8. Asistencia y progreso: descubrimiento solo, sin matrícula.
  9. Cancelar curso o sesión.
  10. Situación económica: únicamente lectura de publicados, sin cobro académico.
  11. Cursos históricos.
Component IDs: EntityRow (F06), Amount (F07), StatusIndicator (F07), Button (F02), IconButton (F02), TextInput (F03), TextArea (F03), DateInput (F03), Dialog (F08).
Content rules: título, programa, sesiones, capacidad, instructor; descubrimiento comercial; sin datos de matrícula ni cobro académico como negocio real.
Geometry: móvil 390px lista/detalle; desktop 1280px/1440px dos columnas (lista + detalle); fila mínima 44–48px.
Data contract: cursos desde /v1/courses/*; lectura real; sin escritura de matrícula/pago académico.
Actions: ver lista; ver detalle; crear/editar curso; sesiones; instructor; capacidad; cancelar; cursos históricos.
Authorization: courses.read; server-side (H01/H07).
State model: loading, empty, normal, dense, error.
Navigation: detalle curso → programa/sesiones; volver a Más.
Interaction: fila de curso táctil; cancelación con confirmación; edición contextual.
Motion: transición de lista/detalle; feedback inmediato; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: borrador de curso conservado al cerrar si dirty; error de carga con reintentar.
Implementation mapping: apps/web/src/features/courses/*; O CoursesSurface (CourseEditor/ProgramEditor/CourseSessionEditor/SessionReschedule/EnrollmentEditor/AttendanceEditor).
Acceptance: lista vacía/uno/muchos; descubrimiento-only; sin matrícula/cobro académico; teclado; reduced motion; comparación visual vs prototipo Owner.
