# CES — inventario recuperado de superficies, componentes y consumidores

Fecha: 2026-12-07. Unidad: **T01.04 / Context Maintainer**. Objetos: **CES-D05 PARTIAL / CES-D06 PARTIAL**. Estado: **IN_PROGRESS; cobertura global NO aceptada; revisión Architect/EGM pendiente**.

## 1. Alcance, autoridad y evidencia

- Autoridad vigente: [contrato maestro CES V1.0](H010_CES_CAMPANA_01_MASTER_EXECUTION_V1.0.md), especialmente §§8, 9, 10, 12, 22 y 23; [ledger CES](ces-campaign-01.md). Actor A ratificó el contrato; este inventario no crea decisiones de producto.
- Escritura autorizada exclusivamente para crear este archivo. Sin implementación, reorganización, modificación de fuentes externas, builds, stage ni commit. El cambio de ownership de esta unidad proviene del mensaje explícito posterior del Orchestrator/usuario; la asignación read-only inicial permanece como historia en el ledger.
- Root: `C:\Users\thega\Desktop\YoungKingZ-H09-Implementation`. Rama verificada antes de escribir: `feature/h09-global-reporting-implementation`. HEAD: `85db6012eb250eab6f73325a80c7ac68d0832361`. Worktree ya existente vinculado al repositorio compartido; no se creó otro. Índice Git vacío al iniciar esta escritura. Cambios locales ajenos conservados.
- **Confirmado por inspección estática:** archivos, símbolos, enums, registros, imports y dispatchers citados. Los conteos son cardinalidades de conjuntos fuente, no superficies aceptadas.
- **Inferencia/recomendación:** candidatos de extracción, consolidación y selección de consumidores; se señalan como tales y requieren contrato/revisión. No se declara KEEP visual por leer código.
- **Validación pendiente:** alcanzabilidad completa, apariencia, motion, foco, teclado, responsive, consultas/mutaciones y permisos efectivos en runtime. **NOT_RUN en esta unidad**. Informes o tests anteriores no se presentan como ejecución CES actual.

### Regla del denominador

Una ruta, una etiqueta F/I/M, un valor de enum, una región editorial, un estado terminal y un componente no son unidades intercambiables. Inventariar su relación y equivalencia antes de contar cobertura. **No sumar los conjuntos siguientes ni publicarlos como denominador reconciliado.** Una etiqueta existente tampoco demuestra una composición completa, una entrada alcanzable o una operación autorizada.

### Fuentes recuperadas sin repetir la investigación

| Fuente | Registro y uso |
|---|---|
| PCS vigente | `.pcs/identity.md`, `.pcs/decisions/index.json`, `.pcs/roadmap.md`, `.pcs/tech-debt.md`, `.pcs/design/ces-campaign-01.md`; CES gobierna la ejecución actual. |
| Recuperación C02 | `.pcs/design/c02-four-pov-resolution.md`, `.pcs/evidence/REC-G04-library.md`, `.pcs/sessions/HANDOFF_C02_RECOVERY.md`, `.pcs/sessions/checkpoints/c02-recovery.json`; reutilizar procedencia, consumidores y pendientes, no trasladar PASS históricos. |
| Decisiones anteriores | `.pcs/decisions/REC-D002-feedback-binding.md`, `.pcs/design/c02-feedback.md`; correcciones explícitas y rechazados deben reconciliarse con las anotaciones CES, no convertirse en aprobación de técnicas concretas. |
| Atlas histórico H010 | `C:\Users\thega\Desktop\YKZ-H010-GLOBAL-EXECUTION\E03_ATLAS_SUPERFICIES_Y_CAPACIDADES.md`; conserva denominadores históricos refutados/revisados y brechas funcionales a contrastar. |
| Matriz histórica | `C:\Users\thega\Desktop\YKZ-H010-GLOBAL-EXECUTION\C01_DESIGN_PREIMPLEMENTATION\02_SURFACE_TRANSFER_MATRIX\02_SURFACE_TRANSFER_MATRIX.md`; índice SUR-01…SUR-34 y propuestas anteriores, no cierre CES. |

## 2. Roots de referencia y versión observada

Los paths relativos O/B/R/C/HP que siguen son **aliases documentales**, no carpetas nuevas ni capas de software. Los paths del producto son relativos al root canónico salvo indicación contraria.

| Alias | Root absoluto | Versión/entrada efectiva observada |
|---|---|---|
| O | `C:\Users\thega\Desktop\YoungKingZ-Owner-Design` | `a03-o-r2-baseline`, HEAD `35aa65011fd48fa30358c9c7ddcf40afe21cc79e`; status limpio en recuperación. `src/app/App.tsx`. |
| B | `C:\Users\thega\Desktop\YoungKingZ-Barber-Design` | `design/barber-l8-final`, HEAD `44936c83c7fc0265913dfcf11eccbd091350ffda`; cambios locales y `src/barber` untracked. `src/app/App.tsx` monta `BarberApp`; shell Owner comentado. |
| R | `C:\Users\thega\Desktop\YoungKingZ-Reception-Design` | `design/reception-v1`, mismo HEAD histórico `44936c83c7fc0265913dfcf11eccbd091350ffda`; cambios locales y `src/reception` untracked. `src/main.tsx` monta directamente `src/reception/app/ReceptionApp.tsx`. |
| C | `C:\Users\thega\Desktop\YoungKingZ-Client-Design` | Sin `.git` local observado. `src/client/ClientApp.tsx`, `renderRoute`; conservar árbol efectivo, no atribuirle una versión Git inexistente. |
| HP | `C:\Users\thega\Desktop\figma-app` | Sin `.git` local observado. `src/App.tsx`; patrones selectivos, no identidad de marca ni dominio. |

La infraestructura Owner heredada en B/R no pertenece automáticamente a sus experiencias activas. Distinguir presencia física, import efectivo, dispatch y alcanzabilidad. Ninguna fuente externa se modificó ni se construyó en esta unidad.

### Huellas de archivos clave recuperadas

SHA256 observados durante la recuperación estática previa; permiten contrastar esa versión, no certificar runtime ni inmutabilidad posterior.

| Archivo | SHA256 |
|---|---|
| O `src/surfaces/FinanceSurface.tsx` | `9A048E422083CFBCAA793EF30A8E11BA17F61D77E7D7B2887586396F47D25591` |
| O `src/surfaces/InventorySurface.tsx` | `63BAC61AB0D5A21D07207F45EEF7FB0616D47FF0F12D222412FF7DB902767A72` |
| O `src/surfaces/MoreSurface.tsx` | `DE013DB004D766F055A5E5C3D2342463B3F4AF8D86ACAF0DA519E4443AFCA188` |
| B `src/barber/BarberApp.tsx` | `7D27DEC31E571F91E70A3012FEA0E68FA28A67AAC36C99E420D535DBD6A0277B` |
| R `src/reception/app/ReceptionShell.tsx` | `85E8680DEFF90256F5FC0545D80A16423552FE33F12946FCE39608EEE66959D8` |
| C `src/client/ClientApp.tsx` | `A4ED7E2CA862E941C8100926AA34E1E621B58E510885AC728CBA607EBC2D12A5` |
| C `src/client/surface-manifest.ts` | `673B1E9114A722FC232F5D709AEBC2170D2D44F3978482662A52DC5B51DAEAF7` |

## 3. Owner — conjuntos originales y composición interna

### 3.1 Raíces y Resumen

- O `src/app/navigation.tsx:16`, `ROOTS`: `resumen`, `equipo`, `inventario`, `finanzas`, `mas`.
- O `src/surfaces/OverviewSurface.tsx:111`, `OverviewSurface`: selección temporal, Cobrado, turnos y atención requerida; internas `AppointmentBreakdownRows:555`, `IncidentRow:575`. No equiparar cada métrica/escenario con una superficie independiente.
- O `src/surfaces/TeamSurface.tsx`, `TeamSurface`: composición Agenda/Personal.
- O `src/components/OverlayHost.tsx`, `OverlayHost` y `OverlayKind`: avisos/cuenta; contenido en `src/overlays/NotificationsPanel.tsx` y `src/overlays/AccountPanel.tsx`.

