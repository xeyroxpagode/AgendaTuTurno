# CES — Contratos Barber Reserva/Atencion (T01.08 · CES-D11 complementario)

Fecha: 2026-12-08. Formato igual a ces-surface-contracts.md.

---

## CES-SUR-BARBER-RESERVATION-DETAIL — Barber · Detalle de turno (reservation)

Surface ID: CES-SUR-BARBER-RESERVATION-DETAIL
POV: Barber
Capability IDs: attendance.read, attendance.register
Activity IDs: ver-turno, finalizar-atencion, ver-atencion-vinculada
Source: B src/barber/BarberApp.tsx (ReservationDetail); apps/web/src/features/agenda/ReceptionReservationDetail.tsx; .pcs/design/ces-inventory.md §4
Decision IDs: L-15, L-16, L-17, L-18, REJ-06, REJ-08, CON-07
Classification: ADAPT (detalle de turno con atención vinculada; feedback de finalización)
Entry conditions: desde agenda Barber tocando un turno; rol BARBER.
Composition:
  1. Header: "Turno", retorno, contexto (cliente, servicio, profesional).
  2. Fecha y hora, duración.
  3. Identidad del cliente (inicials, nombre, teléfono).
  4. Servicio reservado, profesional, estado.
  5. Observaciones si las hay.
  6. Atención vinculada (si existe) → ver atención.
  7. Historial de la reserva (eventos: confirmada, llegada, cancelada, etc.).
  8. Acciones: "Finalizar atención" (si confirmada y sin atención), "Reprogramar", "Volver a Agenda".
Component IDs: EntityRow (F06), StatusIndicator (F07), Button (F02), IconButton (F02), Dialog (F08).
Content rules: cliente, servicio, profesional, hora, estado, historial; no datos internos de operación.
Geometry: móvil 390px detalle vertical; desktop 1280px/1440px panel lateral; acción principal ≥44px.
Data contract: turno desde /v1/bookings/*; atención desde /v1/attendance/*; lectura real.
Actions: ver detalle; finalizar atención; reprogramar; volver a agenda.
Authorization: attendance.read para consulta; attendance.register para finalizar; server-side (H03).
State model: loading, normal, error.
Navigation: finalizar atención → AttendanceForm; detalle atención → AttendanceDetail; volver a agenda.
Interaction: fila de acción táctil; estado con StatusIndicator.
Motion: transición de detalle; feedback inmediato; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: error de carga con reintentar.
Implementation mapping: apps/web/src/features/agenda/ReceptionReservationDetail.tsx; B BarberApp ReservationDetail.
Acceptance: detalle completo; atención vinculada; historial; teclado; reduced motion; comparación visual vs prototipo Barber.

---

## CES-SUR-BARBER-ATTENDANCE — Barber · Finalizar atención / consumos (attendance/walkin)

Surface ID: CES-SUR-BARBER-ATTENDANCE
POV: Barber
Capability IDs: attendance.register, inventory.consume
Activity IDs: registrar-atencion, registrar-consumo
Source: B src/barber/BarberApp.tsx (AttendanceForm, AttendanceDetail); apps/web/src/features/attendance/AttendanceWorkspace.tsx; .pcs/design/ces-inventory.md §4
Decision IDs: L-15, L-16, L-17, L-18, REJ-06, REJ-08, CON-07
Classification: ADAPT (finalización de atención con consumos contextuales; feedback de finalización)
Entry conditions: desde detalle de turno "Finalizar atención" o walk-in; rol BARBER.
Composition:
  1. Header: "Finalizar atención" / "Atención presencial", retorno, contexto (cliente, reserva).
  2. Servicios realizados: selección múltiple con checkbox.
  3. Insumos utilizados: lista con QuantityStepper (cantidad, unidad).
  4. Advertencia si cantidad > existencia disponible.
  5. Atención parcial o interrumpida (checkbox).
  6. Observaciones (opcional).
  7. Acción principal: "Confirmar finalización" (primaria, deshabilitada si sin servicios o stock insuficiente).
  8. Feedback: "Atención finalizada" / "Atención interrumpida registrada"; no éxito optimista.
Component IDs: QuantityStepper (F03), EntitySelector (F04), Button (F02), StatusIndicator (F07), TextArea (F03), Dialog (F08).
Content rules: insumo, cantidad, unidad, existencia disponible; servicios realizados; no inferir consumos del turno (H04).
Geometry: móvil 390px formulario vertical; desktop 1280px/1440px panel lateral; acción principal ≥44px.
Data contract: atención desde /v1/attendance; insumos desde /v1/inventory; mutación de consumo con operationId.
Actions: seleccionar servicios; ajustar cantidades de insumos; parcial/interrumpida; observar; finalizar; cancelar.
Authorization: attendance.register para registrar; inventory.consume para consumos; server-side (H03/H04).
State model: draft → review → processing → éxito confirmado / fallo probado / incierto; loading; disabled (sin insumos).
Navigation: retorno a agenda tras éxito; detalle de insumo; más opciones.
Interaction: QuantityStepper incrementa/reduce; selección de insumo; botón principal deshabilitado durante busy.
Motion: feedback inmediato (pressed/loading) sin éxito falso; animación de confirmación solo tras resultado verificado (L-16); reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: operación incierta permite consultar estado por operationId (no reintentar ciego); borrador conservado al cerrar sheet si dirty.
Implementation mapping: apps/web/src/features/attendance/AttendanceWorkspace.tsx; B BarberApp AttendanceForm/AttendanceDetail.
Acceptance: consumo editable; cantidades límite; feedback pending/éxito/error/incierto; teclado; reduced motion; no éxito optimista; comparación visual vs prototipo Barber.
