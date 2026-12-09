# CES — Contratos Owner Equipo/Personal (T01.08 · CES-D11 complementario)

Fecha: 2026-12-08. Formato igual a ces-surface-contracts.md.

---

## CES-SUR-OWNER-PERSONAL-DIRECTORY — Owner · Equipo Directorio (directory)

Surface ID: CES-SUR-OWNER-PERSONAL-DIRECTORY
POV: Owner
Capability IDs: iam.staff.read, iam.staff.list
Activity IDs: consultar-directorio, filtrar-personal, ver-perfil
Source: O src/surfaces/personal/PersonalSurface.tsx (directory); .pcs/design/ces-inventory.md §3.5
Decision IDs: L-05, REJ-01, REJ-02
Classification: ADAPT (directorio de personal con filtros y búsqueda)
Entry conditions: raíz Owner → Equipo; rol OWNER o STAFF con iam.staff.read.
Composition:
  1. Header: "Equipo", retorno, acciones (nuevo miembro).
  2. Filtros: estado (todos/activos/inactivos), rol, orden.
  3. Búsqueda por nombre.
  4. Lista de miembros: avatar inicials, nombre, rol, estado, acciones.
  5. Estado vacío cuando no hay coincidencias.
Component IDs: Button (F02), IconButton (F02), TextInput/SearchInput (F03), FilterControl (F04), EntityRow/SelectionRow (F06), Avatar (F07), StatusIndicator (F07), EmptyList (F06).
Content rules: nombre, rol, estado, contacto contextual; no datos privados innecesarios.
Geometry: móvil 390px lista; desktop 1280px/1440px tabla de dos columnas; fila mínima 44–48px.
Data contract: personal desde /v1/iam/*; lectura real.
Actions: buscar; filtrar; ver perfil (profile); nuevo miembro (new).
Authorization: iam.staff.read; server-side (H01).
State model: loading, empty, normal, dense, error.
Navigation: perfil → Personal profile (profile); nuevo → Personal new.
Interaction: fila táctil; filtro/búsqueda sin recarga.
Motion: transición de filtro; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: filtros conservados al regresar; búsqueda vacía muestra mensaje contextual.
Implementation mapping: apps/web/src/features/team/TeamWorkspace.tsx (CreateMember/MemberDetail/RoleReview); O PersonalSurface directory.
Acceptance: vacío/uno/muchos; filtros; teclado; reduced motion; comparación visual vs prototipo Owner.

---

## CES-SUR-OWNER-PERSONAL-PROFILE — Owner · Equipo Perfil (profile)

Surface ID: CES-SUR-OWNER-PERSONAL-PROFILE
POV: Owner
Capability IDs: iam.staff.read, economy.self.read
Activity IDs: ver-perfil, ver-economia-propia
Source: O src/surfaces/personal/PersonalSurface.tsx (profile, tabs resumen/actividad/economía); .pcs/design/ces-inventory.md §3.5
Decision IDs: L-05, CON-08
Classification: ADAPT (perfil con pestañas Resumen/Actividad/Economía)
Entry conditions: desde directorio tocando un miembro; rol OWNER o STAFF propio.
Composition:
  1. Header: nombre, retorno, editar perfil.
  2. Avatar inicials + nombre + contacto.
  3. Pestañas: Resumen | Actividad | Economía (SegmentedControl).
  4. Resumen: rol, sesión, preferencias.
  5. Actividad: historial de atenciones/movimientos.
  6. Economía: liquidaciones, pagos, alcance propio.
Component IDs: Avatar (F07), SegmentedControl (F04, modo tabs), EntityRow (F06), Amount (F07), StatusIndicator (F07), Button (F02).
Content rules: rol, estado de sesión, liquidaciones propias; no economía global de otros.
Geometry: móvil 390px pestañas apiladas; desktop 1280px/1440px panel lateral con pestañas.
Data contract: perfil desde /v1/iam/*; economía desde /v1/economy/*; lectura real.
Actions: editar perfil (profile-edit); ver actividad; ver economía.
Authorization: iam.staff.read/economy.self.read; server-side (H01/H08).
State model: loading, normal, error.
Navigation: editar → Personal edit; actividad → historial; economía → settlements.
Interaction: cambio de pestaña sincronizado con contenido; reduced motion.
Motion: transición de pestaña (MOT-VIEW-001); reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: pestaña activa conservada al regresar.
Implementation mapping: apps/web/src/features/team/TeamWorkspace.tsx (MemberDetail); O PersonalSurface profile.
Acceptance: pestañas resumen/actividad/economía; economía propia vs global; teclado; reduced motion; comparación visual vs prototipo Owner.

---

## CES-SUR-OWNER-PERSONAL-EDIT — Owner · Equipo Editar perfil (profile-edit)

Surface ID: CES-SUR-OWNER-PERSONAL-EDIT
POV: Owner
Capability IDs: iam.staff.write
Activity IDs: editar-perfil
Source: O src/surfaces/personal/PersonalSurface.tsx (edit); .pcs/design/ces-inventory.md §3.5
Decision IDs: L-05
Classification: ADAPT (edición de identidad y contacto)
Entry conditions: desde perfil "Editar perfil"; rol OWNER o STAFF propio.
Composition:
  1. Header: "Editar perfil", retorno, guardar cambios.
  2. Campos: nombre, contacto, presentación.
  3. Acción principal: guardar cambios (primaria, deshabilitada si sin cambios).
  4. Feedback de operación.
Component IDs: TextInput (F03), TextArea (F03), Button (F02), FormFeedback (F03), Dialog (F08).
Content rules: nombre, contacto, presentación; validación de campos obligatorios.
Geometry: móvil 390px formulario vertical; desktop 1280px/1440px panel lateral; acción principal ≥44px.
Data contract: perfil desde /v1/iam/*; mutación real.
Actions: editar campos; guardar; cancelar.
Authorization: iam.staff.write; server-side (H01).
State model: draft → review → processing → éxito confirmado / fallo probado / incierto; loading; disabled.
Navigation: volver a perfil tras guardar.
Interaction: guardado solo al hacer clic explícito; no por focus.
Motion: feedback inmediato (pressed/loading); reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: operación incierta consultada por operationId; borrador conservado al cerrar si dirty.
Implementation mapping: apps/web/src/features/account/AccountWorkspace.tsx (ProfileSection); O PersonalSurface edit.
Acceptance: campos válidos/inválidos; guardar/cancelar; operación incierta; teclado; reduced motion; comparación visual vs prototipo Owner.