### 3.2 Finanzas — F01…F73

Registro exacto: O `src/surfaces/FinanceSurface.tsx:16-24`, `TITLES`, `SURFACES`, `GROUPS`. Contiene **73 etiquetas**. `FinanceSurface:41` decide raíces/sheets; `DeepSurface:78` decide workbenches. No son 73 componentes ni 73 capacidades productivas.

| Subconjunto / significado | Símbolos fuente |
|---|---|
| F01 Resumen, F02 Movimientos, F03 Pendientes | `SummaryRoot:62`, `MovementsRoot:67`, `PendingRoot:73`. |
| F04 período; F05 acciones; F06 búsqueda; F07 filtros | `PeriodSurface:83`; sheets y búsqueda en `FinanceSurface`/`MovementsRoot`. |
| F12/F13/F14/F15/F16/F65 venta, atención, productos, líneas, revisión y venta libre | `SaleWorkbench:112`. |
| F17/F18/F19/F20/F21/F68/F69 cobro, objeto, medios, revisión, detalle y verificación/distribución | `CollectionWorkbench:119`, `VerificationPanel:127`. |
| F22/F23 corrección de venta y reintegro | `SaleCorrectionWorkbench:132`. |
| F24 filtros de pendientes; F66 cliente; F37 obligación comercial | `PendingFilterWorkbench:89`, `ClientSelectorWorkbench:96`, `CommercialObligationWorkbench:104`. |
| F26/F27/F38/F58/F59 pago y handoffs a liquidación/compra; F28 alquiler | `PaymentWorkbench:138`, `RentalWorkbench:146`. |
| F29/F30/F31/F32/F72 anticipo, aplicación, seña/resolución y crédito | `AdvanceWorkbench:167`. |
| F33/F34/F35/F36 cuentas por cobrar/gastos; F39 recurrentes | `ExpenseWorkbench:151`, `OtherReceivablePanel:162`, `RecurringWorkbench:157`. |
| F40/F41/F42/F73 retiro, revisión, traslado y fuentes | `FundsWorkbench:174`. |
| F43/F44/F45/F46/F47/F48/F49/F50/F51/F67 estado/apertura/movimientos/manual/arqueo/cierre/diferencia/historial/sesión/relevo | `CashWorkbench:181`. |
| F53/F54 fondos de terceros/entrega; F55/F56/F57 corrección/recuperación/historial | `ThirdPartyWorkbench:192`, `RecoveryWorkbench:197`. |
| F62 categorías; F63 permisos; F64 jornada; F70 comprobantes; F71 autorizaciones | `CategoryWorkbench:204`, `FinancePermissionsSurface:219`, `JourneyHub:349`, `DocumentWorkbench:209`, `ApprovalWorkbench:214`. |
| F08/F09/F10/F11/F25/F52/F60/F61 lecturas y enlaces restantes | `readSurfaceFor:244`, además de `TITLES` y dispatch anterior: movimiento, indicador, ventas, venta, obligación, medios, devolución cruzada y vencimientos. |

`Row:31` y `ResultBanner:35` son candidatos de presentación; `financeStore`, `financeCore`, `financeOps` y clientes fixture no deben copiarse como autoridad de negocio.

### 3.3 Inventario — I1…I44

Registro exacto: O `src/surfaces/InventorySurface.tsx:76-120`, `SCREEN_NAMES`; **44 etiquetas**. `InventorySurface:125` y `DeepScreen:562` contienen dispatch, contexto de artículo/pedido/ubicación/movimiento y resultado.

| IDs | Composiciones registradas / implementación |
|---|---|
| I1/I2/I3/I4 | Para venta/uso interno/búsqueda/filtros; raíz, `ArticleGroup:388`, `FilterSheet:433`. |
| I5/I6/I7 | Nuevo producto/insumo/coincidencia-mixto; `CreateArticleScreen:784`. |
| I8/I9/I10/I11/I12/I13 | Detalle producto/insumo, edición, disponibilidad pública, imagen y mínimo; `ArticleDetail:672`, `ArticleEditor:878`. |
| I14/I15/I16/I17 | Posiciones, historial, movimiento, operaciones; `LocationBalances:1006`, `MovementHistory:1032`, `MovementDetail:1069`, `OperationsSheet:503`. |
| I18/I19/I20/I21 | Recepción simple/múltiple, compra, detalle; `ReceiveScreen:1105`, `PurchaseScreen:1206`, `ReceiptDetail:1248`. |
| I22/I23/I24 | Consumo, atención, profesional; `ConsumeScreen:1277`, `AttentionPicker:1360`, `ConsumptionByStaff:1392`. |
| I25/I26/I27/I28/I29/I30 | Traslado, recuento/diferencia, pérdida, cuarentena, destino; `TransferScreen:1419`, `CountScreen:1473`, `LossScreen:1551`, `InspectScreen:1607`, `AllocationScreen:1662`. |
| I31/I32/I33/I34/I35/I36/I37 | Pedidos/lista-detalle/preparar/listo/cobrar/entregar/cancelar; `OrdersList:1725`, `OrderDetail:1763`, `PrepareScreen:1831`, `PaymentScreen:1871`, `DeliveryScreen:1924`, `CancelScreen:1969`. |
| I38/I39/I40/I41/I42 | Devoluciones cliente/proveedor, entrega presencial, operación comercial pendiente, faltante comprometido; `ReturnScreen:2003`, `SupplierReturnScreen:2069`, `InPersonSaleScreen:2073`, `ShortageScreen:2079` y dispatch. |
| I43/I44 | Ubicación/resultado; `LocationDetail:2131`, `ResultScreen:2182`. |

No asumir equivalencia entre existencia física, disponible, comprometida, finalidad, ubicación y mínimo; preservar los contratos reales H04/H06/H05. Algunas composiciones enlazan Finanzas: no duplicarlas como operaciones de stock.

### 3.4 Más — M01…M83

Registro exacto: O `src/surfaces/MoreSurface.tsx:34-41`, `TITLES`; **83 etiquetas**. `MoreSurface:53`, `SurfaceContent:85`, `ROOT_ROWS:44` gobiernan entrada y dispatch.

| IDs | Grupo y símbolos |
|---|---|
| M01 | Raíz: operación del negocio / reglas y presencia / sistema. |
| M02…M14 | `ClientsSurface:94`: búsqueda, ficha, alta/edición, duplicados/fusión, turnos-atenciones, compras-pedidos-cobros, notas, contacto/consentimiento, archivo/privacidad, historia de identidad. Internas `ClientCreate`, `ClientEdit`, `MergeReview`, `ClientNotes`, `ClientContact`, `ArchiveReview`. |
| M15…M25 | `ServicesSurface:119`: detalle, editor, variantes/precio/duración, elegibilidad, publicación, categorías, similares, impacto, lifecycle e historia. Internas `ServiceEdit`, `ServiceVariants`, `ProfessionalEligibility`, `CategoryEditor`, `ServiceImpact`. |
| M26…M42 | `CoursesSurface:141`: curso/editor/programa/sesiones/reprogramación/instructor-recursos/inscripciones/capacidad/asistencia/progreso/cancelación/economía/históricos. Internas `CourseEditor`, `ProgramEditor`, `CourseSessionEditor`, `SessionReschedule`, `EnrollmentEditor`, `AttendanceEditor`. |
| M43…M54 | `PresenceSurface:171`: perfil público, galería, preview/revisión-publicación y promociones/objetivos/condiciones/pausa/historia. Internas `PublicProfileEditor`, `MediaGallery`, `PublicPreview`, `PromotionEditor`, `PromotionTargets`, `PromotionConditions`. |
| M55…M65 | `ScheduleSurface:195`: semana, excepciones, reglas de reserva/cancelación, anticipación, preview, conflictos, impactos, recordatorios e historia. Internas `WeekSchedule`, `ExceptionEditor`, `BookingRulesEditor`, `AdvanceWindow`, `AvailabilityPreview`, `ReminderEditor`. |
| M66…M75 | `SettingsSurface:217`: negocio, cuentas/detalle/vinculación, capacidades, revisión de permisos, suspensión/reactivación, preferencias y seguridad/límites demo. Internas `BusinessEditor`, `AccountLinker`, `CapabilitiesEditor`, `PermissionReview`, `OperationalPreferences`. |
| M76…M83 | `ActivitySurface:246`: eventos, búsqueda/filtros, avisos/detalle/preferencias, recuperación e incidencias. Internas `ActivitySearch`, `NotificationPreferences`, `openAlertOwner`. |

