# CES — Component Registry (T01.06 · CES-D08/D09)

Fecha: 2026-12-08. Revisado: 2026-12-08 tras auditoría independiente R04.
Estado: IMPLEMENTADO — registro reconciliado con el código real tras los correctivos R04.
Modelo de madurez: M0 necesidad · M1 referencias · M2 contrato · M3 implementación · M4 variantes/estados · M5 motion/accesibilidad/responsive · M6 validación en patrón representativo · M7 aceptación independiente.

**Nota de honestidad:** la madurez M7 requiere aceptación independiente. Tras R04 los componentes tienen implementación, CSS y consumidores representativos, pero la aceptación independiente final está en curso. No se declara M7 sin veredicto del revisor.

---

## Exports reales del paquete (48 total)

`index.tsx` exporta 45 funciones + re-exporta `ModalSurface`, `QuantityStepper` (de `interaction.tsx`) y `useViewTransition` (de `view-transition.tsx`). `interaction.tsx` exporta 2. Total: 48 símbolos.

### Primitivas históricas y R02 (4 históricas + adiciones)

| Componente | Familia | Madurez | Consumidor real |
|---|---|---|---|
| Button | F02 | M6 | múltiples (agenda, caja, reportes) |
| Field | F03 | M6 | formularios reales |
| StatusPill | F07 | M6 | AgendaWorkspace, agenda rows |
| EmptyState | F06/F11 | M6 | agenda, reportes |
| IconButton | F02 | M6 | headers, toolbars |
| SegmentedControl (radio/tabs) | F04 | M6 | SummaryBlocks, StaffHeader, ReceptionInventory, ReportingWorkspace, TeamLanding, CheckoutPanel |
| QuantityStepper | F03 | M6 | BookingDirect, CheckoutPanel |
| ModalSurface | F08 | M6 | ReservationDetail, CheckoutPanel, Stock/Cash, StaffHeader, ReceptionAgenda |
| useViewTransition | T01.07 | M6 | SummaryBlocks, StaffHeader, ReceptionInventory |

### Componentes implementados en R03 y corregidos en R04 (39)

| Componente | Familia | Madurez | Consumidor real (R04) |
|---|---|---|---|
| FilterControl | F04 | M5 | ReceptionAgenda (filtro de estado) |
| Toggle | F04 | M3 | — (disponible para Campaña 02) |
| EntitySelector (radiogroup accesible) | F04 | M3 | — (corregido R04: ARIA honesto) |
| EntityRow | F06 | M3 | — |
| SelectionRow | F06 | M3 | — (corregido R04: aria-pressed) |
| ActionRow | F06 | M3 | — |
| SectionHeader | F06 | M5 | CashDetail (Movimientos de efectivo) |
| Separator | F06 | M3 | — |
| Avatar | F07 | M5 | StaffHeader (perfil del operador) |
| Badge | F07 | M5 | StaffHeader (contador de avisos) |
| Amount | F07 | M5 | CashDetail (fondo inicial, esperado, conteo) |
| Quantity (corregido R04: JSX real) | F07 | M3 | — |
| Metric | F07 | M5 | SummaryBlocks (turnos atendidos) |
| Summary | F07 | M3 | — |
| DetailGroup | F07 | M5 | CashDetail (resumen de sesión) |
| Timeline (corregido R04: ol) | F07 | M3 | — |
| Media (corregido R04: alt visible) | F07 | M3 | — |
| BottomSheet (corregido R04: delega en ModalSurface) | F08 | M5 | — |
| Popover (corregido R04: dialog + Escape + clamping) | F08 | M3 | — |
| DatePicker | F09 | M3 | — |
| TimeSlot | F09 | M3 | — |
| AgendaRow (corregido R04: StatusPill localizado) | F09 | M3 | — |
| BookingTicket | F10 | M3 | — |
| PaymentSummary | F10 | M3 | — |
| PaymentMethodSelector | F10 | M3 | — |
| LoadingState | F11 | M5 | ReceptionAgenda (carga de jornada) |
| ErrorState | F11 | M3 | — |
| SuccessState | F11 | M3 | — |
| UnknownState | F11 | M3 | — |
| PendingState | F11 | M3 | — |
| DisabledState | F11 | M3 | — |
| StaleState | F11 | M3 | — |
| ValidationState | F11 | M3 | — |
| RecoveryState | F11 | M3 | — |
| WorkGallery | F12 | M3 | — |
| AvailabilityPreview | F12 | M3 | — |
| BookingStep | F12 | M3 | — |
| BookingReview | F12 | M3 | — |
| CommercialSection | F12 | M3 | — |
| CommercialHero/ServicePreview/ProfessionalPreview/ProductPreview/CoursePreview | F12 | M3 | Storefront (componentes locales de feature, no yet en librería) |

### Componentes con madurez M3 y sin consumidor

Los componentes marcados M3 sin consumidor real están implementados, tienen CSS canónico (`apps/web/src/app/ces-components.css`) y son reutilizables por Campaña 02, pero **no se certifica M6/M7** sin integración y aceptación independiente. Esto se registra honestamente; no se afirma que la biblioteca completa esté en M7.

---

## Correcciones aplicadas en R04

- `Quantity`: renderizaba un tag HTML como texto literal → corregido a JSX real con `<span>`.
- `EntitySelector`: stub con `aria-haspopup="listbox"` inexistente → corregido a `fieldset` + `radiogroup` con opciones accesibles.
- `BottomSheet`: `aria-modal` sin foco/Escape/scroll lock → corregido para delegar en `ModalSurface`.
- `Timeline`: `role="timeline"` inválido → corregido a `<ol>` con `aria-label`.
- `SelectionRow`: `role="radio"` huérfano → corregido a `aria-pressed`.
- `Media`: `alt` oculto a asistiva → corregido.
- `AgendaRow`: estados crudos → corregido a `StatusPill` localizado.
- `Popover`: `role="tooltip"` sin Escape → corregido a `role="dialog"` con Escape y clamping.
- CSS: 39 clases `yk-*` sin definir → creado `apps/web/src/app/ces-components.css` e importado en globals.css.
- Motion: override 300ms en unified.css → corregido al token canónico `--duration-spatial` (650ms).
- Consumidores: 9 componentes nuevos integrados en StaffHeader, SummaryBlocks, CashDetail, ReceptionAgenda.
- Re-exports: `ModalSurface` y `QuantityStepper` ahora exportados también desde el entry point.

## Pendiente para M7

- Integrar los M3 restantes en consumidores reales (Campaña 02 o ampliación de esta campaña).
- Reemplazar las 11 pruebas `setContent` de primitives.spec.ts por un harness React real que monte los componentes de `@youngkingz/ui`.
- Aceptación independiente final (EGM/Acceptance Auditor) sobre los componentes corregidos.
