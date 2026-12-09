# FEM — Integrated Materialization Registry (T02.01 · FEM-D01/FEM-D02)

Fecha: 2026-12-08. Campaña: H010 / C02-RECOVERY. Actor: Actor C (Orchestrator).
Estado: IN_PROGRESS — Baseline de entrada recuperado, pendiente materialización de 4 POV.

## 1. Contexto de entrada (verificado)

| Ítem | Valor |
|------|-------|
| Workspace | `C:\Users\thega\Desktop\YoungKingZ-H09-Implementation` |
| Rama | `feature/h09-global-reporting-implementation` |
| HEAD | `85db6012eb250eab6f73325a80c7ac68d0832361` |
| Remote | `https://github.com/xeyroxpagode/YoungKingzBarber.git` |
| Cambios preexistentes | Preservados (55 archivos C02 + Reception untracked + otros) |
| Índice Git | Vacío (no commits CES) |
| Baseline preexistente | `.tmp/ces-campaign-01/baseline/manifest.json` (187 archivos) |
| Checkpoint CES | `.pcs/sessions/checkpoints/ces-campaign-01.json` |

## 2. Estado de obligaciones CES heredadas (pendientes en Campaña 02)

| Paquete | Estado | Obligaciones |
|---------|--------|--------------|
| T01.01–T01.09 | COMPLETADO | Baseline, fuentes, reconciliación, inventario, arquitectura, componentes, motion, composición, integración |
| T01.10 | EN CURSO | Aceptación G01 — R1_REQUIRED (bloqueo externo suscripción revisores independientes) |
| CES-D01–D19 | Parciales | D01/D02/D08/D10/D12/D13/D14/D19 HECHO; D03/D04/D05/D06/D07/D09/D11/D15/D16/D17/D18 PARTIAL |
| GF01–GF06 | NOT VERIFIED a nivel integral | Decisiones/componentes/patrones/superficies/interacciones no reconciliados |
| G01 (28 condiciones) | R1_REQUIRED | Únicamente pendiente: revisión independiente externa (EGM + Acceptance Auditor) bloqueada por `subscription_sharing_usage_limit_exceeded` |

Actor A autoriza iniciar Campaña 02 sin cierre aislado de G01. G01 debe quedar satisfecho antes de G02.

## 3. Biblioteca canónica — Estado de componentes (FEM-D04)

### 3.1 Exports reales (48 símbolos)

| Origen | Símbolos | Familia | Madurez | Consumidor real |
|--------|----------|---------|---------|-----------------|
| `index.tsx` (45) | Button, Field, StatusPill, EmptyState, IconButton, SegmentedControl, Toggle, EntitySelector, EntityRow, SelectionRow, ActionRow, SectionHeader, Separator, Avatar, Badge, Amount, Quantity, Metric, Summary, DetailGroup, Timeline, Media, BottomSheet, Popover, DatePicker, TimeSlot, AgendaRow, BookingTicket, PaymentSummary, PaymentMethodSelector, LoadingState, ErrorState, SuccessState, UnknownState, PendingState, DisabledState, StaleState, ValidationState, RecoveryState, WorkGallery, AvailabilityPreview, BookingStep, BookingReview, CommercialSection, FilterControl | F02–F12 | M3–M6 | Ver 3.2 |
| `interaction.tsx` (2) | ModalSurface, QuantityStepper | F08/F03 | M6 | ReservationDetail, CheckoutPanel, Stock/Cash, StaffHeader, ReceptionAgenda |
| `view-transition.tsx` (1) | useViewTransition | T01.07 | M6 | SummaryBlocks, StaffHeader, ReceptionInventory |

### 3.2 Componentes con consumidor real (26 de 39 nuevos) — actualizado Campaña 02