**Frontera funcional:** inscripciones/asistencia/progreso académicos, promociones y demás simulaciones no autorizan capacidades nuevas. H07 mantiene `DISCOVERY_ONLY`. Cada etiqueta necesita tratamiento individual frente a H01–H09: composición reutilizable, adaptación a capacidad vigente, exclusión justificada o delta funcional; no aceptación automática ni implementación de la simulación.

### 3.5 Personal — 21 valores de `PersonalPage`

O `src/surfaces/personal/PersonalSurface.tsx:45-66`, `PersonalSurface:76`:

`directory`, `new`, `profile`, `edit`, `schedule`, `exceptions`, `services`, `activity-detail`, `agreement`, `agreement-edit`, `agreement-review`, `agreements-history`, `settlements`, `settlement`, `operations`, `payment`, `access`, `permissions`, `responsibilities`, `deactivate`, `link-account`.

Internas: `PersonalFilters`, `NewMember`, `EditIdentity`, `ScheduleEditor`, `Exceptions`, `ServicesEditor`, `ActivityDetail`, `EconomySummary`, `AgreementDetail`, `AgreementEditor`, `AgreementReview`, `AgreementsHistory`, `Settlements`, `SettlementDetail`, `Operations`, `Payment`, `Access`, `Permissions`, `Responsibilities`, `Deactivate`, `LinkAccount`, `DeepPage`. Perfil añade perspectivas Resumen/Actividad/Economía y filtros. No contar automáticamente esas perspectivas de nuevo como los 21 valores.

### 3.6 Agenda — 18 valores de `AgendaPage`

O `src/surfaces/agenda/AgendaSurface.tsx:41-58`, `AgendaSurface:76`:

`lista`, `detalle`, `nuevo`, `servicio`, `profesional`, `disponibilidad`, `cliente`, `editar`, `reprogramar`, `cancelar`, `ausencia`, `atencion`, `presencial`, `bloqueo`, `detalle-bloqueo`, `impacto`, `resultado`.

| Archivo relativo a O | Símbolos |
|---|---|
| `src/surfaces/agenda/TurnoDetalleView.tsx` | `TurnoDetalleView`, `SeccionNavegable`. |
| `src/surfaces/agenda/NuevoTurnoView.tsx` | `NuevoTurnoView`, `Availability`, `ClientPicker`, `PickerField`, `SummaryLine`. |
| `src/surfaces/agenda/EditarReprogramarCancelar.tsx` | `EditarTurnoView`, `ReprogramarTurnoView`, `CancelarTurnoView`, `AusenciaTurnoView`. |
| `src/surfaces/agenda/AtencionFlow.tsx` | `RegistrarAtencionView`, `AtencionPresencialView`. |
| `src/surfaces/agenda/BloqueosFlow.tsx` | `CrearBloqueoView`, `DetalleBloqueoView`, `ResolverImpactoView`. |
| `src/surfaces/agenda/CalendarioSelector.tsx` | `CalendarioSelector`. |
| `src/surfaces/agenda/FiltrosSheetAgenda.tsx` | `FiltrosSheetAgenda`; variantes lista/grilla, día/semana, profesionales/estados/búsqueda en `FiltrosAgenda`. |
| `src/surfaces/agenda/EstadoResultado.tsx` | `EstadoResultado`. |

## 4. Barber — 17 views y 6 sheets declarados

Fuente B `src/barber/BarberApp.tsx:7-9`; `BarberApp:17`, `RootSurface:64`, `DeepSurface:90`, `Overlays:223`.

- Raíces: `agenda`, `insumos`, `mas`.
- `View` (**17 literales**): `root`, `reservation`, `booking`, `client`, `attendance`, `walkin`, `inventory-item`, `movement`, `movement-form`, `history`, `profile`, `profile-edit`, `schedule`, `absences`, `absence-form`, `notifications`, `result`.
- `SheetName` (**6 literales no nulos**): `filters`, `services`, `clients`, `time`, `materials`, `calendar`; además `null`. Declaración no equivale a seis entradas actualmente alcanzables: reconciliar usos con `Picker` y `Overlays`.

| Actividad / variantes | Símbolos de B `src/barber/BarberApp.tsx` |
|---|---|
| Jornada, próxima reserva, búsqueda/filtros/fecha, listado | `Agenda:71`, `ReservationRow:83`. |
| Reserva/detalle/historia; creación/reprogramación y selectores | `ReservationDetail:107`, `Booking:109`, `Picker:111`; picker cliente/servicio/horario y alta breve contextual. |
| Cliente y navegación hacia reserva/atenciones | `ClientDetail:113`. |
| Atención vinculada/walk-in, servicios y materiales | `AttendanceForm:115`; no deducir integridad productiva de sus cambios demo. |
| Insumos/detalle/consumo/movimiento | `Inventory:85`, `InventoryItemDetail:205`, `MovementForm:207`, `MovementDetail:209`. |
| Historial de atenciones/movimientos | `History:211`. |
| Perfil y edición, horario, ausencias/lista-form-retiro | `Profile:213`, `Schedule:215`, `Absences:217`. |
| Más/avisos/resultado | `More:87`, `Notifications:219`, `Result:221`. `Inspector:229` excluido del producto. |

B `src/barber/components.tsx` exporta `DetailHeader:7`, `StatusIndicator:11`, `PrimaryAction:16`, `SecondaryAction:17`, `FormField:19`, `SelectorField:23`, `Sheet:27`, `ActionFooter:63`, `QuantityStepper:70`, `EmptyState:74`.

Disponibilidad prefijada, resultados forzados y stores demo se sustituyen por fuentes/operaciones reales; no portar datos ni lógica simulada. H03 atención y H04 consumo conservan sus autoridades separadas.

## 5. Reception — dispatcher efectivo y profundas

R `src/reception/app/navigation.tsx:15`, `RECEPTION_ROOTS`; R `src/reception/app/ReceptionShell.tsx:15-19`, `ReceptionRootSurface`:

`agenda → AgendaSurface`, `caja → CajaSurface`, `inventario → InventarioSurface`, alternativa `mas → MasSurface`. `ReceptionShell:22` integra contexto/intents, avisos/cuenta y navegación; no sumar otra vez los destinos secundarios como raíces.

