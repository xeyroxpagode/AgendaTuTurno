# CES — Contratos Owner Equipo Acceso/Permisos (T01.08 · CES-D11 complementario)

Fecha: 2026-12-08. Formato igual a ces-surface-contracts.md.

---

## CES-SUR-OWNER-PERSONAL-ACCESS — Owner · Equipo Acceso (access)

Surface ID: CES-SUR-OWNER-PERSONAL-ACCESS
POV: Owner
Capability IDs: iam.staff.read, iam.manage
Activity IDs: revisar-acceso, vincular-cuenta
Source: O src/surfaces/personal/PersonalSurface.tsx (access/link-account); .pcs/design/ces-inventory.md §3.5
Decision IDs: L-05, CON-08
Classification: ADAPT (acceso y vinculación de cuenta)
Entry conditions: desde perfil "Acceso"; rol OWNER o STAFF con grants.
Composition:
  1. Header: "Acceso y cuentas", retorno.
  2. Cuentas vinculadas: tipo, estado, última sesión.
  3. Vincular cuenta: selector de cuenta, confirmación.
  4. Desactivar: acción de riesgo con confirmación.
Component IDs: EntityRow (F06), StatusIndicator (F07), Button (F02), IconButton (F02), SelectField (F03), Dialog (F08).
Content rules: cuenta, tipo, estado; desactivar requiere confirmación explícita.
Geometry: móvil 390px lista/formulario; desktop 1280px/1440px panel lateral.
Data contract: acceso desde /v1/iam/*; lectura/mutación real.
Actions: ver cuentas; vincular; desactivar; cancelar.
Authorization: iam.staff.read/iam.manage; server-side (H01).
State model: loading, empty, normal, pending, error.
Navigation: vincular → formulario; desactivar → confirmación; volver a perfil.
Interaction: acción de riesgo con confirmación doble; botón deshabilitado durante busy.
Motion: feedback inmediato; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: autorización server-side; UI refleja resultado real.
Implementation mapping: apps/web/src/features/account/AccountWorkspace.tsx (SessionsSection); O PersonalSurface access/link-account.
Acceptance: cuentas vinculadas; vincular/desactivar; confirmación; teclado; reduced motion; comparación visual vs prototipo Owner.

---

## CES-SUR-OWNER-PERSONAL-PERMISSIONS — Owner · Equipo Permisos (permissions/responsibilities)

Surface ID: CES-SUR-OWNER-PERSONAL-PERMISSIONS
POV: Owner
Capability IDs: iam.manage
Activity IDs: revisar-permisos, ver-responsabilidades
Source: O src/surfaces/personal/PersonalSurface.tsx (permissions/responsibilities); .pcs/design/ces-inventory.md §3.5
Decision IDs: L-05, REJ-02
Classification: ADAPT (revisión de permisos y responsabilidades)
Entry conditions: desde perfil "Permisos"; rol OWNER.
Composition:
  1. Header: "Permisos y responsabilidades", retorno.
  2. Grants por categoría: agenda, inventario, finanzas, caja, clients.
  3. Responsabilidades asociadas al rol.
  4. Acción: editar permisos (solo Owner).
Component IDs: StatusIndicator (F07), EntityRow (F06), Button (F02), IconButton (F02), Dialog (F08).
Content rules: grant, categoría, estado (activo/inactivo), responsabilidad.
Geometry: móvil 390px lista; desktop 1280px/1440px dos columnas.
Data contract: permisos desde /v1/iam/*; lectura real.
Actions: revisar; editar (Owner); volver a perfil.
Authorization: iam.manage; server-side (H01).
State model: loading, normal, error.
Navigation: editar permisos → diálogo; volver a perfil.
Interaction: cambio de permiso con confirmación; server-side enforcement.
Motion: feedback inmediato; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: cambios sin guardar protegidos al cerrar (dirty).
Implementation mapping: apps/web/src/features/team/TeamWorkspace.tsx (RoleReview/AccessSection/Permissions); O PersonalSurface permissions/responsibilities.
Acceptance: grants por categoría; responsabilidades; editar solo Owner; teclado; reduced motion; comparación visual vs prototipo Owner.

---

## CES-SUR-OWNER-PERSONAL-DEACTIVATE — Owner · Equipo Desactivar (deactivate)

Surface ID: CES-SUR-OWNER-PERSONAL-DEACTIVATE
POV: Owner
Capability IDs: iam.manage
Activity IDs: desactivar-cuenta, reactivar-cuenta
Source: O src/surfaces/personal/PersonalSurface.tsx (deactivate); .pcs/design/ces-inventory.md §3.5
Decision IDs: L-05
Classification: ADAPT (desactivar/reactivar cuenta de personal)
Entry conditions: desde acceso "Desactivar"; rol OWNER.
Composition:
  1. Header: "Desactivar cuenta", retorno.
  2. Advertencia de efecto: desactivar revoca acceso y sesiones.
  3. Confirmación explícita (texto de confirmación).
  4. Acción principal: desactivar (danger).
  5. Si ya inactiva: reactivar.
Component IDs: Button (F02, danger/primary), TextInput (F03, confirmación), Dialog (F08), StatusIndicator (F07).
Content rules: advertencia, texto de confirmación, estado de cuenta.
Geometry: móvil 390px dialog vertical; desktop 1280px/1440px panel lateral; acción principal ≥44px.
Data contract: cuenta desde /v1/iam/*; mutación con server-side enforcement.
Actions: confirmar desactivación; cancelar; reactivar si aplica.
Authorization: iam.manage; server-side (H01).
State model: normal → pending → éxito confirmado / fallo probado; disabled (último Owner no desactivable).
Navigation: volver a acceso tras operación.
Interaction: confirmación obligatoria antes de ejecutar; botón danger.
Motion: feedback inmediato sin éxito falso; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: operación incierta consultada por operationId; último Owner protegido.
Implementation mapping: apps/web/src/features/team/TeamWorkspace.tsx (LifecycleDialog); O PersonalSurface deactivate.
Acceptance: advertencia; confirmación texto; último Owner protegido; teclado; reduced motion; comparación visual vs prototipo Owner.