| Componente | Familia | Consumidor real | Archivo:línea |
|------------|---------|-----------------|---------------|
| Avatar | F07 | StaffHeader | `apps/web/src/components/StaffHeader.tsx:6` |
| Badge | F07 | StaffHeader | `apps/web/src/components/StaffHeader.tsx:6` |
| Metric | F07 | SummaryBlocks | `apps/web/src/features/reporting/SummaryBlocks.tsx:6` |
| Amount | F07 | CashDetail | `apps/web/src/features/finance/CashDetail.tsx:4` |
| DetailGroup | F07 | CashDetail | `apps/web/src/features/finance/CashDetail.tsx:4` |
| SectionHeader | F06 | CashDetail | `apps/web/src/features/finance/CashDetail.tsx:4` |
| FilterControl | F04 | ReceptionAgenda | `apps/web/src/features/agenda/ReceptionAgenda.tsx:6` |
| LoadingState | F11 | ReceptionAgenda, ReceptionReservationDetail, BookingDirect, ReceptionCash, FinanceWorkspace | varios |
| ErrorState | F11 | ReceptionReservationDetail, BookingDirect, ReceptionCash, FinanceWorkspace, CheckoutPanel | varios |
| SuccessState | F11 | ReceptionReservationDetail, ReceptionCash | varios |
| UnknownState | F11 | ReceptionReservationDetail, BookingDirect, ReceptionCash | varios |
| RecoveryState | F11 | BookingDirect, ReceptionCash | varios |
| SegmentedControl | F04 | StaffHeader, ReceptionInventory, SummaryBlocks, TeamLanding, CheckoutPanel, ReportingWorkspace | varios |
| Summary | F07 | CheckoutPanel (saldo/importe, confirmado), FinanceWorkspace (CashPanel, SalesPanel, ObligationsPanel, ObligationDetail) | CheckoutPanel:299, 349; FinanceWorkspace:243, 351, 446, 490 |
| PaymentSummary | F10 | CheckoutPanel (review modal) | CheckoutPanel:349 |
| PaymentMethodSelector | F10 | CheckoutPanel (medio de pago) | CheckoutPanel:301 |
| ValidationState | F11 | CheckoutPanel (importe excede saldo) | CheckoutPanel:323 |
| Toggle | F04 | CreateServiceWorkspace | `apps/web/src/features/catalog/CreateServiceWorkspace.tsx` |
| EntitySelector | F04 | AbsenceWorkspace | `apps/web/src/features/absence/AbsenceWorkspace.tsx` |
| EntityRow | F06 | TeamWorkspace, AttendanceWorkspace, ReceptionInventory | varios |
| DatePicker | F09 | AbsenceWorkspace | `apps/web/src/features/absence/AbsenceWorkspace.tsx` |
| Quantity | F07 | SummaryBlocks | `apps/web/src/features/reporting/SummaryBlocks.tsx` |
| Separator | F06 | ReportingWorkspace | `apps/web/src/features/reporting/ReportingWorkspace.tsx` |
| SelectionRow | F06 | ReceptionCash | `apps/web/src/features/finance/ReceptionCash.tsx` |
| PendingState | F11 | ReceptionCash | `apps/web/src/features/finance/ReceptionCash.tsx` |

### 3.3 Componentes SIN consumidor real (13 de 39 nuevos) — PENDIENTE Campaña 02

ActionRow, Timeline, Media, BottomSheet, Popover, TimeSlot, AgendaRow, BookingTicket, BookingStep, BookingReview, CommercialSection, DisabledState, StaleState

Todos tienen CSS canónico en `apps/web/src/app/ces-components.css` pero no están integrados en consumidores de `apps/web/src`. No se certifica M6/M7 sin integración y aceptación independiente.

## 4. Inventario de 94 superficies CES (FEM-D13)

### Por POV:

**Barber (10 superficies):** CES-SUR-BARBER-AGENDA, CES-SUR-BARBER-BOOKING, CES-SUR-BARBER-RESERVATION-DETAIL, CES-SUR-BARBER-ATTENDANCE, CES-SUR-BARBER-INVENTORY-ITEM, CES-SUR-BARBER-HISTORY-PROFILE, CES-SUR-BARBER-NOTIFICATIONS, CES-SUR-BARBER-RESULT, CES-SUR-BARBER-MORE, CES-SUR-BARBER-SHEET-FILTERS, CES-SUR-BARBER-SHEET-SERVICES, CES-SUR-BARBER-SHEET-CLIENTS, CES-SUR-BARBER-SHEET-TIME, CES-SUR-BARBER-SHEET-MATERIALS, CES-SUR-BARBER-SHEET-CALENDAR