| Archivo relativo a R | Símbolos / composiciones internas |
|---|---|
| `src/reception/app/context.tsx` | `ReceptionIntent`, `ReceptionProvider`, `useReception`: handoffs entre actividad, cliente y caja. |
| `src/reception/surfaces/AgendaSurface.tsx` | `AgendaSurface:25`; `Sheet:23` detalle de turno/reserva; agrupaciones y selección diaria. |
| `src/reception/surfaces/agenda/TurnoDetalle.tsx` | `TurnoDetalle:28`; datos/estado/acciones contextuales. |
| `src/reception/surfaces/agenda/ReservaFlow.tsx` | `ReservaFlow:45`; `Temporal` ahora/después, borrador, conflicto/alternativa y confirmación. |
| `src/reception/surfaces/agenda/ClientePicker.tsx` | `ClientePicker:28`, `ResultadoCliente:273`; selección/alta contextual. |
| `src/reception/surfaces/CajaSurface.tsx` | `CajaSurface:35`; `CajaSheet:18`: apertura/gasto/cierre/nuevaVenta/checkout. |
| `src/reception/surfaces/caja/AperturaCierre.tsx` | `AperturaSheet:20`, `GastoSheet:88`, `CierreSheet:200`. |
| `src/reception/surfaces/caja/CheckoutFlow.tsx` | `CheckoutSheet:33`, `NuevaVentaSheet:375`; líneas, productos, medios de pago y revisión. |
| `src/reception/surfaces/caja/ProductoPicker.tsx` | `ProductoPicker:11`. |
| `src/reception/surfaces/InventarioSurface.tsx` | `InventarioSurface:65`, `FilaArticulo:21`; `Vista:19`: productos/insumos/pedidos. |
| `src/reception/surfaces/inventario/ArticuloDetalle.tsx` | `ArticuloDetalle:20`; lectura, ingreso, ajuste, pérdida y confirmación local. |
| `src/reception/surfaces/inventario/IngresoSheet.tsx` | `IngresoSheet:21`. |
| `src/reception/surfaces/inventario/PedidoDetalle.tsx` | `PedidoDetalle:27`. |
| `src/reception/surfaces/ClientesSurface.tsx` | `ClientesSurface:94`, `Turnos:30`, `Pedidos:72`; búsqueda/alta/ficha/actividad contextual. |
| `src/reception/surfaces/MasSurface.tsx` | `MasSurface:51`, `Destino:11`, `DESTINOS:19`: clientes/servicios/cursos/cuenta. |
| `src/reception/surfaces/mas/ServiciosView.tsx` | `ServiciosView:9`. |
| `src/reception/surfaces/mas/CursosView.tsx` | `CursosView:31`; listado/detalle seleccionado. |
| `src/reception/surfaces/mas/CuentaView.tsx` | `CuentaView:11`. |
| `src/reception/components/ReceptionStaffHeader.tsx` | `ReceptionStaffHeader:23`. |
| `src/reception/components/ReceptionNotificationsPanel.tsx` | `ReceptionNotificationsPanel:9`. |
| `src/reception/components/ReceptionAccountPanel.tsx` | `ReceptionAccountPanel:9`. |

`src/reception/surfaces/agenda/agendaModel.ts` aporta agrupación/presentación, pero también `HORA_AHORA`, horarios prefijados y ocupación simplificada. No reutilizar esos últimos como motor H03. R comparte primitives heredados de `src/components`; no atribuirlos como nueva biblioteca independiente.

## 6. Client — 67 entradas de manifest, no denominador vigente

C `src/client/surface-manifest.ts:46`, `surfaceManifest`; `SURFACE_TOTAL:848`, `surfacesByDomain:850`, `surfaceHref:855`. Recuperadas **67 entradas**: ORIGEN 10, BOOKING 20, RESERVAS 6, PRODUCTOS 10, CURSOS 4, IDENTIDAD 11, TRANSVERSAL 6. Son categorías del manifest; no se suman a rutas, componentes ni conjuntos Owner/Barber/Reception para obtener cobertura.

**Discrepancia explícita:** cabecera del manifest dice que falta el Master original y que la distribución se tomó del handoff como supuesto. Varias entradas señalan `BookingScreen`, mientras C `src/client/ClientApp.tsx:86-135`, `renderRoute`, monta **`BookingFlowScreen`** para `/reservar` y `BookingResultScreen` para `/reservar/resultado`. El manifest requiere reconciliación contra router, componentes efectivos y correcciones actuales; no es una aceptación de 67 composiciones.

| Archivo relativo a C | Símbolos / superficies |
|---|---|
| `src/client/screens/home.tsx` | `HomeScreen:28`, `WorksScreen:212`, `WorkDetailScreen:280`, `ServicesScreen:340`, `ServiceDetailScreen:378`, `ProfessionalsScreen:465`, `ProfessionalScreen:518`, `InfoScreen:660`; `AltBusinessScreen:752` es demo adicional. |
| `src/client/screens/booking-flow.tsx` | `BookingFlowScreen:62`; `Step:43`/`ORDER:44`: service/professional/time/products/review/result. Cinco decisiones y resultado aparte. |
| `src/client/screens/booking.tsx` | `BookingScreen:48`, `ConfirmBookingSheet:672`, `BookingResultView:829`, `BookingResultScreen:934`; clasificar alternativa histórica frente al router efectivo, sin borrarla en este lote. |
| `src/client/screens/reservations.tsx` | `MyReservationsScreen:69`, `ReservationDetailScreen:184`, `RescheduleScreen:338`, `CancelReservationScreen:500`, `PrivateAccessScreen:635`, `SessionExpiredScreen:742`. |
| `src/client/screens/products.tsx` | `ProductsScreen:34`, `ProductDetailScreen:107`, `CartScreen:190`, `OrderRequestScreen:278`, `OrderResultScreen:453`, `OrdersScreen:513`, `OrderTrackingScreen:566`. |
| `src/client/screens/courses.tsx` | `CoursesScreen:25`, `CourseDetailScreen:88`; descubrimiento, no matrícula/cobro. |
| `src/client/screens/identity.tsx` | `MyThingsScreen:34`, `LoginScreen:206`, `RegisterScreen:277`, `VerifyPhoneScreen:352`, `RecoverScreen:409`, `ProfileScreen:470`, `ProfileEditScreen:534`, `ChangePhoneScreen:606`. |
| `src/client/components/Screen.tsx` | `AppHeader:10`, `Screen:49`, `useClientNav:99`. |
| `src/client/components/navigation.tsx` | `BottomNavigation:21`; raíces Inicio/Productos/Mis cosas. |
| `src/client/components/booking.tsx` | `ServiceSelectionRow:26`, `ProfessionalSelectionRow:54`, `AnyProfessionalRow:105`, `CalendarAvailability:164`, `AvailableSlot:271`, `TimeAxis:299`, `BookingDraftSummary:362`. |
| `src/client/components/commerce.tsx` | `ProductQuantityControl:8`, `OrderTimeline:97`, `orderStatusLabel:75`. |
| `src/client/components/media.tsx` | `EditorialMedia:12`, `Avatar:74`; imagen/fallback editorial. |
| `src/client/components/primitives.tsx` | `Button:26`, `IconButton:76`, `SectionHeader:112`, `StatusLabel:142`, `EmptyState:161`, `LoadingRegion:188`, `InlineError:217`, `Field:239`, `SelectableRow:297`, `DataRow:351`, `Notice:362`, `StepPager:375`, `Overlay:405`, `BottomSheet:437`, `ConfirmDialog:497`. |

`src/client/state/app-state.tsx`, `AppStateProvider`, conserva draft/cesta/contexto/scroll; `src/engine` y `src/review` son simulación/revisión, no APIs productivas. El overlay Client inspeccionado no contiene en ese primitive el contrato completo de foco/Escape/scroll que sí aparece en otras fuentes: reutilizar apariencia no significa copiar ese déficit.

## 7. Componentes fuente, tokens y selección técnica

### 7.1 Owner y HomePlus como implementaciones comparables, no ganadores universales

| Fuente | Anatomía/interacción recuperada | Límite / consumidores |
|---|---|---|
| O `src/components/SegmentedControl.tsx:44` | `options/value/onChange`, tamaños/fullWidth, pista/píldora/labels, medición real, `ResizeObserver`, seguimiento touch/mouse; `role=tablist`. | Owner Equipo/Finanzas/Inventario/Personal. Comparar semántica, gesto y accesibilidad antes de fusionar. |
| HP `src/components/controls.tsx:99`, `MotionSegmentedControl` | `items/value/onChange`, métricas/distribución, `radiogroup` o `tablist`, un indicador, medición real y reduced motion. | Patrón selectivo autorizado; no importar identidad. `ToggleFilterGroup:285` representa filtros independientes, no cambio de vista. |
| HP `src/components/FloatingNavigationBar.tsx:70` | Indicador único, `ResizeObserver`, reduced motion, slots/acciones; geometría declarada 68/52/56. | Fuente mecánica de navbar; paleta terracota y geometría no se vuelven tokens CES por copiar el archivo. |
| O `src/components/BottomSheet.tsx:19` | `BottomSheet`: scrim, panel/título/contenido; `open/onClose`, `dismissOnScrim`, foco inicial/trap/retorno, Escape y scroll lock. `ContextualMenu:171`, `PopoverItem:228`. | Hojas/menús Owner y primitives heredados Reception. Revisar salida, anidación, teclado móvil y borrador en consumidores. |
| O `src/components/Headers.tsx` | `RootHeader:11`, `DetailHeader:49`, `SectionHeader:109`. | Jerarquía y orientación; no duplicar identidad/títulos. |
| O `src/components/OperationalListRow.tsx:47` | `OperationalListRow`; entidad/contexto/estado/acción. | Comparar con filas Barber, Reception y Client por semántica, no por apariencia solamente. |
| O `src/components/Inputs.tsx` / `SearchField.tsx` / `IconButton.tsx` | `InputField:15`, `SelectField:98`, `SearchField:13`, `IconButton:13`. | Adaptar contratos/eventos a consumidores reales; no trasladar formularios demo como flujo principal. |
| O `src/components/Feedback.tsx` | `SemanticState:74`, `EmptyState:165`, `LoadingState:231`, `ErrorState:241`, `SuccessState:259`, `UnknownState:272`, `RestrictedState:284`. | Semántica de información/resultado; un mensaje local no comprueba éxito servidor. |
| O `src/components/Overlays.tsx` | `FilterSheet:17`, `ConfirmationDialog:173`. | Contratos de selección/descarte/confirmación a contrastar con `ModalSurface`. |
| HP `src/motion.ts` | `MOTION`, `MUTATION_TIMING`, `CANONICAL`, `MOTION_EASE`, `EXIT`, `TRANSFER`, `NAV`, `CLOCK`, `isOutsideViewport`. | Distinguir transición de espera artificial; no portar relojes demo ni certificar fluidez por constantes. |

