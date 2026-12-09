# CES — Contratos Client Reserva (T01.08 · CES-D11 complementario)

Fecha: 2026-12-08. Formato igual a ces-surface-contracts.md.

---

## CES-SUR-CLIENT-RESERVA-FLOW — Client · Flujo de reserva (reservar)

Surface ID: CES-SUR-CLIENT-RESERVA-FLOW
POV: Client
Capability IDs: public.read, bookings.create
Activity IDs: reservar-turno, revisar-reserva, confirmar-reserva
Source: C src/client/screens/booking-flow.tsx (BookingFlowScreen); apps/web/src/features/public-store/BookingFlow.tsx; .pcs/design/ces-inventory.md §6; L-08
Decision IDs: L-08, REJ-03
Classification: ADAPT (reserva guiada por etapas; continuidad de selección)
Entry conditions: desde storefront (servicio/profesional/fecha) o `/reservar`; público.
Composition:
  1. Encabezado: etapa actual (servicio → profesional → fecha/hora → productos → revisión).
  2. Selección de servicio y profesional (conservar del deep link si viene).
  3. Selector de fecha y horario disponible.
  4. Intención de productos (opcional, no venta ni stock).
  5. Revisión previa a confirmar (edición por etapa).
  6. Confirmación de reserva (resultado, no éxito optimista).
Component IDs: SegmentedControl (F04, modo pasos), DatePicker (F09), TimeSlot (F09), EntitySelector (F04), QuantityStepper (F03, intención productos), Button (F02), Dialog (F08).
Content rules: servicio, profesional, fecha, hora, productos intención, contacto; no pedir dos veces lo conocido.
Geometry: móvil 390px etapas; desktop 1280px/1440px panel lateral; acción principal ≥44px.
Data contract: reserva desde API pública /v1/public/*; quote y confirmGuest; operación con operationId.
Actions: seleccionar servicio; seleccionar profesional; elegir fecha/hora; intención productos; revisar; confirmar; editar etapa.
Authorization: público; bookings.create para invitado/registrado; server-side (H01/H03).
State model: draft → review → processing → éxito confirmado / fallo probado / incierto; loading; disabled.
Navigation: etapa a etapa con URL; confirmación → gestión de reserva; error incierto → consultar estado antes de reenviar.
Interaction: avance explícito; revisión editable; confirmación deshabilitada si incompleto; no reintentar ciego tras respuesta perdida.
Motion: transición de etapa sincronizada; feedback inmediato; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: operación incierta permite consultar estado por operationId (reenviar mismo intento, no segunda identidad); borrador conservado.
Implementation mapping: apps/web/src/features/public-store/BookingFlow.tsx; apps/web/src/features/booking/BookingDirect.tsx; C BookingFlowScreen.
Acceptance: etapas guiadas; continuidad de selección; confirmación con resultado real; operación incierta; teclado; reduced motion; comparación visual vs prototipo Client.

---

## CES-SUR-CLIENT-RESERVA-RESULTADO — Client · Resultado de reserva (reservar/resultado)

Surface ID: CES-SUR-CLIENT-RESERVA-RESULTADO
POV: Client
Capability IDs: public.read, bookings.read
Activity IDs: ver-resultado-reserva, gestionar-reserva
Source: C src/client/screens/booking.tsx (BookingResultView, BookingResultScreen); apps/web/src/features/public-store/BookingFlow.tsx; .pcs/design/ces-inventory.md §6
Decision IDs: L-08, REJ-08
Classification: ADAPT (resultado de reserva: éxito confirmado / fallo probado / incierto)
Entry conditions: tras confirmar reserva; público.
Composition:
  1. Estado: éxito / fallo / incierto.
  2. Datos de la reserva: cliente, servicio, profesional, fecha, hora.
  3. Acción: gestionar reserva / ver mis turnos.
  4. Si incierto: consultar estado antes de reenviar; no éxito optimista.
Component IDs: StatusIndicator (F07), EntityRow (F06), Amount (F07), Button (F02), Dialog (F08).
Content rules: estado de reserva, datos de reserva, acción de gestión; sin éxito falso.
Geometry: móvil 390px columna única; desktop 1280px/1440px panel lateral; acción principal ≥44px.
Data contract: reserva desde /v1/public/*; lectura real.
Actions: ver resultado; gestionar reserva; consultar estado si incierto; volver a inicio.
Authorization: public.read/bookings.read; server-side (H01/H03).
State model: éxito / fallo / incierto.
Navigation: gestionar reserva → mis reservas; volver a inicio.
Interaction: botón de gestión táctil; consulta de estado explícita.
Motion: transición de resultado; feedback inmediato sin éxito falso; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: operación incierta consultada por operationId antes de reenviar.
Implementation mapping: apps/web/src/features/public-store/BookingFlow.tsx; C BookingResultScreen.
Acceptance: éxito/fallo/incierto; datos de reserva; gestionar reserva; teclado; reduced motion; comparación visual vs prototipo Client.
