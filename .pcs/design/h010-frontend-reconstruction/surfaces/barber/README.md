# Composiciones TARGET — Barber (B01–B14) (DR-D09)

> Fuente: c02-four-pov-resolution.md tabla de superficies (filas B-*), prototipo YoungKingZ-Barber-Design/src/barber. Estado: contratos especificados, materialización pendiente de implementación posterior.

## Alcance
14 grupos funcionales: B01 Inicio y jornada, B02 Agenda, B03 Detalle de turno, B04 Atención, B05 Walk-in, B06 Selección y edición de servicios, B07 Consumo de insumos, B08 Finalización, B09 Inventario, B10 Historial, B11 Economía y caja, B12 Horarios, B13 Ausencias, B14 Perfil y configuración.

## Composiciones por grupo

### B01 — Inicio y jornada (B-DAY · B/BarberApp.tsx Agenda)
- Header profesional sin branding repetido
- Fecha calendario anterior/siguiente, búsqueda/filtros/+
- Próxima reserva y resto (sin duplicar protagonista)
- Presencial al alcance sin dominar
- Componentes: CalendarSelector, NextReservation, TurnRow, IconButtons
- Ruta: `/agenda` (staff)
- Datos: H03 agenda scope propio, fecha timezone negocio
- Responsive: desktop próxima/jornada junto al detalle; sin dashboard financiero
- Aceptación: contador y resto excluyen protagonista; seleccionar/cambiar fecha/volver preserva filtros y scroll

### B02 — Agenda
- Ver B-DAY. Agenda activa como protagonista.
- Panel contextual al seleccionar turno.

### B03 — Detalle de turno (COMMON-BOOKING-DETAIL)
- Detalle con horario/cliente/servicios/estado/historia y acciones propias
- No panel administrativo repetido
- Componentes: BookingDetail, client contextual, evento, revisión acciones sensibles
- Ruta: `/agenda` con detalle, o ruta dinámica de turno
- Datos: H03 reserva, llegada/no-show, atención, corrección por autoridades diferentes

### B04 — Atención (B-ATTENDANCE · B/BarberApp.tsx Finalizar atención)
- Cliente/reserva conocidos, servicios realizados editables
- Insumos/cantidades y extras bajo detalle
- Confirmación fija; no pedir nuevamente profesional/cliente
- Componentes: PerformedServiceSelector, ConsumptionReview, QuantityStepper, AddSupply
- Datos: H03 atención y H04 consumos separados e idempotentes
- Atención + consumos: H03 no acepta consumos en su DTO; H04 consume una posición por operación. Revisión conserva intentos separados. Recuperación segura con APIs efectivas (pendiente de especificar antes de aceptar fila).

### B05 — Walk-in
- Reserva asistida desde agenda/persona
- Contacto requerido para walk-in por contrato

### B06 — Selección y edición de servicios
- Selectores de servicio con desplazamiento sincronizado del contenido
- Cantidades editables (default uno cuando corresponda)

### B07 — Consumo de insumos (B-SUPPLIES)
- Existencias y umbrales reales, buscar/filtro, artículo y movimiento
- Consumo independiente distinto del contextual
- Cantidad editable acotada; insuficiencia no permite éxito falso

### B08 — Finalización
- Confirmación explícita de atención
- Conservación de operaciones ante incertidumbre
- Resultado parcial no aparenta atomicidad

### B09 — Inventario
- Existencias por posición/finalidad, ledger inmutable
- Ingreso/consumo/recuento/entrega conservan semántica

### B10 — Historial (B-HISTORY)
- Atención existente solo lectura; registro nuevo no se abre al consultar walk-in histórico
- EventList, AttendanceDetail, enlaces consumo

### B11 — Economía y caja (según autoridad)
- Autoridad server-side efectiva por operación
- Sin ampliar permisos

### B12 — Horarios
- Acceso a horarios y perfil

### B13 — Ausencias
- Jornada habitual, excepciones/ausencias
- Conflictos y estados reales conservados

### B14 — Perfil y configuración
- Perfil, jornada habitual, excepciones/solicitudes, historial y datos de cuenta separados por propósito
- Sin cuenta administrativa genérica protagonista

## Principios de diseño Barber
- Jornada profesional y próxima actividad como protagonistas
- No obligar al usuario a repetir decisiones resolvibles mediante defaults autorizados y editables
- Edición de cantidades; incorporación de insumos adicionales
- Continuidad entre atención, consumos y finalización

## Rutas efectivas (staff)
`/agenda`, `/attendance`, `/historial`, `/insumos`, `/inventario`, `/services`, `/services/[serviceId]`, `/team/[staffMemberId]/schedule`, `/team/[staffMemberId]/economia`, `/absences`, `/account/schedule`, `/account/professional`

## Disposición (DR02)
Cada superficie se clasifica KEEP/COPY/ADAPT/CORRECT/COMPLETE/CREATE/MERGE/REMOVE según comparación ORIGINAL→CURRENT→TARGET.

## Pruebas
- Q04: superficie de agenda, detalle de turno, atención, inventario
- Q05: recorrido completo Barber (reserva → atención → caja)
- Q07: autorización Barber (sin permisos de Owner/Reception)
- Q08: fidelidad visual vs prototipo Barber
- Q09: motion de agenda, selectores, overlays
- Q10: responsive 320–1440, teclado, reduced motion
