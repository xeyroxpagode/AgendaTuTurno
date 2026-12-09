# CES — Contratos Owner Finanzas (T01.08 · CES-D11 complementario)

Fecha: 2026-12-08. Formato por contrato: Surface ID · POV · Capability IDs · Activity IDs · Source · Decision IDs · Classification · Entry conditions · Composition · Component IDs · Content rules · Geometry · Data contract · Actions · Authorization · State model · Navigation · Interaction · Motion · Responsive · Recovery · Implementation mapping · Acceptance.

Classifications: KEEP / COPY / ADAPT / CORRECT / COMPLETE / CREATE / MERGE / REMOVE.

---

## CES-SUR-OWNER-FIN-SUMMARY — Owner · Finanzas Resumen (F01)

Surface ID: CES-SUR-OWNER-FIN-SUMMARY
POV: Owner
Capability IDs: cash.read, sales.read, obligations.read, attendance.read
Activity IDs: consultar-resumen, ver-cobrado, ver-pendiente, ver-estado-caja
Source: O src/surfaces/FinanceSurface.tsx (SummaryRoot, F01–F03); .pcs/design/ces-inventory.md §3.2
Decision IDs: L-02, L-05, REJ-01, REJ-04, CON-03, CON-06
Classification: ADAPT (composición Owner recuperada; componentes sustituidos por canónicos F07/F02/F04)
Entry conditions: raíz Owner → Finanzas; rol OWNER o STAFF con grants cash.read/sales.read/obligations.read.
Composition:
  1. Header: título "Finanzas", acción "Acciones financieras".
  2. Selector segmentado de período: Hoy | Ayer | Semana | Mes (F04, modo segmented).
  3. Tarjeta métrica "Cobrado" con importe y estado.
  4. Métricas "Vendido" y "Por cobrar".
  5. Estado operativo: Caja principal, Por cobrar, Por pagar, Cobros por medio.
  6. Atención requerida: lista de llamadas a acción.
