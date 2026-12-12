# Registro de componentes TARGET (DR-D08)

> Fuente: ces-component-registry.md (39 componentes, madurez M0-M7) + c02-four-pov-resolution.md §5. Estado: reconciliado con código real.

## 1. Arquitectura por capas

| Capa | Responsabilidad | Ubicación |
|------|----------------|-----------|
| L0: Fundamentos | Tokens, tipografía, colores, geometría | `apps/web/src/app/globals.css`, `unified.css`, `ces-components.css` |
| L1: Primitivas | Button, Field, IconButton, SegmentedControl, etc. | `packages/ui/src/index.tsx` |
| L2: Compuestos | BottomSheet, Popover, DatePicker, TimeSlot, AgendaRow, etc. | `packages/ui/src/index.tsx` |
| L3: Patrones reutilizables | AppShell, BottomNavigation, StaffHeader, DayRail | `apps/web/src/components/` |
| L4: Dominio | AgendaWorkspace, ReceptionCash, BookingFlow, Storefront, etc. | `apps/web/src/features/<dominio>/` |

`packages/ui` no absorbe lógica de negocio, rutas, autenticación ni permisos específicos de POV.

## 2. Familias CES (F01–F12)

| Familia | Nombre | Componentes clave | Estado |
|---------|--------|------------------|--------|
| F01 | Foundations | Tokens, CSS base | M6 (CSS creado) |
| F02 | Actions | Button, IconButton | M6 |
| F03 | Fields | Field, QuantityStepper | M6 |
| F04 | Selection | SegmentedControl, Toggle, EntitySelector, FilterControl | M3-M6 |
| F05 | Navigation | BottomNavigation, StaffHeader, DayRail | M6 (consumidores reales) |
| F06 | Lists | EntityRow, SelectionRow, ActionRow, SectionHeader, Separator | M3-M5 |
| F07 | Information | Avatar, Badge, Amount, Metric, Summary, DetailGroup, Timeline, Media | M3-M5 |
| F08 | Overlays | BottomSheet, Popover | M3-M5 |
| F09 | Scheduling | DatePicker, TimeSlot, AgendaRow | M3 |
| F10 | Domain UI | BookingTicket, PaymentSummary, PaymentMethodSelector | M3 |
| F11 | Feedback States | LoadingState, ErrorState, SuccessState, UnknownState, PendingState, DisabledState, StaleState, ValidationState, RecoveryState | M3-M5 |
| F12 | Commercial UI | WorkGallery, AvailabilityPreview, BookingStep, BookingReview, CommercialSection | M3 |

## 3. Componentes con consumidor real (9 de 39)

| Componente | Familia | Madurez | Consumidor real |
|------------|---------|---------|-----------------|
| Button | F02 | M6 | múltiples (agenda, caja, reportes) |
| Field | F03 | M6 | formularios reales |
| StatusPill | F07 | M6 | AgendaWorkspace, agenda rows |
| EmptyState | F06/F11 | M6 | agenda, reportes |
| IconButton | F02 | M6 | headers, toolbars |
| SegmentedControl | F04 | M6 | SummaryBlocks, StaffHeader, ReceptionInventory, ReportingWorkspace, TeamLanding, CheckoutPanel |
| QuantityStepper | F03 | M6 | BookingDirect, CheckoutPanel |
| ModalSurface | F08 | M6 | ReservationDetail, CheckoutPanel, Stock/Cash, StaffHeader, ReceptionAgenda |
| useViewTransition | T01.07 | M6 | SummaryBlocks, StaffHeader, ReceptionInventory |

## 4. Componentes implementados sin consumidor real (30)

Todos M3, con CSS canónico en `ces-components.css` (39 clases yk-*), listos para integración en Campaña 02. No se certifica M6/M7 sin consumidor real y aceptación independiente.

## 5. Correcciones R04 aplicadas (honestidad de madurez)

- Quantity: tag HTML como texto → JSX real con `<span>`
- EntitySelector: stub aria-haspopup → fieldset + radiogroup accesible
- BottomSheet: aria-modal sin foco/Escape → delega en ModalSurface
- Timeline: role="timeline" inválido → `<ol>` con aria-label
- SelectionRow: role="radio" huérfano → aria-pressed
- Media: alt oculto → corregido
- AgendaRow: estados crudos → StatusPill localizado
- Popover: role="tooltip" sin Escape → role="dialog" con Escape y clamping
- CSS: 39 clases yk-* sin definir → creado ces-components.css
- Motion: override 300ms → token --duration-spatial (650ms)
- Consumidores: 9 componentes integrados en StaffHeader, SummaryBlocks, CashDetail, ReceptionAgenda
- Re-exports: ModalSurface y QuantityStepper exportados desde entry point

## 6. Pendiente para M7

- Integrar los 30 componentes M3 restantes en consumidores reales
- Reemplazar pruebas setContent de primitives.spec.ts por harness React real
- Aceptación independiente final (EGM/Acceptance Auditor)

## 7. Disposición por componente (para DR09)

Cada componente de las 39 existentes se clasifica: CONSERVE / ADAPT / INTEGRATE / MERGE / REMOVE / CREATE. Los componentes mencionados en el contrato (ActionRow, SelectionRow, Timeline, Media, BottomSheet, Popover, TimeSlot, AgendaRow, BookingTicket, BookingStep, BookingReview, CommercialSection, DisabledState, StaleState) se revisan individualmente en su contrato técnico de componente.
