# CES — Contratos Owner Más Configuración/Actividad (T01.08 · CES-D11 complementario)

Fecha: 2026-12-08. Formato igual a ces-surface-contracts.md.

---

## CES-SUR-OWNER-MORE-SETTINGS — Owner · Más Configuración y Acceso (M66–M75)

Surface ID: CES-SUR-OWNER-MORE-SETTINGS
POV: Owner
Capability IDs: iam.manage, obligations.read
Activity IDs: negocio-interno, cuentas, detalle-cuenta, vincular-cuenta, capacidades, revisar-permisos, suspender-reactivar, preferencias-operativas, seguridad-limites-demo
Source: O src/surfaces/MoreSurface.tsx (SettingsSurface, M66–M75); .pcs/design/ces-inventory.md §3.4
Decision IDs: L-05, REJ-02
Classification: ADAPT (configuración de negocio, cuentas, capacidades, permisos)
Entry conditions: raíz Owner → Más → Configuración y acceso; rol OWNER.
Composition:
  1. Header: "Configuración y acceso", retorno.
  2. Datos internos del negocio: nombre, contacto, ubicación.
  3. Cuentas: detalle de cuenta, vincular cuenta.
  4. Capacidades: lista de capacidades del negocio.
  5. Revisar permisos: grants por rol.
  6. Suspender o reactivar: negocio o cuenta.
  7. Preferencias operativas.
  8. Seguridad y límites demo.
Component IDs: EntityRow (F06), StatusIndicator (F07), Toggle (F04), TextInput (F03), Button (F02), IconButton (F02), SelectField (F03), Dialog (F08).
Content rules: negocio, cuenta, capacidades, permisos, preferencias; cambios de permisos con server-side enforcement.
Geometry: móvil 390px lista/formulario; desktop 1280px/1440px dos columnas (lista + detalle); fila mínima 44–48px.
Data contract: negocio/cuenta/capacidades desde /v1/iam/* y /v1/business/*; lectura/mutación real.
Actions: editar negocio; vincular cuenta; revisar permisos; suspender/reactivar; preferencias; volver a Más.
Authorization: iam.manage; server-side (H01).
State model: loading, normal, dense, error, pending (operación en curso).
Navigation: detalle cuenta → formulario; permisos → revisión; suspender → confirmación; volver a Más.
Interaction: fila táctil; cambio de permiso con confirmación; acción de riesgo con confirmación doble.
Motion: feedback inmediato; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: cambios sin guardar protegidos al cerrar (dirty); operación incierta consultada por operationId.
Implementation mapping: apps/web/src/features/account/AccountWorkspace.tsx y features/team/TeamWorkspace.tsx; O SettingsSurface (BusinessEditor/AccountLinker/CapabilitiesEditor/PermissionReview/OperationalPreferences).
Acceptance: datos negocio; cuentas; capacidades; permisos; suspender/reactivar; teclado; reduced motion; comparación visual vs prototipo Owner.

---

## CES-SUR-OWNER-MORE-ACTIVITY — Owner · Más Actividad (M76–M83)

Surface ID: CES-SUR-OWNER-MORE-ACTIVITY
POV: Owner
Capability IDs: obligations.read, cash.read
Activity IDs: eventos, buscar-filtrar-actividad, avisos, detalle-aviso, preferencias-avisos, recuperacion-correccion, incidencias-cruzadas
Source: O src/surfaces/MoreSurface.tsx (ActivitySurface, M76–M83); .pcs/design/ces-inventory.md §3.4
Decision IDs: L-05, L-14, FB-H2-09
Classification: ADAPT (actividad, avisos, notificaciones)
Entry conditions: raíz Owner → Más → Actividad; rol OWNER o STAFF.
Composition:
  1. Header: "Actividad", retorno.
  2. Eventos: lista de eventos del negocio.
  3. Búsqueda y filtros de actividad.
  4. Avisos: lista de avisos no leídos/leídos.
  5. Detalle de aviso.
  6. Preferencias de avisos.
  7. Recuperación y corrección.
  8. Incidencias cruzadas.
Component IDs: EntityRow (F06), StatusIndicator (F07), TextInput/SearchInput (F03), FilterControl (F04), Button (F02), IconButton (F02), Dialog (F08), EmptyList (F06).
Content rules: evento, aviso, fecha, actor, estado; no inventar alertas.
Geometry: móvil 390px lista; desktop 1280px/1440px tabla; fila mínima 44–48px.
Data contract: eventos/avisos desde /v1/activity/* o /v1/notifications/*; lectura real.
Actions: ver eventos; buscar/filtrar; ver aviso; detalle aviso; preferencias; recuperación; volver a Más.
Authorization: obligations.read/cash.read; server-side (H01/H05).
State model: loading, empty, normal, dense, error.
Navigation: detalle aviso → vista de detalle; volver a Más.
Interaction: fila de evento/aviso táctil; búsqueda sin recarga.
Motion: transición de lista; feedback inmediato; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: filtros conservados al regresar; error de carga con reintentar.
Implementation mapping: apps/web/src/features/reporting/HistoryWorkspace.tsx y features/access/ContextWorkspace.tsx; O ActivitySurface (ActivitySearch/NotificationPreferences/openAlertOwner).
Acceptance: lista vacía/uno/muchos; avisos no leídos; detalle; teclado; reduced motion; comparación visual vs prototipo Owner.