Component IDs: SegmentedControl (F04), StatusIndicator (F07), Amount (F07), Button (F02), IconButton (F02), EmptyList (F06).
Content rules: importes confirmados / desconocidos / no configurados / vacíos (no todos como $0); sin datos ficticios.
Geometry: móvil 390px columna única; desktop 1280px/1440px dos columnas; fila métrica mínima 44–48px táctil.
Data contract: cash summary, sales summary, obligations desde /v1/cash/*, /v1/sales/*, /v1/obligations/*; lectura real.
Actions: ver período (F04), ver movimientos (F02), ver pendientes (F03), nueva acción financiera (F05).
Authorization: cash.read/sales.read/obligations.read para consulta; server-side (H01/H05).
State model: loading, empty, normal, dense, error.
Navigation: acción financiera → Sheet acciones (F05); detalle de métrica → workbench correspondiente.
Interaction: segmento cambia período sin recargar página; fila táctil con ChevronRight.
Motion: transición de segmento sincronizada con valor (MOT-VIEW-001); reduced motion sin desplazamiento animado.
Responsive: 320/360/390/430 móvil columna única; 768 transición; 1280/1440 doble columna.
Recovery: período conservado al regresar; error de carga con reintentar.
Implementation mapping: apps/web/src/features/finance/FinanceWorkspace.tsx (FinanceView CAJA/VENTAS/COBRO/…); O FinanceSurface SummaryRoot.
Acceptance: vacío/uno/muchos; importes largos; teclado; reduced motion; comparación visual vs prototipo Owner.

---

## CES-SUR-OWNER-FIN-MOVEMENTS — Owner · Movimientos (F02)

Surface ID: CES-SUR-OWNER-FIN-MOVEMENTS
POV: Owner
Capability IDs: cash.read, sales.read
Activity IDs: consultar-movimientos, filtrar-movimientos, buscar-movimientos
Source: O src/surfaces/FinanceSurface.tsx (MovementsRoot, F02/F06/F07); .pcs/design/ces-inventory.md §3.2
Decision IDs: L-02, REJ-02, REJ-04
Classification: ADAPT (lista de movimientos con filtros y búsqueda)
Entry conditions: desde resumen Finanzas "Movimientos" o acción "Movimientos"; rol OWNER/STAFF con cash.read/sales.read.
Composition:
  1. Toolbar: búsqueda, filtros, nueva acción financiera.
  2. Filtro por tipo de movimiento: Ingresos | Gastos | Retiros (toggle múltiple).
  3. Lista de movimientos: icono, concepto, fecha/hora, contraparte/medio, importe, estado.
  4. Estado vacío cuando no hay movimientos o sin coincidencias.
Component IDs: Button (F02), IconButton (F02), TextInput/SearchInput (F03), FilterControl (F04), EntityRow (F06), Amount (F07), StatusIndicator (F07), EmptyList (F06).
Content rules: concepto, fecha, medio, importe con signo, estado; sin datos de operación interna.
Geometry: móvil 390px lista; desktop 1280px/1440px tabla de dos columnas; fila mínima 44–48px.
Data contract: movimientos desde /v1/cash/* y /v1/sales/*; lectura real, paginada.
Actions: buscar; filtrar por tipo; nuevo movimiento (F05/F17/F35); detalle de movimiento (F08).
Authorization: cash.read/sales.read; server-side (H01/H05).
State model: loading, empty, normal, dense, error.
Navigation: detalle movimiento → MovementDetail (F08); nueva acción → Sheet acciones.
Interaction: fila táctil; filtro tipo cambia sin recarga; búsqueda conserva contexto.
Motion: transición de filtro; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: filtros conservados al regresar; búsqueda vacía muestra mensaje contextual.
Implementation mapping: apps/web/src/features/finance/FinanceWorkspace.tsx (FinanceView MOVIMIENTOS); O MovementsRoot.
Acceptance: vacío/uno/muchos; textos extensos; teclado; reduced motion; comparación visual vs prototipo Owner.

---

## CES-SUR-OWNER-FIN-PENDING — Owner · Pendientes (F03)

Surface ID: CES-SUR-OWNER-FIN-PENDING
POV: Owner
Capability IDs: obligations.read, sales.read
Activity IDs: consultar-pendientes, filtrar-obligaciones, ver-vencimientos
Source: O src/surfaces/FinanceSurface.tsx (PendingRoot, F03/F24/F25/F61); .pcs/design/ces-inventory.md §3.2
Decision IDs: L-02, REJ-02
Classification: ADAPT (obligaciones activas por cobrar y por pagar)
Entry conditions: desde resumen Finanzas "Pendientes"; rol OWNER/STAFF con obligations.read.
Composition:
  1. Cabecera: obligaciones activas y contador.
  2. Filtro: dirección (cobrar/pagar), origen, situación, vencimiento, orden.
  3. Lista "Por cobrar": contraparte, origen, vencimiento, importe, estado.
  4. Lista "Por pagar": contraparte, origen, vencimiento, importe, estado.
  5. Acción "Ver vencimientos y programadas".
Component IDs: FilterControl (F04), EntityRow (F06), Amount (F07), StatusIndicator (F07), Button (F02).
Content rules: importe conocido / a confirmar; estado de obligación; vencimiento.
Geometry: móvil 390px lista; desktop 1280px/1440px dos columnas (cobrar/pagar); fila mínima 44–48px.
Data contract: obligaciones desde /v1/obligations/*; lectura real.
Actions: filtrar; ver detalle obligación (F25); ver vencimientos (F61).
Authorization: obligations.read; server-side (H01/H05).
State model: loading, empty, normal, dense, error.
Navigation: detalle obligación → ObligationDetail (F25); vencimientos → ObligationsVencidas (F61).
Interaction: fila táctil; filtro cambia sin recarga.
Motion: transición de filtro; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: filtros conservados al regresar; estado "A confirmar" para importes desconocidos.
Implementation mapping: apps/web/src/features/finance/FinanceWorkspace.tsx (FinanceView OBLIGACIONES); O PendingRoot/PendingFilterWorkbench.
Acceptance: cobrar/pagar; importes conocidos y desconocidos; teclado; reduced motion; comparación visual vs prototipo Owner.

---

## CES-SUR-OWNER-FIN-PERIOD — Owner · Período (F04)

Surface ID: CES-SUR-OWNER-FIN-PERIOD
POV: Owner
Capability IDs: cash.read, sales.read, obligations.read
Activity IDs: seleccionar-período, personalizar-fechas
Source: O src/surfaces/FinanceSurface.tsx (PeriodSurface, F04); .pcs/design/ces-inventory.md §3.2
Decision IDs: L-02, REJ-04
Classification: ADAPT (selector de período con fechas personalizadas)
Entry conditions: desde resumen Finanzas selector de período; rol OWNER/STAFF con lectura financiera.
Composition:
  1. Intro: "El período modifica lecturas y conserva el contexto al regresar."
  2. Selector segmentado: Hoy | Ayer | Semana | Mes.
  3. Acción "Personalizado" → inputs Desde/Hasta.
  4. Error si Desde > Hasta.
  5. Acción "Aplicar período" (primaria).
Component IDs: SegmentedControl (F04, modo segmented), DateInput (F03), Button (F02), FormFeedback (F03).
Content rules: Desde ≤ Hasta; formato fecha ISO.
Geometry: móvil 390px formulario vertical; desktop 1280px/1440px panel lateral; acción principal ≥44px.
Data contract: período desde contexto de lectura financiera; no persiste sin aplicar.
Actions: elegir preset; personalizar fechas; aplicar; restablecer.
Authorization: lectura financiera según rol; server-side (H01/H05).
State model: normal, error (Desde > Hasta), pending (aplicando).
Navigation: volver al resumen con período aplicado.
Interaction: avance de paso solo por Enter/click explícito; no por focus.
Motion: transición de segmento sincronizada; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: borrador de fechas conservado al cerrar sin aplicar (dirty).
Implementation mapping: apps/web/src/features/finance/FinanceWorkspace.tsx; O PeriodSurface.
Acceptance: preset y personalizado; error Desde > Hasta; teclado; reduced motion; comparación visual vs prototipo Owner.
