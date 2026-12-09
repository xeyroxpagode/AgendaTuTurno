# CES — Contratos de composición de superficies (T01.08)

Fecha: 2026-12-07. Unidad: T01.08. Objeto: CES-D11 parcial.
Autoridad: contrato maestro CES §§12, 22–23; PCS ces-inventory.md, ces-reconciliation.md.
Estado: IN_PROGRESS — contratos de superficie representativa; cobertura completa pendiente.
Límite: estos contratos son especificaciones verificables, no materialización de las superficies (CES-DEC-09). La transferencia masiva corresponde a Campaña 02.

Formato por contrato: Surface ID · POV · Capability IDs · Activity IDs · Source · Decision IDs · Classification · Entry conditions · Composition · Component IDs · Content rules · Geometry · Data contract · Actions · Authorization · State model · Navigation · Interaction · Motion · Responsive · Recovery · Implementation mapping · Acceptance.

Classifications: KEEP / COPY / ADAPT / CORRECT / COMPLETE / CREATE / MERGE / REMOVE (§12.1).

---

## CES-SUR-OWNER-INVENTORY — Owner · Inventario (Productos / Insumos)

Surface ID: CES-SUR-OWNER-INVENTORY
POV: Owner
Capability IDs: inventory.read, inventory.operate, inventory.manage, orders.read
Activity IDs: consultar-existencias, gestionar-articulos, registrar-ingreso, contar-stock, gestionar-pedidos
Source: O src/surfaces/InventorySurface.tsx (I1–I44); O src/surfaces/FinanceSurface.tsx (F12–F16); R src/reception/surfaces/InventarioSurface.tsx; .pcs/design/ces-inventory.md §3.3
Decision IDs: L-05, L-15, REJ-01, REJ-02, REJ-04, CON-03, CON-06
Classification: ADAPT (composición de Owner recuperada; componentes sustituidos por canónicos F03/F04/F06/F07/F08/F10)
Entry conditions: Desde raíz Owner → Más → Inventario; o raíz directa /inventario. Rol OWNER o STAFF con grant inventory.read/manage/operate.
Composition:
  1. Header: título "Inventario", retorno, acciones contextuales (Registro mercadería, Historial, Ubicaciones, Recuentos, Pedidos)
  2. Selector segmentado de finalidad: Productos | Insumos (canónico F04, mode=tabs)
  3. Barra de búsqueda + filtros (estado, uso, ubicación)
  4. Sección "Requieren atención": filas de stock bajo/crítico con advertencia
  5. Sección "Otros artículos": listado de filas seleccionables
  6. Estado vacío contextual cuando no hay coincidencias
  7. Bottom navigation raíz (Agenda, Insumos, Más) — solo Staff; Owner usa navegación de Owner
