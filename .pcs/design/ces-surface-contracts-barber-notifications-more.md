# CES — Contratos Barber Notificaciones/Mas (T01.08 · CES-D11 complementario)

Fecha: 2026-12-08. Formato igual a ces-surface-contracts.md.

---

## CES-SUR-BARBER-NOTIFICATIONS — Barber · Notificaciones/Avisos (notifications)

Surface ID: CES-SUR-BARBER-NOTIFICATIONS
POV: Barber
Capability IDs: obligations.read, cash.read
Activity IDs: ver-avisos, marcar-aviso-leido, ir-a-articulo, ir-a-ausencias
Source: B src/barber/BarberApp.tsx (Notifications); apps/web/src/features/reporting/HistoryWorkspace.tsx; .pcs/design/ces-inventory.md §4
Decision IDs: L-14, FB-H2-09
Classification: ADAPT (avisos y notificaciones del barbero)
Entry conditions: desde raíz Barber "Más" → Avisos o desde topbar; rol BARBER.
Composition:
  1. Header: "Avisos", retorno.
  2. Lista de avisos: título, cuerpo, estado leído/no leído, actor, hora.
  3. Marcar como leído al tocar.
  4. Acción contextual según target (inventario → artículo; ausencia → ausencias).
  5. Estado vacío si no hay avisos.
Component IDs: EntityRow (F06), StatusIndicator (F07), Button (F02), IconButton (F02), EmptyList (F06).
Content rules: título, cuerpo, estado leído, actor, hora; no inventar alertas.
Geometry: móvil 390px lista; desktop 1280px/1440px dos columnas; fila mínima 44–48px.
Data contract: avisos desde /v1/notifications/* o contexto de negocio; lectura real.
Actions: ver lista; marcar leído; acción contextual (artículo/ausencias); volver a Más.
Authorization: obligations.read/cash.read; server-side (H01/H05).
State model: loading, empty, normal, error.
Navigation: acción contextual → artículo/ausencias; volver a Más.
Interaction: fila de aviso táctil; marcar leído con feedback inmediato.
Motion: transición de lista; feedback inmediato; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: estado leído persistido server-side; error de carga con reintentar.
Implementation mapping: apps/web/src/features/reporting/HistoryWorkspace.tsx; B BarberApp Notifications.
Acceptance: lista vacía/uno/muchos; marcar leído; acción contextual; teclado; reduced motion; comparación visual vs prototipo Barber.

---

## CES-SUR-BARBER-RESULT — Barber · Resultado de operación (result)

Surface ID: CES-SUR-BARBER-RESULT
POV: Barber
Capability IDs: obligations.read, cash.read
Activity IDs: verificar-resultado, conflicto-disponibilidad, operacion-incierta
Source: B src/barber/BarberApp.tsx (Result); apps/web/src/features/booking/api.ts y finance/api.ts; .pcs/design/ces-inventory.md §4
Decision IDs: L-16, L-18, REJ-08
Classification: ADAPT (estado de operación: normal, conflicto, incierto; sin éxito falso)
Entry conditions: tras operación con resultado incierto o conflicto; rol BARBER.
Composition:
  1. Header: "Estado de operación", retorno.
  2. Título: "Operación incierta" / "Conflicto de disponibilidad".
  3. Mensaje: conservar identidad del intento, verificar antes de repetir; o disponibilidad cambió, elegir otro horario.
  4. Acción: "Verificar resultado" (primaria) o volver.
  5. No éxito por animación; solo resultado verificado.
Component IDs: StatusIndicator (F07), Button (F02), Dialog (F08).
Content rules: tipo de resultado, mensaje claro, acción de verificación; sin éxito optimista.
Geometry: móvil 390px dialog vertical; desktop 1280px/1440px panel lateral; acción principal ≥44px.
Data contract: estado de operación desde contexto de operationId; lectura real (no simular).
Actions: verificar resultado; volver.
Authorization: lectura según operación; server-side (H01/H03/H05).
State model: incierto / conflicto / verificado.
Navigation: verificar → consulta de estado; volver a origen.
Interaction: botón de verificación explícito; no reintento ciego.
Motion: sin animación de éxito falso; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: operación incierta consultada por operationId antes de repetir.
Implementation mapping: apps/web/src/features/booking/BookingDirect.tsx y apps/web/src/features/finance/useDurableOperation.ts; B BarberApp Result.
Acceptance: incierto/conflicto; verificar resultado; sin éxito falso; teclado; reduced motion; comparación visual vs prototipo Barber.

---

## CES-SUR-BARBER-MORE — Barber · Más (mas)

Surface ID: CES-SUR-BARBER-MORE
POV: Barber
Capability IDs: iam.staff.read, economy.self.read
Activity IDs: ver-perfil, ver-horario, ver-ausencias, ver-historial
Source: B src/barber/BarberApp.tsx (More); apps/web/src/features/team/TeamWorkspace.tsx; .pcs/design/ces-inventory.md §4
Decision IDs: L-05, CON-08
Classification: ADAPT (más: perfil, horario, ausencias, historial)
Entry conditions: raíz Barber → Más; rol BARBER.
Composition:
  1. Header: "Más", retorno.
  2. Filas: Mi perfil, Mi horario, Ausencias y cambios, Mi historial.
  3. Cada fila con icono, título, subtítulo y chevron.
Component IDs: EntityRow (F06), IconButton (F02), Button (F02).
Content rules: opciones de navegación del barbero; sin identidad de marca ajena.
Geometry: móvil 390px lista; desktop 1280px/1440px dos columnas; fila mínima 44–48px.
Data contract: navegación contextual (no datos de negocio); lectura local de contexto.
Actions: ir a perfil; ir a horario; ir a ausencias; ir a historial; volver a agenda.
Authorization: iam.staff.read/economy.self.read; server-side (H01/H08).
State model: loading, normal, error.
Navigation: cada fila a su surface correspondiente; volver a agenda raíz.
Interaction: fila táctil con chevron.
Motion: transición de navegación; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: error de carga con reintentar.
Implementation mapping: apps/web/src/features/team/TeamWorkspace.tsx; B BarberApp More.
Acceptance: 4 filas; navegación; teclado; reduced motion; comparación visual vs prototipo Barber.
