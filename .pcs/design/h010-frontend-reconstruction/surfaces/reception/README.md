# Composiciones TARGET — Reception (R01–R17) (DR-D10)

> Fuente: c02-four-pov-resolution.md tabla de superficies (filas R-*), prototipo YoungKingZ-Reception-Design/src/reception. Estado: Reception ya implementado parcialmente en producto (C02-RECOVERY), pero materialización completa pendiente de validación REC-G03.

## Alcance
17 grupos funcionales: R01 Inicio operativo, R02 Agenda diaria, R03 Nuevo turno, R04 Ticket editable, R05 Detalle de turno, R06 Reprogramación, R07 Llegada, R08 Cancelación e inasistencia, R09 Walk-in, R10 Atención, R11 Cobros, R12 Caja, R13 Nueva venta, R14 Clientes, R15 Pedidos, R16 Inventario, R17 Perfil y notificaciones.

## Composiciones por grupo (destacados)

### R01 — Inicio operativo
- Hoy + creación icónica, rail de fechas, llegadas/coordinación/turnos y cliente contextual
- Retirar tabs técnicos duplicados
- Ruta: `/agenda` (staff, Reception)

### R02 — Agenda diaria
- Agenda agrupada y compacta cuando aporte utilidad
- Operación sobre múltiples profesionales

### R03 — Nuevo turno (COMMON-DIRECT · R/agenda/ReservaFlow.tsx)
- Revisión editable directa (cuándo/servicio/profesional/cliente)
- Selectores en overlay; no selects backend permanentemente expuestos
- Comenzar por el cliente conforme a decisiones aprobadas

### R04 — Ticket editable
- Ticket editable y acceso a elementos que necesitan corregirse
- Acciones contextuales desde el turno

### R05 — Detalle de turno (COMMON-BOOKING-DETAIL)
- Ver Barber B03, compartido

### R06 — Reprogramación
- Reprogramación con preservación de contexto

### R07 — Llegada
- Llegada vinculada a reserva sin inicio manual
- bookings.arrival permiso (F-06)

### R08 — Cancelación e inasistencia
- Ventana pública 120 min

### R09 — Walk-in
- Reserva asistida

### R10 — Atención
- Continuidad entre llegada, atención y cobro

### R11 — Cobros
- Preparación de pago; venta ≠ cobro ≠ caja

### R12 — Caja (R-CASH · R/surfaces/CajaSurface.tsx + caja/CheckoutFlow.tsx)
- Estado de caja y tarea actual, venta/cobro por objeto, mixto progresivo
- Cierre revisado; incierto solo si ocurre
- Componentes: CashSummary, SaleReview, MoneyInput, CheckoutPanel, disclosure de medios, revisión/vuelto
- Ruta: `/caja` (staff)
- Datos: H05; caja no equivale a venta/cobro; recuperación por operationId

### R13 — Nueva venta
- Nueva venta sin saltos innecesarios hacia Caja

### R14 — Clientes (COMMON-CLIENTS)
- Ficha e historial contextual; alta breve desde reserva/operación conserva selección

### R15 — Pedidos (R-PRODUCTS-ORDERS)
- Productos/insumos e ingreso; pedidos para retirar con preparación/entrega

### R16 — Inventario
- Inventario productos/insumos por finalidad

### R17 — Perfil y notificaciones
- Notificaciones organizadas según atención y actividad

## Principios de diseño Reception
- Operación directa, multiactor
- Booking ticket-first
- Continuidad llegada → atención → cobro
- Evitar pasos manuales de inicio que no aporten valor
- Separación de reserva, atención, venta, pago, movimiento y sesión de caja

## Rutas efectivas (staff)
`/agenda`, `/caja`, `/cobro`, `/cobro-incierto`, `/attendance`, `/historial`, `/inventario`, `/clients`, `/mas`, `/ventas`, `/ventas/[id]`, `/correcciones`, `/inventario/[...path]`

## Disposición (DR02)
Cada superficie se clasifica KEEP/COPY/ADAPT/CORRECT/COMPLETE/CREATE/MERGE/REMOVE.

## Pruebas
- Q04: superficies Reception (agenda, caja, ticket, clientes)
- Q05: recorrido completo Reception (nuevo turno → llegada → atención → cobro → cierre caja)
- Q06: Cross-POV (Client reserva → Reception observa; Reception crea turno → Barber observa)
- Q07: autorización Reception (sin finanzas globales Owner)
- Q08: fidelidad visual vs prototipo Reception
- Q10: responsive y accesibilidad