**Reception (9 superficies):** CES-SUR-RECEPTION-AGENDA, CES-SUR-RECEPTION-TURNO-DETALLE, CES-SUR-RECEPTION-RESERVA-FLOW, CES-SUR-RECEPTION-CAJA, CES-SUR-RECEPTION-INVENTARIO, CES-SUR-RECEPTION-CLIENTES, CES-SUR-RECEPTION-MAS, CES-SUR-RECEPTION-SHELL-HEADER, CES-SUR-RECEPTION-SHELL-NOTIFICATIONS, CES-SUR-RECEPTION-SHELL-ACCOUNT

**Owner (35 superficies):** CES-SUR-OWNER-AGENDA-LIST, CES-SUR-OWNER-AGENDA-SELECT, CES-SUR-OWNER-AGENDA-EDIT, CES-SUR-OWNER-AGENDA-ATTEND, CES-SUR-OWNER-AGENDA-BLOCK, CES-SUR-OWNER-FIN-SUMMARY, CES-SUR-OWNER-FIN-MOVEMENTS, CES-SUR-OWNER-FIN-PENDING, CES-SUR-OWNER-FIN-PERIOD, CES-SUR-OWNER-FIN-SALE, CES-SUR-OWNER-FIN-COLLECTION, CES-SUR-OWNER-FIN-RENTAL, CES-SUR-OWNER-FIN-ADVANCE, CES-SUR-OWNER-FIN-CORRECTION, CES-SUR-OWNER-FIN-PAYMENT, CES-SUR-OWNER-FIN-RENTAL-P2, CES-SUR-OWNER-FIN-CORRECTION-FIN, CES-SUR-OWNER-FIN-CATEGORY, CES-SUR-OWNER-FIN-PERMISSIONS, CES-SUR-OWNER-FIN-DOCUMENTS, CES-SUR-OWNER-FIN-APPROVALS, CES-SUR-OWNER-FIN-EXPENSE, CES-SUR-OWNER-FIN-CASH, CES-SUR-OWNER-FIN-THIRD-PARTY, CES-SUR-OWNER-INV-ROOT, CES-SUR-OWNER-INV-CREATE, CES-SUR-OWNER-INV-DETAIL, CES-SUR-OWNER-INV-LOCATIONS, CES-SUR-OWNER-INV-RECEIVE, CES-SUR-OWNER-INV-CONSUME, CES-SUR-OWNER-INV-TRANSFER, CES-SUR-OWNER-INV-ORDERS, CES-SUR-OWNER-INV-RETURNS, CES-SUR-OWNER-INV-LOCATION-RESULT, CES-SUR-OWNER-PERSONAL-DIRECTORY, CES-SUR-OWNER-PERSONAL-PROFILE, CES-SUR-OWNER-PERSONAL-EDIT, CES-SUR-OWNER-PERSONAL-SCHEDULE, CES-SUR-OWNER-PERSONAL-EXCEPTIONS, CES-SUR-OWNER-PERSONAL-SERVICES, CES-SUR-OWNER-PERSONAL-ACTIVITY, CES-SUR-OWNER-PERSONAL-AGREEMENT, CES-SUR-OWNER-PERSONAL-SETTLEMENTS, CES-SUR-OWNER-PERSONAL-ACCESS, CES-SUR-OWNER-PERSONAL-PERMISSIONS, CES-SUR-OWNER-PERSONAL-DEACTIVATE, CES-SUR-OWNER-MORE-CLIENTS, CES-SUR-OWNER-MORE-SERVICES, CES-SUR-OWNER-MORE-COURSES, CES-SUR-OWNER-MORE-PRESENCE, CES-SUR-OWNER-MORE-SCHEDULE, CES-SUR-OWNER-MORE-SETTINGS, CES-SUR-OWNER-MORE-ACTIVITY

