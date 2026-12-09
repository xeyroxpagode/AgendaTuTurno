# CES — Contratos Reception Shell (T01.08 · CES-D11 complementario)

Fecha: 2026-12-08. Formato igual a ces-surface-contracts.md.

---

## CES-SUR-RECEPTION-SHELL-HEADER — Reception · Cabecera de staff (ReceptionStaffHeader)

Surface ID: CES-SUR-RECEPTION-SHELL-HEADER
POV: Reception
Capability IDs: obligations.read, cash.read
Activity IDs: abrir-notificaciones, abrir-perfil, ir-a-mas
Source: R src/reception/components/ReceptionStaffHeader.tsx; apps/web/src/components/StaffHeader.tsx; .pcs/design/ces-inventory.md §7
Decision IDs: L-13, REJ-01, REJ-02
Classification: ADAPT (cabecera de recepción: negocio, operador, avisos, perfil, más)
Entry conditions: presente en todas las raíces de Reception; rol RECEPCIONISTA.
Composition:
  1. Nombre del negocio y operador.
  2. Contador de avisos no leídos.
  3. Botón: abrir notificaciones.
  4. Botón: abrir perfil/cuenta.
  5. Acceso a Más (destinos secundarios).
Component IDs: Button (F02), IconButton (F02), StatusIndicator (F07), Badge/Tag (F07).
Content rules: negocio, operador, contador avisos; no exponer datos privados.
Geometry: móvil 390px barra superior fija; desktop 1280px/1440px barra superior; objetivo táctil ≥44px.
Data contract: negocio/operador desde contexto de sesión; avisos desde /v1/notifications/*; lectura real.
Actions: abrir notificaciones; abrir perfil; ir a Más.
Authorization: lectura según rol; server-side (H01).
State model: loading, normal, error.
Navigation: notificaciones → overlay notificaciones; perfil → overlay cuenta; Más → raíz mas.
Interaction: botón de avisos con contador; foco visible.
Motion: apertura de overlay (F08); reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: contador actualizado al marcar leído; error de carga con reintentar.
Implementation mapping: apps/web/src/components/StaffHeader.tsx; R ReceptionStaffHeader.
Acceptance: negocio/operador; contador avisos; abrir notificaciones/perfil/Más; teclado; reduced motion; comparación visual vs prototipo Reception.

---

## CES-SUR-RECEPTION-SHELL-NOTIFICATIONS — Reception · Panel de notificaciones (ReceptionNotificationsPanel)

Surface ID: CES-SUR-RECEPTION-SHELL-NOTIFICATIONS
POV: Reception
Capability IDs: obligations.read
Activity IDs: ver-avisos, marcar-aviso-leido
Source: R src/reception/components/ReceptionNotificationsPanel.tsx; apps/web/src/components/StaffHeader.tsx; .pcs/design/ces-inventory.md §7
Decision IDs: L-14, FB-H2-09
Classification: ADAPT (panel de notificaciones como overlay)
Entry conditions: desde cabecera "Abrir avisos"; rol RECEPCIONISTA.
Composition:
  1. Overlay: "Notificaciones", cierre.
  2. Lista de avisos: título, cuerpo, leído/no leído.
  3. Marcar como leído al tocar.
  4. Estado vacío si no hay avisos.
Component IDs: EntityRow (F06), StatusIndicator (F07), Button (F02), IconButton (F02), EmptyList (F06), Dialog (F08).
Content rules: título, cuerpo, estado leído; no inventar alertas.
Geometry: móvil 390px overlay lateral/desde abajo; desktop 1280px/1440px panel lateral; fila mínima 44–48px.
Data contract: avisos desde /v1/notifications/*; lectura real.
Actions: ver lista; marcar leído; cerrar.
Authorization: obligations.read; server-side (H01).
State model: loading, empty, normal, error.
Navigation: cerrar → volver a raíz activa.
Interaction: fila de aviso táctil; marcar leído con feedback inmediato.
Motion: apertura/cierre de overlay (F08); reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: estado leído persistido server-side; error de carga con reintentar.
Implementation mapping: apps/web/src/components/StaffHeader.tsx; R ReceptionNotificationsPanel.
Acceptance: lista vacía/uno/muchos; marcar leído; teclado; reduced motion; comparación visual vs prototipo Reception.

---

## CES-SUR-RECEPTION-SHELL-ACCOUNT — Reception · Panel de cuenta (ReceptionAccountPanel)

Surface ID: CES-SUR-RECEPTION-SHELL-ACCOUNT
POV: Reception
Capability IDs: iam.staff.read
Activity IDs: ver-perfil, ir-a-mas-cuenta
Source: R src/reception/components/ReceptionAccountPanel.tsx; apps/web/src/components/StaffHeader.tsx; .pcs/design/ces-inventory.md §7
Decision IDs: L-13, CON-08
Classification: ADAPT (panel de cuenta como overlay)
Entry conditions: desde cabecera "Abrir perfil"; rol RECEPCIONISTA.
Composition:
  1. Overlay: "Cuenta", cierre.
  2. Perfil del operador: nombre, contacto, rol.
  3. Acción: ir a Más → Cuenta.
  4. Cerrar sesión (opcional).
Component IDs: EntityRow (F06), Button (F02), IconButton (F02), Dialog (F08).
Content rules: nombre, contacto, rol; no exponer credenciales.
Geometry: móvil 390px overlay lateral; desktop 1280px/1440px panel lateral; fila mínima 44–48px.
Data contract: perfil desde /v1/iam/*; lectura real.
Actions: ver perfil; ir a cuenta; cerrar sesión; cerrar overlay.
Authorization: iam.staff.read; server-side (H01).
State model: loading, normal, error.
Navigation: cuenta → raíz mas cuenta; cerrar sesión → login; cerrar → volver a raíz activa.
Interaction: fila táctil; foco de retorno al cerrar.
Motion: apertura/cierre de overlay (F08); reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: error de carga con reintentar.
Implementation mapping: apps/web/src/components/StaffHeader.tsx; R ReceptionAccountPanel.
Acceptance: perfil operador; ir a cuenta; cerrar sesión; teclado; reduced motion; comparación visual vs prototipo Reception.
