# CES — Mapping de autorización y capacidades por superficie (T01.08 · CES-D13)

Fecha: 2026-12-08. Autoridad: contrato maestro CES §12.7. Estado: IN_PROGRESS (especificación, no enforcement nuevo).
Nota: la UI solo refleja capacidades; el enforcement vive en el backend (H01–H09). No se crean permisos nuevos a partir de prototipos.

Formato por acción: Superficie · Acción · Identidad · Business scope · Role · Grant · Resource scope · Lifecycle state · Data visibility · Action availability · Denial behavior · Enforcement.

---

## Owner

| Superficie | Acción | Role | Grant | Enforcement |
|---|---|---|---|---|
| Finanzas Resumen | consultar cobrado/pendiente/caja | OWNER, STAFF | cash.read, sales.read, obligations.read | server-side /v1/cash, /v1/sales, /v1/obligations |
| Movimientos | consultar/filtro/buscar | OWNER, STAFF | cash.read, sales.read | server-side |
| Pendientes | consultar obligaciones | OWNER, STAFF | obligations.read | server-side |
| Período | seleccionar fechas | OWNER, STAFF | lectura financiera según rol | server-side |
| Acciones financieras | nueva acción | OWNER, STAFF | cash.movement.create, sales.create | server-side |
| Venta / cobro | crear/cobrar | OWNER, STAFF | sales.create, sales.confirm | server-side |
| Corrección / reintegro | corregir venta | OWNER, STAFF | sales.correct, money.refund | server-side |
| Pago obligación / P2 | pagar | OWNER, STAFF | obligations.pay, cash.movement.create | server-side |
| Anticipo / Seña / Crédito | registrar | OWNER, STAFF | sales.create, obligations.read, clients.read | server-side |
| Gastos | registrar gasto | OWNER, STAFF | cash.movement.create | server-side |
| Caja | abrir/cerrar/movimiento | OWNER, STAFF | cash.open, cash.close, cash.movement.create | server-side |
| Fondos de terceros | entregar | OWNER, STAFF | cash.movement.create | server-side |
| Corrección / recuperación financiera | corregir/recuperar | OWNER, STAFF | money.refund, cash.read | server-side |
| Categorías financieras | gestionar | OWNER, STAFF | obligations.read | server-side |
| Permisos financieros | revisar grants | OWNER | iam.manage | server-side |
| Comprobantes / Autorizaciones | consultar/aprobar | OWNER, STAFF | cash.read, sales.read, obligations.manage | server-side |
| Directorio Equipo | consultar/filtro | OWNER, STAFF | iam.staff.read, iam.staff.list | server-side /v1/iam |
| Perfil Equipo | ver/editar propio | OWNER, STAFF | iam.staff.read, iam.staff.write | server-side |
| Horario / Ausencias | ver/solicitar | OWNER, STAFF | schedules.self.read, absence.read/manage | server-side |
| Servicios Equipo | ver/editar propio | OWNER, STAFF | catalog.read, staff-services.self.read | server-side |
| Actividad Equipo | ver atenciones/movimientos | OWNER, STAFF | attendance.read, economy.self.read | server-side |
| Acuerdos / Liquidaciones | ver/crear/editar | OWNER, STAFF | economy.settlement.read, economy.self.read | server-side |
| Acceso / Permisos / Desactivar | revisar/desactivar | OWNER | iam.manage | server-side |
| Inventario | consultar/gestionar | OWNER, STAFF | inventory.read, inventory.operate, inventory.manage | server-side /v1/inventory |
| Más Clientes | buscar/ficha/alta | OWNER, STAFF | clients.read, clients.manage | server-side /v1/clients |
| Más Servicios | ver/crear/editar/publicar | OWNER, STAFF | catalog.read, catalog.manage | server-side /v1/catalog |
| Más Cursos | descubrir | OWNER, STAFF | courses.read | server-side /v1/courses (DISCOVERY_ONLY) |
| Más Presencia/Promociones | perfil/galería/promociones | OWNER, STAFF | catalog.read, catalog.manage | server-side |
| Más Horarios | semana/excepciones/reglas | OWNER, STAFF | schedules.read, schedules.manage | server-side /v1/schedules |
| Más Configuración | negocio/cuentas/capacidades/permisos | OWNER | iam.manage | server-side |
| Más Actividad | eventos/avisos | OWNER, STAFF | obligations.read, cash.read | server-side |
| Agenda Owner | consultar/nuevo turno/detalle | OWNER, STAFF | bookings.read, bookings.create, attendance.read, clients.read | server-side /v1/bookings |

Denial behavior Owner: acción oculta si el rol nunca debe conocerla; deshabilitada si falta condición legítima; mensaje de sin autorización sin revelar datos internos.

---

## Barber