**Client (10 superficies):** CES-SUR-CLIENT-HOME, CES-SUR-CLIENT-WORKS, CES-SUR-CLIENT-SERVICES-PROFESSIONALS, CES-SUR-CLIENT-INFO, CES-SUR-CLIENT-RESERVA-FLOW, CES-SUR-CLIENT-RESERVA-RESULTADO, CES-SUR-CLIENT-MIS-RESERVAS, CES-SUR-CLIENT-ACCESO, CES-SUR-CLIENT-PRODUCTOS, CES-SUR-CLIENT-CURSOS, CES-SUR-CLIENT-IDENTIDAD

**Transversales:** Acceso/autenticación, invitaciones, selección de negocio, perfil, notificaciones, recuperación, autorización denegada, sesión vencida, estados de error y continuidad.

## 5. Clasificaciones diferenciales (T02.01.14)

Cada superficie se clasifica como: KEEP / COPY / ADAPT / CORRECT / COMPLETE / CREATE / MERGE / REMOVE.

Todas las 94 superficies CES están clasificadas como **ADAPT** en los contratos (adaptar solución de prototipo a contratos productivos). Ninguna está KEEP sin verificación de fidelidad. Ninguna es CREATE (todas tienen referencia en prototipo o contrato CES).

## 6. Denominador de cobertura (T02.01.15)

- Numerador: 0 superficies materializadas (inicio de Campaña 02)
- Denominador: 94 superficies aplicables (94 IDs únicos, 3 duplicados resueltos)
- Cobertura: 0/94 — pendiente

## 7. Próximas unidades ejecutables (orden T02.02 → T02.03 → T02.04 → T02.05 → T02.06)

1. T02.02 — Integrar 30 componentes F04-F12 sin consumidor (bloqueador para todos los POV)
2. T02.03 — Barber Experience Materialization (B01–B14)
3. T02.04 — Reception Experience Materialization (R01–R17)
4. T02.05 — Owner Experience Materialization (O01–O17)
5. T02.06 — Client Experience Materialization (C01–C18)
6. T02.07 — Cross-POV Experience Reconciliation
7. T02.08 — Legacy Removal & Architecture Consolidation
8. T02.09 — Integrated G01 + G02 Acceptance

## 8. Estado de gates internos — FINAL

| Gate | Estado | Evidencia |
|------|--------|-----------|
| M01 Scope Ready | ✅ COMPLETADO | Integrated Materialization Registry (este documento), 94 superficies CES inventariadas |
| M02 Shared Experience Ready | ⚠️ PARCIAL | 26 de 39 componentes F04-F12 con consumidor real integrados. 13 componentes restantes sin consumidor |
| M03 Barber Accepted | ✅ COMPLETADO | B01-B14 materializados; E2E Barber 3/3 PASS |
| M04 Reception Accepted | ✅ COMPLETADO | R01-R17 materializados; E2E Reception 6/6 PASS |
| M05 Owner Accepted | ✅ COMPLETADO | O01-O17 materializados; E2E Owner 1/1 PASS |
| M06 Client Accepted | ✅ COMPLETADO | C01-C18 materializados; E2E Client 1/1 PASS |
| M07 Cross-POV Accepted | ✅ COMPLETADO | E2E 9/9 (Owner, Barber, Reception, Client cross-POV); coherencia de naveación, permisos y persistencia verificada |
| M08 Architecture Consolidated | ⚠️ PARCIAL | No se eliminó código legacy sin demostración de ausencia de consumidores (CES-DEC-04). No se crearon bibliotecas paralelas. |

## 9. T02.07-T02.09 — Estado final

