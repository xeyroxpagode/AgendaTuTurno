# CES — Contratos Owner Equipo Acuerdos/Liquidaciones (T01.08 · CES-D11 complementario)

Fecha: 2026-12-08. Formato igual a ces-surface-contracts.md.

---

## CES-SUR-OWNER-PERSONAL-AGREEMENT — Owner · Equipo Acuerdos (agreement/agreement-edit/agreement-review/agreements-history)

Surface ID: CES-SUR-OWNER-PERSONAL-AGREEMENT
POV: Owner
Capability IDs: economy.settlement.read, economy.self.read
Activity IDs: ver-acuerdos, crear-acuerdo, editar-acuerdo, revisar-acuerdo, historial-acuerdos
Source: O src/surfaces/personal/PersonalSurface.tsx (agreement/edit/review/history); .pcs/design/ces-inventory.md §3.5
Decision IDs: L-05, CON-08
Classification: ADAPT (acuerdos de comisión/liquidación)
Entry conditions: desde perfil "Economía" o "Acuerdos"; rol OWNER o STAFF propio.
Composition:
  1. Header: "Acuerdos", retorno, crear acuerdo.
  2. Lista de activos: tipo, porcentaje/frecuencia, cobro, estado.
  3. Detalle de acuerdo.
  4. Historial de acuerdos.
  5. Crear/editar: tipo, monto/porcentaje, frecuencia, colección.
Component IDs: EntityRow (F06), Amount (F07), StatusIndicator (F07), Button (F02), TextInput (F03), SelectField (F03), Dialog (F08).
Content rules: tipo (comisión), monto o porcentaje, frecuencia (semanal/mensual), colección (barbería/profesional), estado.
Geometry: móvil 390px lista/formulario; desktop 1280px/1440px panel lateral.
Data contract: acuerdos desde /v1/economy/*; lectura/mutación real.
Actions: ver lista; crear/editar; revisar; historial; cancelar.
Authorization: economy.settlement.read/economy.self.read; server-side (H01/H08).
State model: loading, empty, normal, draft, error.
Navigation: editar → formulario; historial → lista; volver a economía.
Interaction: formulario estándar; validación antes de guardar.
Motion: feedback inmediato; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: borrador de acuerdo conservado al cerrar si dirty.
Implementation mapping: apps/web/src/features/economy/EconomyWorkspace.tsx y SelfEconomyWorkspace.tsx; O PersonalSurface agreement.
Acceptance: tipo/monto/porcentaje; frecuencia; estado; teclado; reduced motion; comparación visual vs prototipo Owner.

---

## CES-SUR-OWNER-PERSONAL-SETTLEMENTS — Owner · Equipo Liquidaciones (settlements/settlement/operations)

Surface ID: CES-SUR-OWNER-PERSONAL-SETTLEMENTS
POV: Owner
Capability IDs: economy.settlement.read, economy.self.read
Activity IDs: ver-liquidaciones, ver-operaciones, ver-pago
Source: O src/surfaces/personal/PersonalSurface.tsx (settlements/settlement/operations/payment); .pcs/design/ces-inventory.md §3.5
Decision IDs: L-05, CON-08
Classification: ADAPT (liquidaciones, operaciones y pagos propios)
Entry conditions: desde perfil "Economía"; rol OWNER o STAFF propio.
Composition:
  1. Header: "Liquidaciones" o "Operaciones", retorno.
  2. Lista de liquidaciones: período, importe, estado.
  3. Detalle de liquidación: desglose de conceptos.
  4. Lista de operaciones: tipo, importe, fecha.
  5. Pago: medio, importe, estado.
Component IDs: EntityRow (F06), Amount (F07), StatusIndicator (F07), Button (F02), Dialog (F08).
Content rules: período, importe, concepto, estado; economía propia no global.
Geometry: móvil 390px lista; desktop 1280px/1440px tabla de dos columnas.
Data contract: liquidaciones desde /v1/economy/*; operaciones desde /v1/cash/*; lectura real.
Actions: ver lista; ver detalle; ver pago; volver a economía.
Authorization: economy.settlement.read/economy.self.read; server-side (H01/H08).
State model: loading, empty, normal, error.
Navigation: detalle liquidación → desglose; volver a economía.
Interaction: fila táctil; drill-down.
Motion: transición de detalle; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: error de carga con reintentar.
Implementation mapping: apps/web/src/features/economy/EconomyWorkspace.tsx y SelfEconomyWorkspace.tsx; O PersonalSurface settlements/operations/payment.
Acceptance: lista vacía/uno/muchos; desglose; economía propia; teclado; reduced motion; comparación visual vs prototipo Owner.