| Superficie | Acción | Role | Grant | Enforcement |
|---|---|---|---|---|
| Agenda Barber | consultar jornada/turno | BARBER | bookings.read | server-side /v1/bookings |
| Agenda Barber | próximo turno / atención presencial | BARBER | attendance.read | server-side |
| Nuevo turno / Reprogramar | crear/reprogramar | BARBER | bookings.create, bookings.override.reschedule | server-side |
| Detalle turno | ver/finalizar atención | BARBER | attendance.read, attendance.register | server-side |
| Consumos | registrar consumo | BARBER | inventory.consume | server-side /v1/inventory |
| Insumos | ver artículo/consumo | BARBER | inventory.read, inventory.consume | server-side |
| Perfil / Horario / Ausencias / Historial | ver/editar/solicitar | BARBER | iam.staff.read, schedules.self.read, absence.read/manage, attendance.read, economy.self.read | server-side |
| Notificaciones | ver/marcar leído | BARBER | obligations.read, cash.read | server-side |
| Resultado operación | verificar | BARBER | lectura según operationId | server-side |

Denial behavior Barber: agenda propia únicamente; no ver turnos de otros profesionales (B01 §B5.3); acciones ocultas si no hay grant.

---

## Reception

| Superficie | Acción | Role | Grant | Enforcement |
|---|---|---|---|---|
| Agenda Reception | consultar/nuevo turno/detalle | RECEPCIONISTA | bookings.read, bookings.create, attendance.read, clients.read | server-side /v1/bookings |
| Llegada / No-show | registrar llegada/ausencia | RECEPCIONISTA | bookings.arrival/self.arrival, bookings.no_show/self.no_show | server-side |
| Atención | registrar atención | RECEPCIONISTA | attendance.register | server-side /v1/attendance |
| Reprogramar / Cancelar | editar turno | RECEPCIONISTA | bookings.override.reschedule, bookings.override.cancel | server-side |
| Caja | abrir/cerrar/egreso/ingreso/nueva venta/checkout | RECEPCIONISTA | cash.open, cash.close, cash.movement.create, sales.create, payments.read | server-side /v1/cash, /v1/checkout |
| Inventario Reception | consultar/ingreso/consumo | RECEPCIONISTA | inventory.read, inventory.operate, inventory.consume | server-side /v1/inventory |
| Clientes Reception | buscar/ficha/turnos/pedidos | RECEPCIONISTA | clients.read, bookings.read, orders.read | server-side |
| Más Reception | clientes/servicios/cursos/cuenta | RECEPCIONISTA | clients.read, catalog.read, courses.read | server-side |
| Shell Reception | notificaciones/cuenta/Más | RECEPCIONISTA | obligations.read, iam.staff.read | server-side |

Denial behavior Reception: acceso a clientes/turnos propios del negocio; caja solo si sesión abierta; acciones ocultas sin grant.

---

## Client

| Superficie | Acción | Role | Grant | Enforcement |
|---|---|---|---|---|
| Storefront | descubrir/ver servicios/productos/cursos | público (invitado/registrado) | public.read | server-side APIs públicas |
| Reservar | crear reserva | público (invitado/registrado) | bookings.create | server-side /v1/public/* |
| Resultado reserva | ver/gestionar | público (invitado/registrado) | bookings.read | server-side |
| Mis reservas | ver detalle/reprogramar/cancelar | autenticado | bookings.read, bookings.override.reschedule, bookings.override.cancel | server-side scope propio |
| Perfil / editar / teléfono | ver/editar/cambiar | autenticado | clients.read, clients.manage | server-side /v1/clients, /v1/iam |
| Acceso / registro / verificar / recuperar | ingresar/registrar | público | public.read | server-side identidad (MFA, sesiones, token invitado intactos) |
| Productos / Pedidos | ver/solicitud/rastrear | público/invitado | public.read, orders.read | server-side |
| Cursos | descubrir | público | public.read, courses.read | server-side (DISCOVERY_ONLY) |

Denial behavior Client: público no ve stock exacto/costo/ubicación interna (H06); acciones de negocio solo si autenticado o invitado con token válido.

---

## Niveles de autorización por acción (resumen)

| Nivel | Pregunta | Respuesta aplicada |
|---|---|---|
| Identidad | ¿Contexto autenticado o público? | Owner/Barber/Reception autenticados; Client público o autenticado |
| Business scope | ¿A qué negocio? | Contexto de negocio de la sesión; aislamiento de tenant |
| Role | ¿Qué rol? | OWNER, BARBER, RECEPCIONISTA, Cliente |
| Grant | ¿Delegación específica? | cash.*, sales.*, bookings.*, inventory.*, clients.*, catalog.*, courses.*, schedules.*, absence.*, attendance.*, economy.*, obligations.*, iam.* |
| Resource scope | ¿Sobre qué entidad? | Reserva propia, cliente propio, caja propia, inventario propio |
| Lifecycle state | ¿En qué estado? | Reserva CONFIRMED para llegada/atención/no-show; caja abierta para egreso/ingreso |
| Data visibility | ¿Qué información? | Sin IDs internos, sin operationId, sin E.164 en UI |
| Action availability | ¿Controles disponibles? | Ocultos si nunca debe conocerla; deshabilitados si falta condición |
| Denial behavior | ¿Respuesta sin autorización? | Mensaje de sin autorización sin datos internos; 403 en API |
| Enforcement | ¿Contrato real? | Backend H01–H09; UI solo refleja capacidades |
