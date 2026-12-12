# Mapeo Acción → Operación (DR-D14)

> Fuente: endpoints API explorados (apps/api), contratos H01–H09, capabilities en packages/contracts/src/index.ts. Estado: mapeo parcial de endpoints conocidos; pendiente completar para todas las 66 agrupaciones funcionales.

## 1. Capabilities y roles (packages/contracts)

| Rol | Capabilities base |
|-----|-------------------|
| OWNER | Todas salvo iam.security.recover |
| RECEPTIONIST | Subconjunto operativo (agenda, caja, clientes, inventario, pedidos) |
| BARBER | professionals.self.*, agenda propia, atención, consumos |
| CLIENT | Reserva, mis reservas, cuenta, descubrimiento |

## 2. Endpoints conocidos por módulo (extracto)

### Booking (staff)
| Método | Endpoint | Capability |
|--------|----------|------------|
| GET | `/v1/bookings` | bookings.read |
| POST | `/v1/bookings` | bookings.create |
| GET | `/v1/bookings/:id` | bookings.read |
| PATCH | `/v1/bookings/:id` | bookings.update |
| POST | `/v1/bookings/:id/cancel` | bookings.cancel |
| POST | `/v1/bookings/:id/reschedule` | bookings.reschedule |

### Booking (client, requiere ENABLE_CLIENT_BOOKING)
| Método | Endpoint | Autenticación |
|--------|----------|---------------|
| POST | `/v1/client/reservations` | Identidad cliente |
| GET | `/v1/client/reservations` | Identidad cliente |
| GET | `/v1/client/reservations/:id` | Identidad cliente |
| POST | `/v1/client/reservations/:id/cancel` | Identidad cliente |
| POST | `/v1/client/reservations/:id/reschedule` | Identidad cliente |
| POST | `/v1/client/reservations/:id/associate` | Identidad cliente + x-guest-token |

### Catalog
| Método | Endpoint | Capability |
|--------|----------|------------|
| GET | `/v1/catalog/services` | catalog.read |
| POST | `/v1/catalog/services` | catalog.services.create |
| POST | `/v1/catalog/services/:serviceId/publish` | catalog.services.publish |

### Cash
| Método | Endpoint | Ruta auth |
|--------|----------|-----------|
| GET | `/v1/cash/sessions` | h05 (auth) |
| POST | `/v1/cash/sessions` | h05 (auth) |
| PATCH | `/v1/cash/sessions/:id/close` | h05 (auth) |
| POST | `/v1/cash/movements` | h05 (auth) |

### Checkout
| Método | Endpoint | Ruta auth |
|--------|----------|-----------|
| GET | `/v1/checkout` | h05 (auth) |
| POST | `/v1/checkout` | h05 (auth) |
| POST | `/v1/checkout/:id/resume` | h05 (auth) |

### Inventory
| Método | Endpoint | Capability |
|--------|----------|------------|
| GET | `/v1/inventory/items` | inventory.read |
| POST | `/v1/inventory/items` | inventory.manage |
| PATCH | `/v1/inventory/items/:id/publish` | inventory.manage |

### Professionals
| Método | Endpoint | Capability |
|--------|----------|------------|
| GET | `/v1/professionals` | professionals.read |
| PATCH | `/v1/professionals/:id` | professionals.update |
| GET | `/v1/professionals/me` | professionals.self.read |

### Availability
| Método | Endpoint | Capability |
|--------|----------|------------|
| GET | `/v1/businesses/current/hours` | availability.read |
| POST | `/v1/staff/availability/search` | bookings.create |

### Attendance
| Método | Endpoint | Capability |
|--------|----------|------------|
| GET | `/v1/attendance` | attendance.read |
| POST | `/v1/attendance` | attendance.register |

### Orders
| Método | Endpoint | Capability |
|--------|----------|------------|
| GET | `/v1/orders` | orders.read |
| POST | `/v1/orders` | orders.create |

## 3. Invariantes funcionales (H01–H09) que preservar

| Invariante | Valor | Fuente |
|------------|-------|--------|
| Horizonte público de reserva | 30 días | H03 |
| Intervalos de agenda | 30 min | H03 |
| Sin reservas en el pasado | — | H03 |
| Ventana cancelación/reprogramación | 120 min | H03 |
| Balance de carga por profesional | Según contrato | H03 |
| Venta ≠ cobro ≠ caja | — | H05 |
| Idempotencia por operación/actor/negocio/hash | — | H05, H08 |
| Intención ≠ pedido confirmado | — | H06 |
| ZERO ≠ EMPTY ≠ NOT_CONFIGURED ≠ UNKNOWN | — | H09 |

## 4. Deltas funcionales detectados (pendiente de resolver en implementación)

| ID | Necesidad TARGET | Evidencia CURRENT | Diferencia | Resolución prevista |
|----|------------------|-------------------|------------|---------------------|
| DR-DELTA-001 | Presentación comercial Client (cover, galería, trabajos) | No existe endpoint de ficha comercial | Falta dependencia comercial mínima | c02-commercial-dependency.md (propuesta, QA solo) |
| DR-DELTA-002 | Atención + consumos en misma revisión | H03 no acepta consumos en DTO; H04 consume una posición por operación | Operaciones separadas | Especificar recuperación segura por operación antes de B-ATTENDANCE |
| DR-DELTA-003 | 30 componentes CES sin consumidor real | M3 sin M6/M7 | Falta integración | Integrar en consumidores reales en Campaña 02 |
| DR-DELTA-004 | Gates REC-G03 a G06 en REVIEW_REQUIRED | No aceptación independiente | Falta crítica independiente | Completar revisiones en DR12 |

## 5. Autorización por operación

Cada acción en TARGET debe vincularse con:
- Capability requerida
- Rol autorizado
- Validación backend (RLS + server-side)
- Efecto sobre inventario/finanzas (auditable)

No declarar correcto un cambio de autorización porque se modificó una assertion.
