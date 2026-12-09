# CES — Contratos Client Mis cosas (T01.08 · CES-D11 complementario)

Fecha: 2026-12-08. Formato igual a ces-surface-contracts.md.

---

## CES-SUR-CLIENT-MIS-RESERVAS — Client · Mis reservas (mis-reservas / detalle / reprogramar / cancelar)

Surface ID: CES-SUR-CLIENT-MIS-RESERVAS
POV: Client
Capability IDs: bookings.read, bookings.override.reschedule, bookings.override.cancel
Activity IDs: ver-mis-reservas, ver-detalle-reserva, reprogramar-reserva, cancelar-reserva
Source: C src/client/screens/reservations.tsx (MyReservationsScreen, ReservationDetailScreen, RescheduleScreen, CancelReservationScreen); apps/web/src/features/client-auth/ClientReservations.tsx; .pcs/design/ces-inventory.md §6
Decision IDs: L-08, REJ-03, REJ-06
Classification: ADAPT (gestión privada de reservas autenticada)
Entry conditions: desde storefront footer o `/mis-reservas`; autenticado (invitado o registrado).
Composition:
  1. Lista de reservas privadas: fecha, servicio, profesional, estado.
  2. Detalle de reserva: cliente, servicio, profesional, hora, contacto, estado.
  3. Reprogramar: nueva fecha y hora (disponibilidad verificada).
  4. Cancelar: motivo obligatorio.
  5. Feedback: éxito confirmado / fallo probado / incierto.
Component IDs: EntityRow (F06), StatusIndicator (F07), DateInput (F03), TimeInput (F03), TextInput/TextArea (F03), Button (F02), Dialog (F08).
Content rules: reserva, servicio, profesional, fecha, hora, estado, motivo; no exponer datos privados innecesarios.
Geometry: móvil 390px lista/detalle/formulario; desktop 1280px/1440px dos columnas; fila mínima 44–48px.
Data contract: reservas desde /v1/bookings/* (scope propio); lectura/mutación real.
Actions: ver lista; ver detalle; reprogramar; cancelar; volver a mis cosas.
Authorization: bookings.read para consulta; bookings.override.reschedule/cancel para modificar; server-side (H01/H03).
State model: loading, empty, normal, error, pending (operación en curso).
Navigation: detalle → reprogramar/cancelar; volver a mis reservas.
Interaction: fila de reserva táctil; reprogramar con disponibilidad verificada; cancelar con motivo obligatorio.
Motion: transición de detalle; feedback inmediato sin éxito falso; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: operación incierta consultada por operationId; borrador de reprogramación/cancelación conservado si dirty.
Implementation mapping: apps/web/src/features/client-auth/ClientReservations.tsx; C MyReservationsScreen/ReservationDetailScreen/RescheduleScreen/CancelReservationScreen.
Acceptance: lista vacía/uno/muchos; detalle; reprogramar/cancelar; operación incierta; teclado; reduced motion; comparación visual vs prototipo Client.

---

## CES-SUR-CLIENT-ACCESO — Client · Acceso y recuperación (acceso / sesion-caducada / ingresar / registro / verificar / recuperar)

Surface ID: CES-SUR-CLIENT-ACCESO
POV: Client
Capability IDs: public.read
Activity IDs: ingresar, registrar, verificar-telefono, recuperar-cuenta, sesion-caducada
Source: C src/client/screens/identity.tsx (LoginScreen, RegisterScreen, VerifyPhoneScreen, RecoverScreen, PrivateAccessScreen, SessionExpiredScreen); apps/web/src/features/client-auth/flows.tsx; .pcs/design/ces-inventory.md §6
Decision IDs: L-06, REJ-02
Classification: ADAPT (acceso, registro, verificación, recuperación; sin desactivar MFA ni sesiones)
Entry conditions: desde storefront footer "/ingresar" o "/registro" o link de acceso; público.
Composition:
  1. Ingresar: correo, contraseña, botón ingresar.
  2. Registro: nombre, correo, teléfono, contraseña.
  3. Verificar teléfono: código OTP.
  4. Recuperar: correo o teléfono para restablecer.
  5. Acceso privado: token de reserva de invitado.
  6. Sesión caducada: mensaje y opción de volver a ingresar.
  7. No desactivar MFA, AAL, token invitado ni controles de identidad para facilitar pruebas.
Component IDs: TextInput (F03), PhoneInput (F03), Button (F02), Link, EmptyState (F06), Dialog (F08).
Content rules: correo, contraseña, teléfono, código OTP, token; no exponer credenciales en evidencia.
Geometry: móvil 390px formulario vertical; desktop 1280px/1440px panel centrado; acción principal ≥44px.
Data contract: autenticación desde API de identidad; lectura/mutación real.
Actions: ingresar; registrar; verificar; recuperar; acceder reserva invitado; volver a inicio.
Authorization: público; server-side (H01).
State model: loading, normal, error.
Navigation: tras ingresar → mis cosas o inicio; registro → verificar; recuperar → restablecer; acceso invitado → reserva.
Interaction: formulario estándar; validación antes de enviar; no éxito falso.
Motion: transición de formulario; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: error de credenciales con mensaje claro; sesión caducada con opción de reingresar.
Implementation mapping: apps/web/src/features/client-auth/flows.tsx (Login/Registration/PhoneVerification/RecoveryCodes); C LoginScreen/RegisterScreen/VerifyPhoneScreen/RecoverScreen/PrivateAccessScreen/SessionExpiredScreen.
Acceptance: ingresar/registrar/verificar/recuperar; acceso invitado; sesión caducada; teclado; reduced motion; comparación visual vs prototipo Client.