### 7.2 Tokens observados: discrepancias abiertas

| Archivo | Valores declarados recuperados |
|---|---|
| O `src/index.css:4-100` | DM Sans; brand `#8B5CF6`, canvas `#0B0A09`, surface `#151219`, ink `#F7F4FA`; radios 8/10/14/16/20/24/28; espacios 4/6/8/10/14/16/20/24/32; press 80ms, fade 200ms, structural 260ms, exit 195ms. |
| B `src/barber/styles.css:1-27` | Base negro/violeta, `--barber-*`, radios 9/12/14/19/21/24; fuente Inter declarada. |
| R `src/reception/reception.css` y CSS bajo `src/reception/surfaces` | Composición específica sobre estilos/primitives heredados; no constituye una fuente canónica independiente de todos los fundamentos. |
| C `src/styles/tokens.css` | Inter; canvas `#09070f`, violet `#8b5cf6`; tipografía editorial; dos vocabularios motion coexistentes, incluidos `--dur-stage:280ms`, `--dur-sheet:320ms`, `--dur-result:520ms`; reduced motion explícito. |
| Producto `apps/web/src/app/globals.css:6-55` | DM Sans local; canvas `#0B0A09`, brand `#7952B3`, brand2 `#8E63D0`; touch 44px; tiempos 120/180/250/650ms; curva `cubic-bezier(.22,.8,.25,1)`. |
| HP `src/components/controls.tsx:32-60` | Indicador 280ms, label 200ms, toggle 180ms; métricas regular/standard/compact/plannerTabs; curvas y tamaños son fuente, no freeze CES. |

Reconciliar tipografía, acento concreto, escalas y temporalidad por autoridad/familia. La identidad negra/violeta es vinculante; estos valores distintos no autorizan elegir uno por comodidad. `PhoneFrame`, status bar ficticia, inspector, laboratorio Owner y stage Client quedan fuera del producto. `HOMEPLUS_MOTION_SYSTEM_V1.md` es historia/guía con hallazgos, no prueba del runtime actual.

## 8. Producto real: arquitectura efectiva y exports reutilizables

### Capas existentes, sin reorganización ni nueva librería

| Responsabilidad | Ubicación efectiva | Frontera |
|---|---|---|
| Foundations | `apps/web/src/app/globals.css`, `unified.css`; CSS de features como consumidores | Reconciliar tokens centralmente, no crear cuatro identidades o catálogo visual paralelo. |
| Primitives/composites compartidos | `packages/ui/src/index.tsx`, `packages/ui/src/interaction.tsx` | `@youngkingz/ui` y `@youngkingz/ui/interaction` ya exportados por `packages/ui/package.json`. No introducir otro package para imponer L0–L4. |
| Shell/patrones de navegación | `apps/web/src/components/AppShell.tsx`, `BottomNavigation.tsx`, `StaffHeader.tsx`, `DayRail.tsx`, `StaffDestinations.tsx`, `staff-navigation.tsx` | Routing/contexto permanecen en web; no convertir biblioteca visual en autoridad de permisos. |
| Composición/Domain UI | `apps/web/src/features/*`, entradas `apps/web/src/app/**/page.tsx` | Features poseen datos, borradores y mutaciones. Extraer solo equivalencias justificadas; preservar legacy temporal. |
| Adaptadores/contratos/enforcement | `apps/web/src/features/*/api.ts`, `apps/web/src/lib/api/client.ts`, `packages/contracts/src/*`, `apps/api/src/modules/*` | Autorización, tenant scope, integridad, persistencia y lifecycle siguen en mecanismos existentes H01–H09. |

Esta tabla describe y clasifica el árbol actual; **no congela la arquitectura T01.05** ni autoriza refactor/backend. O/B/R declaran React 19/Vite/Tailwind/Lucide; C usa React/Vite con CSS y SVG propios; web usa Next 16.4.5/React 19.2/Tailwind y Lucide ya instalado. Las versiones Lucide fuente/producto difieren: adaptar imports, no añadir dependencias sin justificación/revisión.

### Exports e interacción ya presentes

- `packages/ui/src/index.tsx`: `Button:30` (variantes/tamaño/loading), `Field:67` (label/error/hint y enlace accesible al control), `StatusPill:96`, `EmptyState:105`, `IconButton:124`, `SegmentedControl:149` (medición de píldora, teclado, disabled, `radiogroup`, capa de tinta).
- `packages/ui/src/interaction.tsx`: `QuantityStepper:5` (entero, límites, output), `ModalSurface:19` (`dialog.showModal`, foco inicial/retorno, Escape, backdrop y bloqueo/restauración de scroll).
- Son ocho exports actuales, **no ocho familias aceptadas ni catálogo CES suficiente**.
- `apps/web/src/components/BottomNavigation.tsx:14`: navegación compartida con `useOptimistic`, indicador y tinta recortada; `router.replace` y conservación contextual mediante `restoreHref`. CSS en `apps/web/src/app/unified.css`.
- `apps/web/src/components/DayRail.tsx`: `DayRail`, `shiftCivilDate`; cabecera contextual en `apps/web/src/components/StaffHeader.tsx`, `StaffHeader`.
- `apps/web/src/features/booking/BookingControls.tsx`: `BookingChoice:11`, `BookingReviewRow:23`, `BookingAvailability:32`, `BookingCalendar:92`; anatomía común Staff/Client, disponibilidad integra fuente real y no debe moverse a primitive de dominio neutral sin separar consulta/presentación.
- `apps/web/src/features/inventory/InventoryWorkspace.tsx:40`: `InventoryDialog` añade dirty guard, bloqueo y manejo del foco de descarte sobre `ModalSurface`; `Field:67` local duplica parte de entrada compartida y necesita clasificación, no eliminación automática.
- `apps/web/src/features/finance/useDurableOperation.ts:35`: `useDurableOperation`, `pendingCheckoutAttempts:15`; intento inmutable y recuperación/replay financiero scoped. **Patrón de aplicación, no primitive visual ni solución universal para todas las mutaciones.**

### Consumidores estáticos identificados para conservar y verificar

