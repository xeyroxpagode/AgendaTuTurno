# CES — Contratos Barber Inventario/Historial (T01.08 · CES-D11 complementario)

Fecha: 2026-12-08. Formato igual a ces-surface-contracts.md.

---

## CES-SUR-BARBER-INVENTORY-ITEM — Barber · Inventario: detalle de artículo y consumo (inventory-item/movement-form)

Surface ID: CES-SUR-BARBER-INVENTORY-ITEM
POV: Barber
Capability IDs: inventory.read, inventory.consume
Activity IDs: ver-articulo, registrar-consumo, ver-movimientos
Source: B src/barber/BarberApp.tsx (InventoryItemDetail, MovementForm); apps/web/src/features/inventory/InventoryWorkspace.tsx; .pcs/design/ces-inventory.md §4
Decision IDs: L-15, REJ-06
Classification: ADAPT (detalle de insumo, existencia, registrar consumo independiente)
Entry conditions: desde raíz Barber "Insumos" tocando un artículo; rol BARBER.
Composition:
  1. Header: "Artículo", retorno.
  2. Existencia actual con unidad y estado (agotado/bajo/correcto).
  3. Detalle: artículo, categoría, umbral de atención.
  4. Movimientos recientes: tipo, importe, fecha.
  5. Acción: "Registrar consumo" (primaria).
  6. Formulario de consumo: artículo, cantidad, origen (consumo independiente/olvidado/merma), motivo opcional.
  7. Advertencia si cantidad > disponible.
  8. Acción: "Confirmar consumo".
Component IDs: QuantityStepper (F03), StatusIndicator (F07), EntityRow (F06), Button (F02), TextInput/TextArea (F03), Dialog (F08).
Content rules: artículo, existencia, unidad, umbral; cantidad de consumo; origen; motivo; no inferir consumos (H04).
Geometry: móvil 390px detalle/formulario; desktop 1280px/1440px panel lateral; acción principal ≥44px.
Data contract: artículo desde /v1/inventory/*; consumo desde /v1/inventory/*; mutación con operationId.
Actions: ver detalle; registrar consumo; confirmar consumo; volver a insumos.
Authorization: inventory.read para consulta; inventory.consume para consumo; server-side (H04).
State model: loading, normal, error, pending (consumo en curso), disabled (stock insuficiente).
Navigation: registrar consumo → formulario; volver a lista insumos.
Interaction: QuantityStepper con límites; advertencia si insuficiente; botón deshabilitado durante busy.
Motion: feedback inmediato sin éxito falso; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: borrador de consumo conservado al cerrar si dirty; operación incierta consultada por operationId.
Implementation mapping: apps/web/src/features/inventory/InventoryWorkspace.tsx (InventoryDialog/detail); B BarberApp InventoryItemDetail/MovementForm.
Acceptance: existencia; consumo independiente; cantidades límite; advertencia stock insuficiente; teclado; reduced motion; comparación visual vs prototipo Barber.

---

## CES-SUR-BARBER-HISTORY-PROFILE — Barber · Historial, Perfil, Horario, Ausencias (history/profile/profile-edit/schedule/absences/absence-form)

Surface ID: CES-SUR-BARBER-HISTORY-PROFILE
POV: Barber
Capability IDs: attendance.read, economy.self.read, schedules.self.read, absence.read, absence.manage
Activity IDs: ver-historial, ver-perfil, editar-perfil, ver-horario, solicitar-ausencia, ver-solicitudes
Source: B src/barber/BarberApp.tsx (History, Profile, Schedule, Absences); apps/web/src/features/team/TeamWorkspace.tsx y apps/web/src/features/absence/AbsenceWorkspace.tsx; .pcs/design/ces-inventory.md §4
Decision IDs: L-05, CON-08
Classification: ADAPT (historial, perfil, horario, ausencias del barbero)
Entry conditions: desde raíz Barber "Más"; rol BARBER.
Composition:
  1. Más: Mi perfil, Mi horario, Ausencias y cambios, Mi historial.
  2. Perfil: avatar, nombre, contacto, presentación, rol, sesión activa; editar perfil.
  3. Historial: pestañas Atenciones | Movimientos; lista con cliente/servicios/fecha o tipo/importe/fecha.
  4. Horario: días de la semana con horarios y descanso.
  5. Ausencias: lista de solicitudes (tipo, fechas, motivo, estado); nueva solicitud (tipo, fechas, motivo requerido).
  6. Acción: enviar solicitud / editar perfil / ver atención o movimiento.
Component IDs: EntityRow (F06), Amount (F07), StatusIndicator (F07), Button (F02), TextInput/TextArea (F03), DateInput (F03), Dialog (F08).
Content rules: perfil propio; historial de atenciones/movimientos; horario laboral; solicitudes de ausencia; economía propia no global.
Geometry: móvil 390px lista/formulario; desktop 1280px/1440px panel lateral; fila mínima 44–48px.
Data contract: perfil desde /v1/iam/*; historial desde /v1/attendance/* y /v1/cash/*; horario desde /v1/schedules/*; ausencias desde /v1/absence/*; lectura real.
Actions: ver perfil; editar perfil; ver historial; ver horario; nueva solicitud de ausencia; volver a Más.
Authorization: attendance.read/economy.self.read/schedules.self.read/absence.read; server-side (H01/H03/H08).
State model: loading, empty, normal, error, pending (solicitud en curso).
Navigation: editar perfil → formulario; detalle atención/movimiento → detalle; nueva ausencia → formulario; volver a Más.
Interaction: fila táctil; cambio de pestaña sincronizado (historial); formulario estándar para ausencia.
Motion: transición de pestaña/lista; feedback inmediato; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: borrador de ausencia conservado al cerrar si dirty; error de carga con reintentar.
Implementation mapping: apps/web/src/features/team/TeamWorkspace.tsx (MemberDetail/ProfileSection); apps/web/src/features/absence/AbsenceWorkspace.tsx; apps/web/src/features/schedules/WeeklyScheduleEditor.tsx; B BarberApp History/Profile/Schedule/Absences.
Acceptance: perfil propio; historial atenciones/movimientos; horario; solicitud ausencia; teclado; reduced motion; comparación visual vs prototipo Barber.
