# CES — Contratos Reception Caja (T01.08 · CES-D11 complementario)

Fecha: 2026-12-08. Formato igual a ces-surface-contracts.md.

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
  1. Header: estado de caja (abierta/cerrada), negocio, fecha.
  2. Resumen jornada: saldo, movimientos, pendientes.
  3. Acciones contextuales: Abrir caja, Gasto, Ingreso, Cierre, Nueva venta.
  4. Historial de movimientos de la sesión.
  5. Sheet de cobro (checkout) con medios de pago y revisión.
Component IDs: StatusIndicator (F07), Amount (F07), Quantity (F07), Button (F02), IconButton (F02), BottomSheet/Dialog (F08), PaymentSummary (F10), PaymentMethodSelector (F10).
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