| Consumidor / archivo | Componentes, variantes y actividad |
|---|---|
| `apps/web/src/features/team/TeamLanding.tsx`, `TeamLanding` | `SegmentedControl`; Agenda/Personal y alternativa `ScheduleTeamWorkspace` por acceso. |
| `apps/web/src/features/reporting/ReportingWorkspace.tsx`, `ReportingWorkspace`; `SummaryBlocks.tsx`, `SummaryBlocks` | Segmentados, fecha, bloques/indicadores, estados H09 y profundización. Cinco vistas `RESUMEN/COMERCIAL/OPERATIVO/INTERVENCIONES/INDICADORES`. |
| `apps/web/src/features/agenda/AgendaWorkspace.tsx`, `AgendaWorkspace` | Agenda contextual, selección/detalle, modales y adaptación por rol; no presupone tres agendas idénticas. |
| `apps/web/src/features/agenda/ReceptionAgenda.tsx`, `ReceptionAgenda` | Calendario compartido, búsqueda/filtros/día y actividad. `BookingCalendar` importado desde `BookingControls`. |
| `apps/web/src/features/agenda/ReceptionReservationDetail.tsx`, `ReceptionReservationDetail` | `ModalSurface`, revisión y tareas arrival/attendance/cancel/reschedule/no-show; busy/error/unknown y consulta de operación original. |
| `apps/web/src/features/booking/BookingDirect.tsx`, `BookingDirect` | `BookingChoice`, `BookingReviewRow`, `BookingAvailability authority=staff`, `QuantityStepper`; revisión directa, editores servicio/productos/profesional/cliente/tiempo y recuperación. |
| `apps/web/src/features/public-store/BookingFlow.tsx`, `BookingFlow` | Mismos controles importados como `Choice/ReviewRow/Availability`; cinco decisiones/result, quote/contacto/identidad/unknown y retorno. |
| `apps/web/src/features/finance/ReceptionCash.tsx`, `ReceptionCash` | `Task` open/expense/income/close/sale/checkout/history; `TaskSheet`, `CashHistory`, `CashOperation`, `ReceptionSale`; `CheckoutPanel`, `ModalSurface`, `QuantityStepper`, recuperación y dirty guard. |
| `apps/web/src/features/finance/CheckoutPanel.tsx`, `CheckoutPanel`; `CashDetail.tsx`, `CashDetail` | Cobro, medios/evidencia/recuperación; sesión histórica individual, diferencia y movimientos. No reemplazar lógica H05 por prototipo. |
| `apps/web/src/features/finance/OwnerFinanceOverview.tsx`, `OwnerFinanceOverview` | Resumen/Movimientos/Pendientes, `FinanceTotals`, `PaymentMethodDetails`, acciones autorizadas; usa links locales, `HistoryWorkspace` y `FinanceWorkspace embedded`, no únicamente segmentado compartido. |
| `apps/web/src/features/finance/FinanceWorkspace.tsx`, `FinanceWorkspace` | `FinanceView`: CAJA/VENTAS/COBRO/OBLIGACIONES/CORRECCIONES/S33; `CashPanel`, `SalesPanel`, `ObligationsPanel`, `ObligationDetail`, `CorrectionsPanel`, `UnknownPanel`. |
| `apps/web/src/features/inventory/InventoryWorkspace.tsx`, `InventoryWorkspace`; `ReceptionInventory.tsx`, `ReceptionInventory` | Seis vistas, 17 flujos, detalle artículo/movimiento/recuento, filtros/menú, revisión, borrador y recuperación; presentación por finalidad. |
| `apps/web/src/features/orders/OrdersWorkspace.tsx`, `OrdersWorkspace`; `OrderPrimaryAction.tsx`, `OrderPrimaryAction` | Bandeja/detalle y transiciones por lifecycle/autoridad; no fusionar venta/cobro/compromiso/entrega. |
| `apps/web/src/features/public-store/Storefront.tsx` | `Storefront`, `ServiceDetail`, `ProfessionalDetail`; hero, servicios, profesionales y contenido comercial publicado/QA. |
| `apps/web/src/features/orders/ProductCatalog.tsx` | `ProductCatalog`, `ProductDetail`, `GuestOrderTracking`; cantidades, solicitud y seguimiento invitado. |
| `apps/web/src/features/client-auth/ClientReservations.tsx`, `ClientReservations` | Gestión privada autenticada con modales; distinta implementación de `apps/web/src/app/(public)/mis-reservas/page.tsx` para invitado. No certificar equivalencia solo por nombre. |
| `apps/web/src/features/client-auth/flows.tsx` | `Registration`, `PhoneVerification`, `AuthenticatorSetup`, `RecoveryCodes`, `ClientLogin`, `MfaChallenge`, `RecoveryStart`, `RecoveryComplete`, `ClientThings`, `ClientAccount`. |
| `apps/web/src/features/team/TeamWorkspace.tsx` | `CreateMember`, `MemberDetail`, `RoleReview`, `InvitationSection`, `AccessSection`, `LifecycleDialog`; composición sobre contratos IAM. |
| `apps/web/src/features/account/AccountWorkspace.tsx` | PROFILE/SECURITY/SESSIONS, `ProfileSection`, `SecuritySection`, `SessionsSection`, `ConfirmDialog`. |
| `apps/web/src/features/clients/ClientsWorkspace.tsx` | `ClientsWorkspace`; list/detail/edit, ficha contextual y reserva. |
| `apps/web/src/features/availability/AvailabilityWorkspace.tsx` | `AvailabilityWorkspace`; hours/policy/exceptions/staff/search/impact. |
| `apps/web/src/features/schedules/WeeklyScheduleEditor.tsx` y workspaces de schedules | `WeeklyScheduleEditor`; edición semanal propia/equipo. |
| `apps/web/src/features/attendance/AttendanceWorkspace.tsx`; `absence/AbsenceWorkspace.tsx` | `AttendanceWorkspace`, `AbsenceWorkspace`; registro/lectura/correcciones y solicitudes/estados/impactos según contrato. |
| `apps/web/src/features/economy/EconomyWorkspace.tsx`; `SelfEconomyWorkspace.tsx` | `EconomyWorkspace`, `SelfEconomyWorkspace`; economía por persona/propia, no finanzas globales por compartir componentes. |
| `apps/web/src/features/catalog/*`, `features/courses/*`, `features/access/ContextWorkspace.tsx` | `CatalogWorkspace`, `CategoriesWorkspace`, `CreateServiceWorkspace`, `ServiceDetailWorkspace`, `CoursesWorkspace`, `CourseSessionsWorkspace`, `ContextWorkspace`; cubrir catálogo, sesiones y cambio autorizado de contexto. |

Conteo físico recuperado: **59 `page.tsx` y 3 `layout.tsx`** en `apps/web/src/app`, frente a 57/4 históricos. No usarlo como denominador de superficies: redirects, aliases, tabs, diálogos y tareas necesitan reconciliación propia. El catch-all `apps/web/src/app/(staff)/inventario/[...path]/page.tsx` decide `articulos/movimientos/ubicaciones/conteos/minimos/pedidos` y artículo nuevo/detalle; no son seis workspaces independientes.

## 9. F01–F12: necesidades, reutilización y vacíos por consumidores

Las familias F01–F12 de **CES** no son los IDs financieros Owner F01–F73. La tabla es mapping parcial para contratos/ingeniería, no selección canónica aprobada ni catálogo cerrado. Tratamientos de extracción son recomendaciones técnicas sujetas a Architect/EGM.

