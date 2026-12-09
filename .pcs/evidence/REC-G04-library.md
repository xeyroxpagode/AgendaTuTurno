# REC-G04 — biblioteca canónica recuperada

Fecha: 2026-12-03. Estado: **REVIEW_REQUIRED** por falta de auditoría independiente. Alcance: componentes con consumidor real en el producto, no catálogo aislado.

## Fuentes

| Componente / patrón | Fuente efectiva | Conservado | Adaptado |
|---|---|---|---|
| SegmentedControl | `Owner-Design/src/components/SegmentedControl.tsx:44-290`; `figma-app/src/components/controls.tsx:103-206` | Medición real de píldora, seguimiento, interrupción y reduced motion | API existente de `packages/ui` sin romper consumidores; `role=radiogroup`, teclado y `disabled`; 650ms espacial para el desplazamiento |
| BottomNavigation | `figma-app/src/components/FloatingNavigationBar.tsx:70-215` | Indicador único que viaja entre slots; icono activo blanco solo bajo el indicador | Capa recortada con la misma curva; semántica `aria-current` inmediata; sin colores terracota ni geometrías ajenas |
| DayRail / calendario | `apps/web/src/components/DayRail.tsx`; `Owner-Design/src/surfaces/OverviewSurface.tsx:222-348` | Navegación temporal y día canónico | Se mantiene en Resumen con fecha local del servidor |
| ModalSurface | `packages/ui/src/interaction.tsx`; `Owner-Design/src/components/BottomSheet.tsx:19-162` | Foco inicial, retorno, Escape, scrim y bloqueo de scroll | Conservado; no se duplicó una segunda biblioteca de diálogos |
| QuantityStepper | `packages/ui/src/interaction.tsx`; `Barber-Design/src/barber/components.tsx` | Cantidad entera, mínimo 0, nombre accesible | Conservado; consumidores actuales en reserva e inventario |
| Foundations | `apps/web/src/app/globals.css:3-56` | DM Sans, Lucide, negro/violeta, tokens semánticos | Se retiraron contornos decorativos en Resumen y se mantuvieron superficies sólidas/profundidad discreta |
| Composición comercial | `Client-Design/src/client/screens/home.tsx:28-190`, `media.tsx:12-118` | Hero editorial, servicios, profesionales/trabajos, cursos | Tarjetas de profesional con imagen/biografía/título; portada con tagline y cobertura; imágenes QA locales señaladas |

## Contratos

- `SegmentedControl`: una píldora para consumidores equivalentes; props existentes `options/value/onValueChange/label`; soporta `disabled`; teclado con flechas/Home/End; reduced motion sin transición; archivo canónico `packages/ui/src/index.tsx`.
- `BottomNavigation`: indicador y capa de tinta comparten `--nav-count`, `--nav-index` y `--nav-drag`; el color visible nunca adelanta al indicador; archivos `apps/web/src/components/BottomNavigation.tsx`, `apps/web/src/app/unified.css`.
- `DayRail`: fecha civil del negocio; no calcula importes ni estados; archivo `apps/web/src/components/DayRail.tsx`.
- Imágenes comerciales: `PublicBusiness` y `PublicProfessional` extienden los DTOsin exponer costo, stock, ubicación ni datos privados; la API valida esquema y la UI usa `alt=""` para decoración con texto/administración aparte.

## Consumidores verificados

- SegmentedControl: `ReportingWorkspace`, `SummaryBlocks`, `TeamLanding`. Verificado por typecheck, build y navegador: la píldora mide el botón activo y cambia con el valor.
- BottomNavigation: `AppShell` y `ClientNavigation`. Verificado por `evaluate`: al destino Productos, clip `inset(0px 50% 0px 25%)` y color del enlace permanece neutro mientras el indicador viaja.
- DayRail: Resumen, Agenda, Caja/Finanzas. Verificado en captura mobile/desktop.
- ModalSurface/QuantityStepper: consumidores históricos sin cambios de firma; build PASS.
- Tarjetas comerciales: `Storefront` con API pública ampliada; verificado en navegador sobre QA con imagen de portada, retrato y trabajo.

## Duplicaciones y reglas

No se agregó una segunda biblioteca. Las composiciones específicas por POV permanecen en susfeatures; los patrones compartidos viven en `packages/ui` o componentes de `apps/web/src/components`. No se crearon variantes locales de Segment control. La paleta HomePlus no se importó: sus mecanismos se tradujeron a tokens PRIME.

## Evidencia y límite

- `pnpm build`, `pnpm --filter @youngkingz/web typecheck`, `pnpm --filter @youngkingz/api typecheck` PASS.
- Inspección de estilos computados en navegador para navbar y selector; no hay trace frame-by-frame ni medición FPS.
- Falta auditoría independiente: los subagentes EGM/Acceptance Auditor agotaron el límite de suscripción. Por eso el gate no se declara PASS.
