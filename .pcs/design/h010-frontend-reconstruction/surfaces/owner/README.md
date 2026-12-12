# Composiciones TARGET — Owner (O01–O17) (DR-D11)

> Fuente: c02-four-pov-resolution.md tabla de superficies (filas O-*), prototipo YoungKingZ-Owner-Design/src/surfaces. Estado: contratos especificados, materialización pendiente de implementación posterior.

## Alcance
17 grupos funcionales: O01 Resumen, O02 Agenda, O03 Equipo, O04 Personal, O05 Horarios y ausencias, O06 Servicios y oferta, O07 Inventario de productos, O08 Inventario de insumos, O09 Movimientos, O10 Finanzas, O11 Caja y reporting, O12 Pedidos, O13 Cursos, O14 Clientes, O15 Acuerdos y obligaciones, O16 Notificaciones, O17 Configuración.

## Composiciones por grupo (destacados)

### O01 — Resumen (O-OVERVIEW · O/OverviewSurface.tsx)
- Fecha → advertencia de cantidad → Cobrado → Turnos → Requiere atención
- Sin tabla técnica ni fechas repetidas
- Five-tabs reporting subordinados (no cinco tabs protagonistas)
- Componentes: DayRail/Calendar, importe, progress/count rows, InterventionRow
- Ruta: `/resumen` (staff)
- Datos: H09 ownerSummary
- Desktop: dos regiones (principal flexible 1.5fr con Cobrado/Turnos; secundaria minmax(280px,1fr) para intervención)

### O02 — Agenda
- Ver Barber B02, compartido con Owner

### O03 — Equipo (O-TEAM · O/TeamSurface.tsx)
- Equipo contiene Agenda y Personal (no cinco destinos)
- Componentes: Segmented, agenda compartida, directorio/perfil
- Ruta: `/team` (staff)

### O04 — Personal (O-PERSON · O/personal/PersonalSurface.tsx)
- Identidad y acceso a agenda; Resumen/Actividad/Economía
- Jornada/servicios/ausencias y responsabilidades contextuales
- Ruta: `/team/[staffMemberId]/...` (staff)

### O05 — Horarios y ausencias (COMMON-SCHEDULE)
- Jornada habitual, excepciones/ausencias
- Calendar, interval rows, selección de persona contextual

### O06 — Servicios y oferta (COMMON-SERVICES)
- Catálogo/variantes y profesional habilitado
- Alta explícita, no formulario al entrar

### O07 — Inventario de productos (O-INVENTORY)
- Organización de venta/uso interno, artículos/ubicaciones/movimientos y pedidos

### O08 — Inventario de insumos
- Existencias por posición/finalidad

### O09 — Movimientos
- Ledger inmutable, mínimos distinguibles

### O10 — Finanzas (O-FINANCE · F01–F73)
- Resumen/Movimientos/Pendientes, período y acciones
- Venta/cobro/caja/obligación separados
- Cada Fxx reconciliarse individualmente en anexo

### O11 — Caja y reporting
- Reporting autorizado

### O12 — Pedidos
- Pedidos para retirar con preparación/entrega

### O13 — Cursos (COMMON-COURSES)
- Listado primero; + abre alta, editar mantiene datos
- H07 DISCOVERY_ONLY (sin matrículas/cobros académicos)

### O14 — Clientes (COMMON-CLIENTS)
- Ficha e historial contextual

### O15 — Acuerdos y obligaciones
- Integridad de obligaciones y acuerdos

### O16 — Notificaciones
- Notificaciones Owner

### O17 — Configuración
- Configuración Owner

## Principios de diseño Owner
- Jerarquía de acciones clara
- Resumen útil (no dashboard técnico como raíz)
- Selectores simples
- Equipo agrupa Agenda/Personal
- Eliminación de navegación redundante
- Reducción de textos explicativos innecesarios
- No todas las necesidades en tarjetas
- Escritorio auténtico (no móvil estirado)

## Rutas efectivas (staff)
`/resumen`, `/agenda`, `/team`, `/team/professionals`, `/team/economia`, `/team/[staffMemberId]/services`, `/team/[staffMemberId]/schedule`, `/team/[staffMemberId]/economia`, `/services`, `/services/new`, `/services/[serviceId]`, `/services/categories`, `/inventario`, `/clients`, `/cursos`, `/ventas`, `/finanzas`, `/mas`, `/absences`, `/account/economia`

## Disposición (DR02)
Cada superficie se clasifica KEEP/COPY/ADAPT/CORRECT/COMPLETE/CREATE/MERGE/REMOVE.

## Pruebas
- Q04: superficies Owner (resumen, equipo, finanzas, inventario)
- Q05: recorrido completo Owner
- Q06: Cross-POV (Client reserva → Owner observa)
- Q07: autorización Owner (capabilities completas)
- Q08: fidelidad visual vs prototipo Owner
- Q10: responsive desktop auténtico