| Familia CES | Implementaciones/patrones fuente y consumidores actuales | Necesidad/vacío antes de aceptar |
|---|---|---|
| F01 Foundations | Tokens O/B/C/HP y producto §7.2; `globals.css/unified.css`, shell y todos los consumidores. | Reconciliar color/tipografía/espaciado/geometría/elevación/iconografía/motion; no cuatro fuentes paralelas. Validar contraste, responsive y reduced motion. |
| F02 Actions | `Button/IconButton` de UI; O Actions/IconButton, B Primary/SecondaryAction, C Button/IconButton; reserva, caja, inventario y catálogo. | Matriz semántica primary/secondary/text/icon/menu/destructiva, pending/disabled/foco/contenido largo. Clasificar acciones locales antes de añadir wrappers sin valor. |
| F03 Fields/entry | `Field` productivo, O InputField/SelectField/SearchField, B FormField, C Field; `WeeklyScheduleEditor`, `CheckoutPanel`, alta cliente/servicio/artículo. | Money/quantity/phone/search/inline-edit y validación necesitan contratos; preservar precisión, vacío/cero y cursor. No copiar reglas financieras a campos. |
| F04 Selection/filter/view | `SegmentedControl`, O gesto, HP MotionSegmentedControl/ToggleFilterGroup, `BookingChoice`; Equipo/Reporting/Inventario/Booking. | Distinguir view switching, valor único, multi/filtro y entidad. Producto expone radiogroup; revisar consumidores de cambio de vista. Reconciliar gesto, teclado, indicador/contenido y opciones cambiantes. |
| F05 Navigation/shell | `AppShell`, `BottomNavigation`, `StaffHeader`, `StaffMore`, `ClientNavigation`; O/R shell, C Screen/navigation, HP navbar. | Grafo raíz/profunda/tarea/retorno, recarga/deep link/contexto y desktop; tinta y destino bajo interacción rápida. No copiar PhoneFrame ni imponer navbar en toda profunda. |
| F06 Lists/grouping | O OperationalListRow, Finance Row, MoreRow, B ReservationRow, R FilaArticulo, C SelectableRow; agenda, personas, inventario, pedidos y caja. | Clasificar fila informativa/acción/selección; preservar slots necesarios y densidad. No imponer card por dato ni consolidar semánticas distintas por parecido. |
| F07 Presentation/status | `StatusPill`, `BlockView`, report shared/format, CashDetail; O Feedback, B StatusIndicator, C StatusLabel/Avatar/EditorialMedia/OrderTimeline. | Amount/Quantity/Metric/Summary/Timeline/Media reutilizables: confirmado/desconocido/no configurado/vacío no equivalen a cero. Contratos de formatos y estados sin depender solo de color. |
| F08 Overlays/contextual | `ModalSurface`, `InventoryDialog`, `TaskSheet`; O BottomSheet/ContextualMenu/ConfirmationDialog y C BottomSheet/ConfirmDialog. | Unificar comportamiento de foco, scrim, Escape, anidación, scroll, salida/gesto, teclado móvil y borrador; no copiar déficit Client ni mantener duplicados accidentales como bibliotecas permanentes. |
| F09 Scheduling | `DayRail`, `BookingCalendar`, `BookingAvailability`, `WeeklyScheduleEditor`; O CalendarioSelector/Availability, C CalendarAvailability/TimeAxis. | Separar primitive temporal de consulta H03; día civil/timezone/horizonte/slots/rango y estado sin disponibilidad. Evitar megaagenda con flags para tres roles. |
| F10 Domain UI | `BookingReviewRow`, `BookingDirect`, detalle de turno/atención, `CheckoutPanel`, inventory/orders/economy; originales O/B/R/C en §§3–6. | Contratos reutilizables ticket/resumen/selector servicios-profesional/consumos/stock/pago/movimiento/pedido/curso. Mantener dominio/backend fuera de primitives y no fabricar atomicidad atención+consumo. |
| F11 Feedback/recovery | `EmptyState`, O SemanticState/UnknownState, C InlineError/LoadingRegion; intentos reales en BookingDirect/CheckoutPanel/useDurableOperation/inventario. | Lenguaje común loading/empty/error/disabled/pending/success/unknown/recovery/stale/validation. Éxito solo confirmado; intento original conservado. No universalizar hooks financieros ni fake delays. |
| F12 Commercial | C home/booking/media/products/courses; `Storefront`, `BookingFlow`, `ProductCatalog`, cursos públicos, `ClientThings`. | Hero/servicios/profesionales/trabajos/productos/cursos/etapa/revisión con medios publicados y fallback; preservar editorial Client, procedencia y separación público/privado. No checkout de productos ni matrícula nuevos. |

La validación representativa debe expandirse por variante/riesgo. Consumidores iniciales concretos: Owner inventario y Finanzas/Reporting; Barber agenda/detalle/atención/consumo; Reception BookingDirect/Caja/Inventario; Client Storefront/BookingFlow/gestión privada. Esta elección es recomendación de cobertura, no prueba ejecutada ni límite de cuatro pantallas.

## 10. Permisos y contratos reales: mapa inicial, no autorización nueva

`apps/web/src/components/staff-navigation.tsx:23-69`, `staffLinks/staffRoots`, filtra accesos por capabilities del contexto; `AppShell.tsx`, `useStaffAccess`, suministra contexto. UI es consumidora, **no enforcement**. Cada acción requiere contraste server-side y runtime por negocio, identidad, rol/grant, recurso y lifecycle. Los nombres siguientes se observaron en consumidores; no representan un catálogo exhaustivo de permisos.

| Contrato / actividad | Fuente real existente y capacidades observadas | Composición/condición a preservar |
|---|---|---|
| H01 identidad/IAM/contexto | `features/access/ContextWorkspace.tsx`, `features/account/AccountWorkspace.tsx`, `features/team/TeamWorkspace.tsx`, `features/client-auth/flows.tsx`, `lib/api/client.ts`; backend `apps/api/src/modules/iam`, `client-auth` y rutas de aplicación. Navegación consulta `iam.staff.list` y contexto vía `/v1/iam/context`. | Roles/grants no se suman por compartir pantalla; MFA, sesiones, recuperación, lifecycle y último Owner conservan autoridad existente. Inspección no prueba aislamiento efectivo. |
| H02 catálogo/profesionales/horarios | `features/catalog/*`, `features/professionals/*`, `features/staff-services/api.ts`, `features/schedules/*`; `catalog.read`, `professionals.read`, `schedules.read`, `schedules.self.read`, `staff-services.self.read` en navegación. Backend catalog/professionals/schedules/staff-services. | Publicación/elegibilidad/precio/duración y alcance propio/equipo; no publicar mock ni filtrar datos privados a Client. |
| H03 disponibilidad/reserva | `features/booking/BookingControls.tsx:32-76`: `BookingAvailability` usa `/v1/staff/availability/search` autenticado con authority=staff, o `publicStore.availability` público. `BookingDirect`, `features/agenda/api.ts`, `features/public-store/api.ts`; `bookings.read`/`bookings.self.read` en navegación. | Motor real y timezone/horizonte del negocio; selección válida no equivale a reserva confirmada. Recuperación/idempotencia y contexto de cliente se preservan. |
| H03 llegada/atención/cliente/ausencia | `ReceptionReservationDetail.tsx:13-94`: tareas y comprobación; llegada requiere `bookings.arrival` o `bookings.self.arrival`, revisión de trabajo `attendance.register`, POST `/v1/attendance`; `features/attendance/api.ts`, `features/clients/api.ts`, `features/absence/api.ts`. Navegación usa `attendance.read`, `clients.read`, `absence.read`. | Reserva ≠ llegada ≠ atención ≠ venta/cobro; snapshot de servicios realizados, expectedRevision cuando corresponde, estados COMPLETED/PARTIAL. La atención no descuenta insumos ni cobra implícitamente. |
| H04 inventario | `InventoryWorkspace.tsx:18-22`, `Flow/titles/flowAuthority`, DTOs de `features/inventory/api.ts` y `packages/contracts`; backend inventory. `inventory.read` para consulta. Mapping de mutaciones debajo. | Posición/finalidad/unidad canónica, ledger/corrección compensatoria, mínimo y recuento/versiones; no cambiar stock por mostrar sugerencias. |
| H05 venta/dinero/caja/checkout/obligaciones/corrección | `features/finance/api.ts`, `CheckoutPanel.tsx`, `ReceptionCash.tsx`, `useDurableOperation.ts`; backend sales/money/cash/checkout/obligations/corrections y contratos H05. Consumidores usan `cash.open`, `cash.close`, `cash.movement.create`, `sales.create`, `sales.confirm`, `checkout.create`, `obligations.manage`, `obligations.pay`, `corrections.create`, `money.refund`. | Venta/cobro/caja separados; medio efectivo no suma transferencia al físico. Recuperación por operationId y replay del payload original. Resultado de operación técnica no reemplaza estado monetario del checkout. |
| H06 pedidos | `features/orders/api.ts`, `OrdersWorkspace`, `OrderPrimaryAction`, `ProductCatalog/GuestOrderTracking`; backend orders e inventario/venta/dinero propietarios de sus hechos. | Solicitud/intención ≠ pedido confirmado ≠ compromiso ≠ pago ≠ entrega. Acción primaria depende de capability y lifecycle; público no ve stock exacto/costo/ubicación. |
| H07 cursos/sesiones | `features/courses/api.ts`, `CoursesWorkspace`, `CourseSessionsWorkspace`, `apps/web/src/app/(public)/cursos/publicos/page.tsx`; `courses.read` en navegación, backend courses. | `DISCOVERY_ONLY`; sesiones ocupan recursos conforme H03. No trasladar matrícula, asistencia académica o cobros simulados de M26…M42. |
| H08 economía/acuerdos | `features/economy/EconomyWorkspace.tsx`, `SelfEconomyWorkspace.tsx`, `features/economy/api.ts`; backend settlement. Navegación diferencia `economy.settlement.read` y `economy.self.read`. | Acuerdos/snapshots/liquidaciones y alcance propio/equipo; no dar economía global a Barber/Reception por reutilizar presentación. Permiso de cada mutación a completar. |
| H09 reporting/historial | `features/reporting/api.ts`, `ReportingWorkspace`, `SummaryBlocks`, `HistoryWorkspace`, `BlockView`, backend reporting; navegación Owner para Resumen/Historial, autoridades API por bloque a contrastar. | Read-only; estados ZERO/UNKNOWN/NOT_CONFIGURED/DENIED no se aplanan a cero; no crear cálculo financiero alternativo en UI. |

