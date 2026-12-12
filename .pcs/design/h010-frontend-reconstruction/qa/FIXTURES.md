# Datos representativos QA (DR-D18)

> Fixtures para recorrer las experiencias sin módulos vacíos por falta de preparación QA. Preservar aislamiento y autorización. No usar datos reales innecesariamente.

## Entidades necesarias

| Entidad | Campos mínimos | Uso |
|---------|---------------|-----|
| Negocio | id, nombre, timezone, status, versión | Contexto de negocio |
| Equipo/Profesionales | id, nombre, rol, servicios asignados | Barber, Reception, Owner |
| Servicios | id, nombre, precio, duración, publicación | Client descubrimiento, Reserva |
| Variantes de servicio | id, servicio_id, nombre, precio | C03 |
| Horarios | id, profesional, día, hora inicio/fin | Disponibilidad |
| Disponibilidad | slots disponibles | C06, Reserva |
| Reservas | id, cliente, profesional, servicio, fecha, estado | Núcleo del producto |
| Estados de reserva | pendiente, confirmada, atendida, cancelada, no_show | Flujo de reserva |
| Clientes | id, nombre, contacto | CRM, Reception R14 |
| Atenciones | id, reserva, profesional, servicios realizados | Barber B04 |
| Consumos | id, atención, insumo, cantidad | H04, B07 |
| Productos | id, nombre, precio, stock, image_url | C15, R15 |
| Insumos | id, nombre, stock, umbral | B07, R16 |
| Movimientos | id, tipo, monto, fecha | H04, H05 |
| Caja | id, estado, fondo inicial, expected, conteo | R12, O11 |
| Ventas | id, cliente, monto, medio de pago | H05 |
| Pedidos | id, cliente, productos, estado | R15, O12 |
| Cursos | id, nombre, sesión, publicación | C16, O13 |
| Obligaciones | id, tipo, monto, estado | O15 |
| Notificaciones | id, destinatario, tipo, leído | O16, R17 |

## Requisitos de fixtures

- Permitir recorrer las cuatro experiencias sin encontrar módulos vacíos
- Preservar aislamiento de tenant y autorización
- No usar datos reales innecesariamente
- Seed QA separado e idempotente por claves/IDs explícitos
- Guardas de ambiente server-side, tenant QA enumerado
