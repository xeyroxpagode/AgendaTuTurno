# CES — Contratos Owner Más Presencia/Horarios (T01.08 · CES-D11 complementario)

Fecha: 2026-12-08. Formato igual a ces-surface-contracts.md.

---

## CES-SUR-OWNER-MORE-PRESENCE — Owner · Más Presencia y Promociones (M43–M54)

Surface ID: CES-SUR-OWNER-MORE-PRESENCE
POV: Owner
Capability IDs: catalog.read, catalog.manage
Activity IDs: perfil-publico, galeria-publica, preview-revision-publicacion, promociones, objetivos-promocion, condiciones-promocion, pausa-promocion, historia-promocion
Source: O src/surfaces/MoreSurface.tsx (PresenceSurface, M43–M54); .pcs/design/ces-inventory.md §3.4
Decision IDs: L-06, L-19
Classification: ADAPT (perfil público, galería, promociones)
Entry conditions: raíz Owner → Más → Presencia y promociones; rol OWNER o STAFF.
Composition:
  1. Header: "Presencia y promociones", retorno.
  2. Perfil público: información visible al cliente.
  3. Galería pública: imágenes con fallback.
  4. Vista previa Cliente: cómo se ve el negocio en Client.
  5. Revisar y publicar: cambios antes de publicar.
  6. Promociones: lista, crear promoción.
  7. Objetivos y condiciones de la promoción.
  8. Vigencia y condiciones.
  9. Pausar o finalizar promoción.
  10. Historial de promoción.
Component IDs: EntityRow (F06), ImageUpload (F07), StatusIndicator (F07), Toggle (F04), TextInput (F03), TextArea (F03), DateInput (F03), Button (F02), IconButton (F02), Dialog (F08).
Content rules: perfil público, galería, promoción (objetivo, condiciones, vigencia); no inventar datos comerciales reales.
Geometry: móvil 390px lista/formulario; desktop 1280px/1440px dos columnas (lista + detalle); fila mínima 44–48px.
Data contract: perfil/promociones desde /v1/catalog/* o /v1/business/*; lectura/mutación real.
Actions: ver perfil; ver galería; vista previa cliente; revisar/publicar; crear/editar promoción; pausar/finalizar; volver a Más.
Authorization: catalog.read para consulta; catalog.manage para publicar/promociones; server-side (H01/H02).
State model: loading, empty, normal, dense, error, pending (publicación en curso).
Navigation: promoción → detalle/edición; volver a Más.
Interaction: fila de promoción táctil; publicar con confirmación; toggle de pausa.
Motion: transición de lista/detalle; feedback inmediato; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: borrador de promoción conservado al cerrar si dirty; operación incierta consultada por operationId.
Implementation mapping: apps/web/src/features/catalog/* y features/business/*; O PresenceSurface (PublicProfileEditor/MediaGallery/PublicPreview/PromotionEditor/PromotionTargets/PromotionConditions).
Acceptance: lista vacía/uno/muchos; publicación; pausa/finalizar; operación incierta; teclado; reduced motion; comparación visual vs prototipo Owner.

---

## CES-SUR-OWNER-MORE-SCHEDULE — Owner · Más Horarios y Reservas (M55–M65)

Surface ID: CES-SUR-OWNER-MORE-SCHEDULE
POV: Owner
Capability IDs: schedules.read, schedules.manage
Activity IDs: semana, excepciones, reglas-reserva-cancelacion, anticipacion, preview-disponibilidad, conflictos, impactos, recordatorios, historia-disponibilidad
Source: O src/surfaces/MoreSurface.tsx (ScheduleSurface, M55–M65); .pcs/design/ces-inventory.md §3.4
Decision IDs: L-05, CON-08
Classification: ADAPT (horario semanal, excepciones, reglas de reserva)
Entry conditions: raíz Owner → Más → Horarios y reservas; rol OWNER o STAFF con schedules.read/manage.
Composition:
  1. Header: "Horarios y reservas", retorno.
  2. Semana: días con bloques de horario.
  3. Feriados y excepciones: editor de excepciones.
  4. Reglas generales: reserva/cancelación, anticipación.
  5. Ventana de anticipación: cuánto antes se puede reservar.
  6. Vista previa de disponibilidad: cómo se ve al cliente.
  7. Conflictos de recursos: solapamientos.
  8. Impacto en reservas: cómo afectan los cambios.
  9. Recordatorios y confirmaciones.
  10. Historial de disponibilidad.
Component IDs: DateStrip (F09), EntityRow (F06), StatusIndicator (F07), Toggle (F04), TextInput (F03), TimeInput (F03), DateInput (F03), Button (F02), IconButton (F02), Dialog (F08).
Content rules: día, horario, excepción, regla de reserva, anticipación, conflicto, impacto; sin disponibilidad ficticia.
Geometry: móvil 390px lista/formulario; desktop 1280px/1440px vista semana grilla; fila mínima 44–48px.
Data contract: horario desde /v1/schedules/*; lectura/mutación real.
Actions: ver semana; editar excepciones; reglas de reserva; anticipación; vista previa; conflictos; recordatorios; volver a Más.
Authorization: schedules.read para consulta; schedules.manage para editar reglas; server-side (H02/H03).
State model: loading, empty, normal, dense, error, pending (cambio de regla en curso).
Navigation: excepción → editor; regla → formulario; volver a Más.
Interaction: fila de día táctil; cambio de regla con confirmación; edición contextual.
Motion: transición de semana; feedback inmediato; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: borrador de regla conservado al cerrar si dirty; operación incierta consultada por operationId.
Implementation mapping: apps/web/src/features/schedules/WeeklyScheduleEditor.tsx; O ScheduleSurface (WeekSchedule/ExceptionEditor/BookingRulesEditor/AdvanceWindow/AvailabilityPreview/ReminderEditor).
Acceptance: semana completa; excepciones; reglas de reserva; anticipación; conflictos; teclado; reduced motion; comparación visual vs prototipo Owner.