### H04: mapping explícito ya existente de los 17 flujos

- `NEW`, `EDIT`, `MINIMUM`, `LIFECYCLE`, `LOCATION`, `ACCESS` → `inventory.manage`.
- `OPENING`, `CORRECT`, `ADJUST` → `inventory.adjust`.
- `RECEIPT`, `TRANSFER`, `REALLOCATE`, `LOSS`, `RETURN`, `ISSUE`, `COUNT` → `inventory.operate`.
- `CONSUME` → `inventory.consume`.

Vistas de `InventoryWorkspace`: `ROOT`, `CATALOG`, `HISTORY`, `LOCATIONS`, `COUNTS`, `PEDIDOS`. Estado local adicional: detalle seleccionado, flow/draft/dirty/preview/busy/pending, movimiento/recuento/ubicación, filtros e historial paginado. No contar el mapping como enforcement ni sumar los 17 flujos a I1…I44 sin equivalencias.

### Recuperación y variantes no visuales que deben conservarse

- `ModalSurface`: foco inicial/retorno, scroll lock, `dialog`, Escape/backdrop; verificar comportamiento real con teclado y anidación.
- `InventoryDialog`: discard/locked; `InventoryWorkspace` conserva borrador/pending scoped, valida capability al retomar y usa `beforeunload`.
- `BookingAvailability`: aborta consulta anterior; separa autoridad pública/Staff y maneja horizonte/error/vacío.
- `useDurableOperation`: estados restoring/idle/processing/unknown/not-received, almacenamiento del comando original, generación/scope y replay condicionado; no declarar operación lograda por feedback local.
- `ReceptionCash`: datos parcialmente disponibles, pendientes de cobro/reanudación/incidencias, historial y detalle de sesión; no convertir sin lectura en caja cerrada o importe cero.
- Shell/Client: conservación de ruta, selección, filtros, scroll y borrador es necesidad de contrato; inspección de código no acredita continuidad en navegación real/cambio de contexto.

## 11. Contradicciones y vacíos de cobertura que permanecen abiertos

| ID / prioridad de revisión | Evidencia y tratamiento pendiente |
|---|---|
| INV-01 / P1 | No hay denominador CES reconciliado. F/I/M, enums, 67 entradas Client, 59 páginas, diálogos y estados se solapan y tienen unidades distintas. Construir equivalencias y cobertura bidireccional antes de aceptar T01.04. |
| INV-02 / P1 | Matriz C01 histórica declara 25 superficies, suma categorías 6+10+6+13 (=35) y enumera SUR-01…SUR-34. Su PASS y supuesto de fichas completas no acreditan CES. Atlas E03 refutó su propio 66 y pasó a 98 bajo otra unidad histórica; tampoco es denominador vigente por herencia. |
| INV-03 / P1 | Manifest Client reconoce supuesto por ausencia del Master y referencia BookingScreen frente a BookingFlowScreen efectivo. Reconciliar cada entrada/variante y fuente real antes de congelar D05/D06. |
| INV-04 / P1 | Falta mapping individual completo capability/activity/surface/component/dato/mutación/estado/autoridad/retorno. Tabla §10 es inicial y no cierra superficies profundas ni variantes por grants. |
| INV-05 / P1 | Registros Owner incluyen simulaciones funcionales fuera de contratos vigentes; no certificar aplicabilidad de F/I/M por existir código demo. Clasificar cada una, conservar diseño útil y registrar deltas sin implementar nuevas capacidades. |
| INV-06 / P2 | Filas, fields, estados, overlays y selectores están duplicados entre originales y consumidores productivos. Clasificar reutilizar/adaptar/fusionar/reemplazar/excepción por semántica y consumidor, no por nombre ni victoria automática de Owner. |
| INV-07 / P2 | `SegmentedControl` productivo expone radiogroup; fuentes distinguen tabs/valor/filtros. Su gesto Owner no aparece equivalente en la implementación productiva inspeccionada. Contrato/teclado/gesto/contenido y selección rápida pendientes, no falla runtime demostrada. |
| INV-08 / P2 | Diferencias de tokens/tipografía/motion entre O/B/C/CURRENT; consolidación pendiente centralizada. Guía HP contiene historia y hallazgos, no aprobación de cada constante ni prueba actual. |
| INV-09 / P2 | Ocho exports UI y componentes inline no prueban suficiencia F01–F12. Faltan contratos/variantes/migración y evidencia por consumidor en Domain UI, feedback, comerciales, listas, filtros, formatos y overlays. |
| INV-10 / pendiente de contraste | Brechas backend-only históricas no deben repetirse sin revisar consumidores actuales. Disponibilidad Staff ya tiene consumidor `BookingAvailability`. `features/client-auth/api.ts:67` declara `associateGuestReservation`; búsqueda estática previa halló wrapper sin consumidor UI. No convertir ese hallazgo en aceptación o diseño funcional nuevo. |
| INV-11 / validación pendiente | Runtime de referencias/producto, permiso efectivo, UI/API/DB, motion temporal, responsive, reduced motion y dispositivo físico no ejecutados por esta unidad. Las seis raíces históricas/capturas/builds no sustituyen profundas ni recorrido actual. |

Estas prioridades organizan la revisión del inventario; no son auditoría de seguridad ni aprobación independiente. No se afirma ausencia de P0 por una inspección focalizada. Los registros C02 permanecen históricos; [ledger CES](ces-campaign-01.md) gobierna continuidad y no impide trabajo CES independiente de los cuatro POV.

## 12. Condición de continuación y revisión

1. Architect debe reconciliar unidades/equivalencias desde registros y dispatchers efectivos y asignar cada componente/variante a consumidores y familia; conservar lógica actual y coexistencia legacy temporal, sin reorganización masiva.
2. Completar por superficie los contratos funcionales/autoridad/datos/estado/retorno y clasificar simulaciones no aplicables; ninguna exclusión silenciosa para inflar cobertura.
3. EGM debe contrastar originales/correcciones por familia y composición; QA debe aportar recorridos actuales, variantes y evidencia dinámica independiente. El autor de este inventario no acepta su propia cobertura.
4. Orchestrator consolida los registros/gates relacionados de manera serializada. Este lote no escribe ledger, decisiones, checkpoint ni sesiones; no modifica prototipos, backend, producción ni PAW central y no hace commit.

Guías locales recuperadas durante la inspección: `apps/web/AGENTS.md`, documentación instalada `apps/web/node_modules/next/dist/docs/01-app/01-getting-started/03-layouts-and-pages.md` y `05-server-and-client-components.md` (secciones pertinentes), HP `AGENTS.md`. Next distingue layouts/páginas y límites server/client: no portar router hash/Vite ni estado de negocio a una biblioteca visual.

**CES-D05: PARTIAL. CES-D06: PARTIAL. T01.04: IN_PROGRESS / revisión requerida. Cobertura global, T01.02 runtime, freeze y G01: NO aceptados por este documento.**
