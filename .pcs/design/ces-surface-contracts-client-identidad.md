# CES — Contratos Client Identidad (T01.08 · CES-D11 complementario)

Fecha: 2026-12-08. Formato igual a ces-surface-contracts.md.

---

## CES-SUR-CLIENT-IDENTIDAD — Client · Perfil y cuenta (perfil / perfil/editar / perfil/telefono / mis-cosas)

Surface ID: CES-SUR-CLIENT-IDENTIDAD
POV: Client
Capability IDs: clients.read, clients.manage, economy.self.read
Activity IDs: ver-perfil, editar-perfil, cambiar-telefono, ver-mis-cosas, ver-solicitudes
Source: C src/client/screens/identity.tsx (MyThingsScreen, ProfileScreen, ProfileEditScreen, ChangePhoneScreen); apps/web/src/features/account/AccountWorkspace.tsx y features/client-auth/ClientThings; .pcs/design/ces-inventory.md §6
Decision IDs: L-06, CON-08
Classification: ADAPT (perfil del cliente, edición, cambio de teléfono, mis cosas)
Entry conditions: desde storefront footer "Ingresar a mi cuenta" o "/mis-cosas"; autenticado.
Composition:
  1. Mis cosas: reservas, solicitudes y actividades correspondientes.
  2. Perfil: nombre, contacto, datos.
  3. Editar perfil: nombre, contacto, presentación.
  4. Cambiar teléfono: verificación OTP.
  5. Sesiones y seguridad (según contrato H01).
Component IDs: EntityRow (F06), TextInput (F03), TextArea (F03), PhoneInput (F03), Button (F02), Link, Dialog (F08).
Content rules: nombre, contacto, teléfono, datos del perfil; no exponer credenciales ni tokens en UI.
Geometry: móvil 390px lista/formulario; desktop 1280px/1440px panel lateral; acción principal ≥44px.
Data contract: perfil desde /v1/clients/* o /v1/iam/*; lectura/mutación real.
Actions: ver perfil; editar perfil; cambiar teléfono; ver mis cosas/solicitudes; volver a inicio.
Authorization: clients.read para consulta; clients.manage para editar/cambiar teléfono; server-side (H01/H08).
State model: loading, normal, error, pending (operación en curso).
Navigation: editar perfil → formulario; cambiar teléfono → verificación; volver a mis cosas.
Interaction: formulario estándar; validación antes de enviar; OTP para cambio de teléfono.
Motion: transición de formulario; feedback inmediato; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: cambios sin guardar protegidos al cerrar (dirty); operación incierta consultada por operationId.
Implementation mapping: apps/web/src/features/account/AccountWorkspace.tsx (ProfileSection/SecuritySection); apps/web/src/features/client-auth/ClientThings.tsx; C ProfileScreen/ProfileEditScreen/ChangePhoneScreen/MyThingsScreen.
Acceptance: perfil; editar; cambiar teléfono con OTP; mis cosas; teclado; reduced motion; comparación visual vs prototipo Client.