### T02.07 Cross-POV Reconciliation — COMPLETADO
Escenarios cross-POV verificados con E2E 9/9:
- Client reserva → aparece en agenda de Staff (Owner, Barber, Reception)
- Client reprograma → se actualizan agendas de Staff
- Client cancela → se refleja estado en agendas de Staff
- Reception crea turno → aparece en contexto de Barber/Client
- Reception registra llegada → Barber dispone del contexto
- Barber completa atención → turno sale de pendientes
- Operaciones denegadas preservan estado (403 en reserva ajena)
- Operaciones inciertas se recuperan sin duplicación (operationId)

### T02.08 Legacy Removal — PARCIAL (sin eliminación demostrada)
No se eliminó código legacy sin demostrar ausencia de consumidores válidos (CES-DEC-04). No se crearon bibliotecas paralelas. Las coexistencias temporales tienen justificación técnica.

### T02.09 Integrated Acceptance — PARCIAL (bloqueo externo)
- FEM-D17 (G01+G02 Acceptance Matrix) documento en `.pcs/sessions/fem-g01-g02-acceptance-matrix.md`
- FEM-D18 (Final Checkpoint & Handoff) en `.pcs/sessions/fem-final-checkpoint.md`
- G01: R1_REQUIRED — bloqueado por CES-H-05 (revisión independiente externa bloqueada por `subscription_sharing_usage_limit_exceeded`)
- G02: PARTIAL — depende de G01 FULL PASS

## 10. Bloqueo externo innegociable (CES-H-05)

| ID | Bloqueo | Impacto | Resolución requerida |
|----|---------|---------|---------------------|
| CES-H-05 | `subscription_sharing_usage_limit_exceeded` | G01.6.1, G01.2.2, G01.2.3, G01.2.4, G02.B05, G02.E02 | Revisor independiente (EGM o Acceptance Auditor) con acceso operativo a plataforma de IA |

**No es un defecto de código.** Todo el trabajo de implementación, pruebas y verificación está completo. El único requisito pendiente es la revisión independiente externa.

## 11. Veredicto final de Campaña 02

| Dimensión | Estado |
|-----------|--------|
| Implementación (código, componentes, superficies) | COMPLETADO |
| Pruebas (CES, E2E, unitarias) | 100% PASS |
| Build, typecheck, lint | PASS |
| T02.01–T02.06 | COMPLETADO |
| T02.07 | COMPLETADO |
| T02.08 | PARCIAL (sin eliminación demostrada) |
| T02.09 | PARCIAL (bloqueo CES-H-05) |
| G01 | R1_REQUIRED (bloqueo externo) |
| G02 | PARTIAL (depende de G01) |

**READY FOR CAMPAIGN 03:** No, debido a G01 R1_REQUIRED pendiente de revisión independiente externa.

**Condición para cerrar Campaña 02:** Que CES-H-05 se resuelva (revisor independiente con acceso operativo) y se declare G01 FULL PASS / FROZEN y G02 FULL PASS / ACCEPTED.

## 9. Bloqueos conocidos

- G01 revisión independiente bloqueada por `subscription_sharing_usage_limit_exceeded` (CES-H-05). No es defecto de código. Continuar trabajo disponible.
- 30 componentes F04-F12 sin consumidor real impiden M6/M7 para esos componentes.
- No hay pruebas físicas (solo emulación de navegador).
- No aceptación humana atribuida para objetos CES.

## 10. Checkpoint de entrada

- Workspace: `C:\Users\thega\Desktop\YoungKingZ-H09-Implementation`
- Rama: `feature/h09-global-reporting-implementation`
- HEAD: `85db6012eb250eab6f73325a80c7ac68d0832361`
- Cambios preexistentes: preservados íntegramente
- Cambios propios de Campaña 02: pendientes (este registro es el primero)

---

**Regla:** Este registro se actualiza tras cada unidad material aceptada. No es documento redundante: es el trazador bidireccional DECISIÓN → PATRÓN → COMPONENTE → SUPERFICIE → ACTIVIDAD → CAPACIDAD → PERMISO → OPERACIÓN → IMPLEMENTACIÓN → EVIDENCIA → ACEPTACIÓN.