Component IDs: SegmentedControl (F04), EntityRow / SelectionRow (F06), SectionHeader (F06), EmptyList (F06), StatusIndicator (F07), Amount (F07), Quantity (F07), Button (F02), IconButton (F02), BottomSheet/Dialog (F08), StockRow (F10)
Content rules: nombre, categoría, precio, existencias física/disponible/comprometida, criticidad, ubicación, propósito (venta/interno/mixto). Sin datos ficticios.
Geometry: móvil 390px columna única; desktop 1280px/1440px dos columnas (atención + listado); fila mínima 44–48 px táctil.
Data contract: InventorySnapshot (items, locations, positions, counts) desde /v1/inventory/*; lectura real, sin mocks.
Actions: seleccionar artículo → detalle; registrar mercadería; contar stock; ver historial; gestionar pedidos.
Authorization: inventory.read para consulta; inventory.operate para ingreso/conteo; inventory.manage para artículos/ubicación; server-side enforcement (H01/H04).
State model: loading, empty, normal, dense, error, pending (operación en curso), restricted (sin permiso).
Navigation: detalle de artículo → ArticleDetail; registro mercadería → ReceiptSheet; pedidos → OrdersWorkspace; retorno a raíz Owner.
Interaction: selección de fila con ChevronRight; segmento cambia finalidad sin recargar página; búsqueda conserva contexto.
Motion: transición de segmento sincronizada con valor (MOT-VIEW-001); sheet de entrada/salida (F08); reduced motion sin desplazamiento animado.
Responsive: 320/360/390/430 móvil columna única; 768 transición; 1280/1440 doble columna. Sin overflow horizontal.
Recovery: operación pendiente conservada en sessionStorage (H04); cierre de sheet con dirty pregunta descarte; fallback a reintentar.
Implementation mapping: apps/web/src/features/inventory/InventoryWorkspace.tsx (ROOT + ReceptionInventory); apps/web/src/app/(staff)/inventario/[...path]/page.tsx.
Acceptance: lista vacía/uno/muchos; textos extensos; importes largos; teclado; reduced motion; comparación visual vs prototipo Owner; lectura real de inventario.

---

## CES-SUR-BARBER-AGENDA — Barber · Agenda (jornada)

Surface ID: CES-SUR-BARBER-AGENDA
POV: Barber
Capability IDs: bookings.read, attendance.read, schedules.self.read
Activity IDs: consultar-jornada, ver-turno, proxima-reserva
Source: B src/barber/BarberApp.tsx (View Agenda); apps/web/src/features/agenda/AgendaWorkspace.tsx; .pcs/design/ces-inventory.md §4
Decision IDs: L-15, L-17, L-19, REJ-07, CON-08
Classification: ADAPT (agenda de Barber simplificada; componentes canónicos F04/F06/F07/F09)
Entry conditions: raíz Barber tras autenticación Staff; rol BARBER con bookings.read.
Composition:
  1. Header: identidad (avatar inicials + nombre), rol "Barbero", avisos (2 no leídos)
  2. Navegación temporal: día anterior / selector de fecha / día siguiente / hoy
  3. "PRÓXIMA RESERVA": cliente, servicio, duración, estado
  4. Listado de turnos del día: hora, cliente, servicio, profesional, estado (Atendida/Confirmada/Cancelada)
  5. Acción "Registrar atención presencial"
  6. Bottom navigation raíz: Agenda, Insumos, Más
Component IDs: DateStrip / DatePicker (F09), EntityRow / SelectionRow (F06), StatusIndicator (F07), Button (F02), IconButton (F02), BottomNavigation (F05)
Content rules: hora, cliente, servicio, profesional, duración, estado; reservas restantes; no datos internos de operación.
Geometry: móvil 390px lista de turnos; desktop 1280px/1440px vista semana/grilla opcional; fila mínima 44–48 px.
Data contract: lista de reservas del día desde API de agenda; lectura real.
Actions: tocar turno → detalle; registrar atención presencial; cambiar fecha; filtrar por profesional/estado.
Authorization: bookings.read para consulta; attendance.read para asistencia; server-side (H01/H03).
State model: loading, empty, normal, dense, error.
Navigation: detalle de turno → ReservationDetail; registro atención → AttendanceForm; retorno a agenda.
Interaction: fila de turno táctil; navegación temporal con flechas; selector de fecha.
Motion: transición de fecha sincronizada; fila pressed/focus; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: fecha seleccionada conservada al regresar (T01.07 continuidad); scroll preservado.
Implementation mapping: apps/web/src/features/agenda/AgendaWorkspace.tsx; B BarberApp Agenda view.
Acceptance: turno atendido sale de pendientes (L-17); estados Confirmada/Atendida/Cancelada; teclado; reduced motion; comparación visual vs prototipo Barber.

---

## CES-SUR-BARBER-ATTENDANCE-DETAIL — Barber · Detalle de turno

Surface ID: CES-SUR-BARBER-ATTENDANCE-DETAIL
POV: Barber
Capability IDs: attendance.read, attendance.register, inventory.consume
Activity IDs: ver-turno, registrar-atencion, registrar-consumo
Source: B BarberApp (ReservationDetail, AttendanceForm); R TurnoDetalle; .pcs/design/ces-inventory.md §4
Decision IDs: L-15, L-16, L-17, L-18, REJ-06, REJ-08, CON-07
Classification: ADAPT (detalle de turno con consumos contextuales; feedback de finalización)
Entry conditions: desde agenda Barber tocando un turno; rol BARBER.
Composition:
  1. Header: "Finalizar atención", retorno, contexto (cliente, servicio, profesional)
  2. Resumen de atención: cliente, servicio, profesional, hora, estado
  3. CONSUMOS: lista de insumos seleccionados con QuantityStepper (F03)
  4. EntitySelector para agregar insumos autorizados (F04)
  5. Acción principal: "Finalizar atención" (primaria)
  6. Feedback: pending / éxito / error / incierto (no éxito optimista)
Component IDs: QuantityStepper (F03), EntitySelector (F04), Button (F02), StatusIndicator (F07), Amount (F07), Dialog/BottomSheet (F08)
Content rules: insumo, cantidad, unidad, existencia disponible; no inferir consumos del turno (H04).
Geometry: móvil 390px formulario vertical; desktop 1280px/1440px panel lateral; acción principal ≥44px.
Data contract: atención desde /v1/attendance; insumos desde /v1/inventory; mutación de consumo con operationId.
Actions: agregar insumo; ajustar cantidad; finalizar atención; cancelar.
Authorization: attendance.register para registrar; inventory.consume para consumos; server-side (H03/H04).
State model: draft → review → processing → éxito confirmado / fallo probado / incierto; loading; disabled (sin insumos).
Navigation: retorno a agenda tras éxito; detalle de insumo; más opciones.
Interaction: QuantityStepper incrementa/reduce; selección de insumo; botón principal deshabilitado durante busy.
Motion: feedback inmediato (pressed/loading) sin éxito falso; animación de confirmación solo tras resultado verificado (L-16); reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: operación incierta permite consultar estado por operationId (no reintentar ciego); borrador conservado al cerrar sheet si dirty.
Implementation mapping: apps/web/src/features/attendance/; B BarberApp AttendanceForm.
Acceptance: consumo editable; cantidades límite; feedback pending/éxito/error/incierto; teclado; reduced motion; no éxito optimista; comparación visual vs prototipo Barber.

---

## CES-SUR-RECEPTION-CAJA — Reception · Caja (jornada económica)

Surface ID: CES-SUR-RECEPTION-CAJA
POV: Reception
Capability IDs: cash.open, cash.close, cash.read, sales.create, payments.read
Activity IDs: abrir-caja, registrar-egreso, registrar-ingreso, cerrar-caja, nueva-venta, checkout, historial
Source: R CajaSurface (AperturaCierre, GastoSheet, CierreSheet, CheckoutSheet, NuevaVentaSheet); apps/web/src/features/finance/ReceptionCash.tsx; .pcs/design/ces-inventory.md §7
Decision IDs: L-10, L-12, H3-03, H3-04, REJ-06, CON-07
Classification: ADAPT (caja contextual; acceso directo desde turno; sin inicio manual innecesario)
Entry conditions: desde raíz Reception → Caja; o desde turno → preparar cobro; rol RECEPCIONISTA con cash.* grants.
Composition:
  1. Header: estado de caja (abierta/cerrada), negocio, fecha
  2. Resumen jornada: saldo, movimientos, pendientes
  3. Acciones contextuales: Abrir caja, Gasto, Ingreso, Cierre, Nueva venta
  4. Historial de movimientos de la sesión
  5. Sheet de cobro (checkout) con medios de pago y revisión
Component IDs: StatusIndicator (F07), Amount (F07), Quantity (F07), Button (F02), IconButton (F02), BottomSheet/Dialog (F08), PaymentSummary (F10), PaymentMethodSelector (F10)
Content rules: importes confirmados/desconocidos/no configurados/vacíos (no todos como $0); medio de pago; operación; estado.
Geometry: móvil 390px columnas; desktop 1280px/1440px dos columnas (resumen + historial); acción ≥44px.
Data contract: sesiones de caja, movimientos, cobros desde /v1/cash/* y /v1/checkout/*; lectura y mutación reales.
Actions: abrir caja; egreso; ingreso; cerrar caja; nueva venta; checkout (pago mixto); historial.
Authorization: cash.open/close para sesión; sales.create para venta; server-side (H01/H05).
State model: abierta / cerrada / pendiente / error; loading; vacío; operación incierta.
Navigation: detalle de movimiento → CashDetail; retorno a agenda; detalle de turno.
Interaction: acción contextual desde fila; sheet de checkout anidado; foco retorna al disparador al cerrar.
Motion: apertura/cierre de sheet (F08); feedback de operación sin éxito optimista; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: operación con respuesta perdida se consulta por operationId (no duplicar); borrador de venta conservado; cierre de caja con diferencia cero validada.
Implementation mapping: apps/web/src/features/finance/ReceptionCash.tsx; apps/web/src/features/finance/CashDetail.tsx; R CajaSurface.
Acceptance: apertura/egreso/ingreso/cierre/venta/checkout; pago mixto; diferencia cero; operación incierta bloqueada; teclado; reduced motion; comparación visual vs prototipo Reception; mutación real comprobada independientemente.

---

## CES-SUR-RECEPTION-AGENDA — Reception · Agenda (jornada operativa)

Surface ID: CES-SUR-RECEPTION-AGENDA
POV: Reception
Capability IDs: bookings.read, bookings.create, attendance.read, clients.read
Activity IDs: nuevo-turno, llegar-cliente, atender, reprogramar, cancelar, ausente
Source: R AgendaSurface, TurnoDetalle, ReservaFlow, ClientePicker; apps/web/src/features/agenda/ReceptionAgenda.tsx; .pcs/design/ces-inventory.md §7
Decision IDs: H3-01, H3-02, H3-04, H3-07, FB-H2-01, FB-H2-02, REJ-05, CON-07
Classification: ADAPT (agenda de recepción con grupo de días, estados Presentes/Próximos/Finalizados)
Entry conditions: raíz Reception → Agenda; rol RECEPCIONISTA.
Composition:
  1. Header: "Hoy" + fecha; acción "Nuevo turno"
  2. Grupo de días de la jornada (lunes–domingo) con estado (Presentes/Próximos/Finalizados)
  3. Listado de turnos: hora, cliente, servicio, profesional, estado, llegado
  4. Filtros: profesional, estado, búsqueda
  5. Selector de fecha
Component IDs: DateStrip / DatePicker (F09), EntityRow / SelectionRow (F06), StatusIndicator (F07), Button (F02), IconButton (F02), SegmentedControl (F04), Dialog (F08)
Content rules: hora, cliente, servicio, profesional, estado, llegó; no datos internos de operación.
Geometry: móvil 390px lista; desktop 1280px/1440px vista semana; fila mínima 44–48px.
Data contract: reservas del día desde API de agenda; lectura real.
Actions: nuevo turno; detalle de turno; marcar llegada; reprogramar; cancelar; ausente.
Authorization: bookings.create para nuevo turno; bookings.arrival/bookings.self.arrival para registrar llegada (no attendance.read); bookings.read para consulta; attendance.register para registrar atención; server-side (H01/H03).
State model: loading, empty, normal, dense, error.
Navigation: detalle de turno → TurnoDetalle; nuevo turno → ReservaFlow; retorno a agenda.
Interaction: fila de turno táctil; grupo de días cambia vista; selector de fecha.
Motion: transición de fecha/grupo sincronizada; fila pressed/focus; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: fecha seleccionada conservada; filtro preservado al volver; scroll no se reinicia.
Implementation mapping: apps/web/src/features/agenda/ReceptionAgenda.tsx; apps/web/src/features/agenda/ReceptionReservationDetail.tsx; R AgendaSurface.
Acceptance: turno llegado/por llegar/finalizado/cancelado; nuevo turno desde cliente existente o nuevo; teclado; reduced motion; comparación visual vs prototipo Reception.

---

## CES-SUR-RECEPTION-NUEVO-TURNO — Reception · Nuevo turno (reserva guiada)

Surface ID: CES-SUR-RECEPTION-NUEVO-TURNO
POV: Reception
Capability IDs: bookings.create, clients.read, clients.manage
Activity IDs: crear-reserva, identificar-cliente, seleccionar-servicio, seleccionar-profesional, seleccionar-horario, revisar-reserva
Source: R ReservaFlow, ClientePicker; BookingDirect (revisión editable compartida Client/Staff); .pcs/design/ces-inventory.md §7; H3-02
Decision IDs: L-08, L-11, H3-02, REJ-03, REJ-06
Classification: ADAPT (reserva guiada por pasos; revisión editable; cliente contextual)
Entry conditions: desde agenda Reception "Nuevo turno"; desde ficha cliente; rol RECEPCIONISTA.
Composition:
  1. Header: "Nuevo turno", retorno, cerrar
  2. Paso actual indicado (servicio → profesional → fecha/hora → cliente → revisión)
  3. Selección de servicios (múltiple, BookingChoice)
  4. Selección de profesional (BookingChoice, "Cualquier profesional")
  5. Selector de fecha y horario (DatePicker + slots)
  6. Identificación de cliente (buscar ficha o contacto nuevo)
  7. Revisión previa a confirmar (BookingReviewRow, editar por paso)
  8. Acción de confirmación (primaria, deshabilitada si incompleto)
Component IDs: SegmentedControl (F04, modo pasos), DatePicker (F09), EntitySelector (F04), TextInput/PhoneInput (F03), Button (F02), Dialog (F08)
Content rules: servicio, profesional, fecha, hora, cliente, contacto; no pedir dos veces lo conocido (deep link conserva selección).
Geometry: móvil 390px sheet/página completa; desktop 1280px/1440px panel lateral; paso principal ≥44px.
Data contract: reserva desde /v1/bookings; servicios y profesionales desde catálogo real; cliente desde /v1/clients.
Actions: seleccionar servicio; seleccionar profesional; elegir fecha/hora; identificar cliente; revisar; confirmar; editar paso; cancelar.
Authorization: bookings.create; clients.read/manage; server-side (H01/H03).
State model: draft → review → processing → éxito confirmado / fallo probado / incierto; loading; disabled.
Navigation: paso a paso con URL cuando convenga; retorno a agenda tras confirmar; deep link conserva selección.
Interaction: avance de paso solo con Enter/click explícito (no por focus); revisión editable por paso; confirmación deshabilitada si incompleto.
Motion: transición de paso sincronizada; feedback inmediato; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: borrador en sessionStorage; operación incierta consultada por operationId; no reintentar ciego; cierre de sheet con dirty pregunta descarte.
Implementation mapping: apps/web/src/features/booking/BookingDirect.tsx; apps/web/src/features/agenda/AgendaWorkspace.tsx (modal de creación); R ReservaFlow/ClientePicker.
Acceptance: servicio/profesional/fecha/hora/cliente; revisión editable; confirmación deshabilitada si incompleto; operación incierta; teclado; reduced motion; comparación visual vs prototipo Reception/Client.

---

## CES-SUR-CLIENT-STOREFRONT — Client · Descubrimiento y reserva (portada comercial)

Surface ID: CES-SUR-CLIENT-STOREFRONT
POV: Client
Capability IDs: public.read, bookings.create (invitado/registrado)
Activity IDs: descubrir-negocio, ver-servicios, ver-profesionales, reservar-turno, ver-productos, ver-cursos
Source: C ClientApp (home, booking-flow, products, courses); apps/web/src/features/public-store/Storefront.tsx; .pcs/design/ces-inventory.md §6; L-06, L-19
Decision IDs: L-06, L-19, REJ-02, REJ-10, HIST-02, HIST-03
Classification: ADAPT (portada editorial Client; componentes canónicos F12 compartidos con Staff)
Entry conditions: acceso público `/` o `/?tienda=1&businessId=...`; sin cuenta obligatoria.
Composition:
  1. Header: palabra de marca "AgendaTuTurno", acceso staff independiente
  2. Hero de portada: negocio, ubicación, tagline, botón "Reservar turno" o cerrado
  3. Cambiar barbería (si directorio múltiple)
  4. Sección Servicios (desglose con profesionales que lo realizan)
  5. Sección Quién te atiende (tarjetas de profesional con servicios elegibles)
  6. Sección Productos (vista previa, 3 primeros)
  7. Sección Cursos (descubrimiento, discovery-only, sin matrícula)
  8. Footer: buscar reserva de invitado, ingresar a cuenta
Component IDs: CommercialHero (F12), ServicePreview (F12), ProfessionalPreview (F12), ProductPreview (F12), CoursePreview (F12), Button (F02), Link, EmptyState (F02)
Content rules: nombre, tagline, ubicación, servicios, profesionales, productos, cursos; no inventar datos comerciales reales; fallbacks honestos sin datos ficticios.
Geometry: móvil 390px columna única; desktop 1280px/1440px hero lado a lado + secciones en grid; target táctil 44–48px.
Data contract: negocio, servicios, profesionales, productos, cursos desde APIs públicas reales; lectura sin autenticación obligatoria.
Actions: reservar turno; ver catálogo productos; ver cursos; cambiar barbería; buscar reserva invitado; ingresar cuenta.
Authorization: público para lectura; bookings.create para reserva (invitado o autenticado); server-side (H01/H03).
State model: loading, empty, error, normal.
Navigation: servicio → detail; profesional → detail; producto → detail; curso → discovery; reserva → flujo de reserva; cuenta → login/registro.
Interaction: enlace de servicio/profesional conserva contexto de selección; botón reservar principal.
Motion: transición de página nativa Next.js; reduced motion respeta preferencia; sin animación artificial de entrada.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: selección de servicio/profesional conservada en URL (deep link); error de carga con reintentar.
Implementation mapping: apps/web/src/features/public-store/Storefront.tsx; apps/web/src/features/public-store/CommercialComponents.tsx; C ClientApp home.
Acceptance: portada carga servicios/productos/cursos reales; reserva habilitada si bookingOpen; estados vacío/error; teclado; reduced motion; comparación visual vs prototipo Client; no matrícula/cobro académico (H07 DISCOVERY_ONLY).

---

## CES-SUR-CLIENT-RESERVA — Client · Flujo de reserva (etapas guiadas)

Surface ID: CES-SUR-CLIENT-RESERVA
POV: Client
Capability IDs: public.read, bookings.create
Activity IDs: reservar-turno, revisar-reserva, confirmar-reserva
Source: C BookingFlowScreen, BookingResultScreen; BookingFlow (cinco decisiones); .pcs/design/ces-inventory.md §6; L-08
Decision IDs: L-08, REJ-03
Classification: ADAPT (reserva guiada por etapas; continuidad de selección)
Entry conditions: desde storefront (servicio/profesional/fecha); desde `/reservar`; público.
Composition:
  1. Encabezado: etapa actual (servicio → profesional → fecha/hora → productos → revisión)
  2. Selección de servicio y profesional (conservar del deep link si viene)
  3. Selector de fecha y horario disponible
  4. Intención de productos (opcional, no venta ni stock)
  5. Revisión previa a confirmar (edición por etapa)
  6. Confirmación de reserva (resultado, no éxito optimista)
Component IDs: SegmentedControl (F04, modo pasos), DatePicker (F09), Slot/TimeSlot (F09), EntitySelector (F04), QuantityStepper (F03, intención productos), Button (F02), Dialog (F08)
Content rules: servicio, profesional, fecha, hora, productos intención, contacto; no pedir dos veces lo conocido.
Geometry: móvil 390px etapas; desktop 1280px/1440px panel lateral; acción principal ≥44px.
Data contract: reserva desde API pública /v1/public/*; quote y confirmGuest; operación con operationId.
Actions: seleccionar servicio; seleccionar profesional; elegir fecha/hora; intención productos; revisar; confirmar; editar etapa.
Authorization: público; bookings.create para invitado/registrado; server-side (H01/H03).
State model: draft → review → processing → éxito confirmado / fallo probado / incierto; loading; disabled.
Navigation: etapa a etapa con URL; confirmación → gestión de reserva; error incierto → consultar estado antes de reenviar.
Interaction: avance explícito; revisión editable; confirmación deshabilitada si incompleto; no reintentar ciego tras respuesta perdida.
Motion: transición de etapa sincronizada; feedback inmediato; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: operación incierta permite consultar estado por operationId (reenviar mismo intento, no segunda identidad); borrador conservado.
Implementation mapping: apps/web/src/features/public-store/BookingFlow.tsx; apps/web/src/features/booking/BookingDirect.tsx; C BookingFlowScreen.
Acceptance: etapas guiadas; continuidad de selección; confirmación con resultado real; operación incierta; teclado; reduced motion; comparación visual vs prototipo Client.

---

## Notas de cobertura y vacíos

- Los contratos anteriores cubren las superficies representativas de T01.09 (Owner Inventario, Barber Agenda/detalle, Reception Caja/Agenda/Nuevo turno, Client Storefront/Reserva).
- Las superficies internas restantes de cada POV (Owner Resumen/Equipo/Servicios/Finanzas/Pedidos/Cursos/Clientes/Configuración; Barber Insumos/Atención/Inventario/Actividad/Horarios/Ausencias/Economía/Más; Reception Detalle/Reprogramación/Walk-in/Llegadas/Atención/Cobro/Ventas/Clientes/Pedidos/Inventario/Perfil; Client Servicios/Profesionales/Reserva/Ticket/Confirmación/Gestión privada/Productos/Cursos/Mis cosas/Cuenta) siguen el mismo formato y deben completarse antes de G01. Véase .pcs/design/ces-inventory.md para el inventario fuente.
- Cada contrato referencia decision IDs de .pcs/design/ces-reconciliation.md y rejected patterns REJ-01…REJ-13; la verificación futura usa consumidor real + comparación pertinente, no captura aislada.
- La implementación completa de estas composiciones queda para Campaña 02; T01.08 solo especifica los contratos (CES-DEC-09).
