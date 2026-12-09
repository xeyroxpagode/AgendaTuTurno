# C02-RECOVERY — ledger operativo único

Estado de autoridad: **C02 — DESIGN ACCEPTANCE REJECTED / FIDELITY RECOVERY REQUIRED**.
Contrato activo: **FINAL CORRECTIVE EXECUTION / FRONTEND REPLACEMENT & SIMPLIFICATION**, Actor A. Actualizado: 2026-12-04. V3.0 se conserva como historia; su orden de preimplementación no bloquea la sustitución expresamente autorizada ahora.

## Fuentes y procedencia

| Fuente | Ubicación | Uso / límite |
|---|---|---|
| Producto | `C:\Users\thega\Desktop\YoungKingZ-H09-Implementation` | HEAD inicial `85db601`; inspeccionar runtime, no restaurar historia |
| Owner | `C:\Users\thega\Desktop\YoungKingZ-Owner-Design` | Read-only; `a03-o-r2-baseline`, HEAD `35aa650`, limpio; `src/app/App.tsx` |
| Barber | `C:\Users\thega\Desktop\YoungKingZ-Barber-Design` | Read-only; `design/barber-l8-final`, HEAD `44936c8`; `src/barber` efectivo untracked, preservar árbol presente |
| Reception | `C:\Users\thega\Desktop\YoungKingZ-Reception-Design` | Read-only; `design/reception-v1`, HEAD `44936c8`; `src/reception` efectivo untracked |
| Client | `C:\Users\thega\Desktop\YoungKingZ-Client-Design` | Read-only, sin Git; `src/client`, `src/engine`, `src/review` efectivos |
| HomePlus | `C:\Users\thega\Desktop\figma-app` | Comprobar identidad; extracción definitiva solo después de REC-G03 |
| Historia | `C:\Users\thega\Desktop\YKZ-H010-GLOBAL-EXECUTION` | Consulta selectiva, aceptación visual antigua reemplazada |
| PAW | `C:\Users\thega\AgenticWorkshop` | Infraestructura central read-only; [adopción](../architecture/paw-adoption.md) |
| HEX-01 | `C:\Users\thega\AppData\Local\hex\annotations\1796263966813-9c33502f28ba8057980aef68e540e39e.hexannotation` | 515829 ms; summary, annotation/transcript, 12 keyframes, MP4/WAV presentes |
| HEX-02 | `C:\Users\thega\AppData\Local\hex\annotations\1796264535498-ea7c74a4f5250208a55c293eb4c50e0d.hexannotation` | 317934 ms; mismos tipos de fuente |
| HEX-03 | `C:\Users\thega\AppData\Local\hex\annotations\1796309964875-c0172612682d1aa9ae024957a184ea55.hexannotation` | Prioridad vigente. Summary y contact sheet examinados; no se afirma escucha WAV ni reproducción continua |

La búsqueda inicial no localizó Hex; Actor A proporcionó su carpeta y se confirmó existencia. Ese bloqueo de localización quedó resuelto. Transcripción automática `parakeet_v3`: contiene errores; correlacionar palabras/frames antes de interpretar. No se afirma escucha de audio ni reproducción continua del video.

## Gates

| Gate | Estado | Evidencia / siguiente condición | Autoridad de aceptación |
|---|---|---|---|
| REC-G01 | PASS | [Comprobaciones y correcciones](../evidence/REC-G01-verification.md); auditor verificó recuperación fresca, hashes/parche, rutas, JSON e índice; segunda crítica realizada. Límite: sin contraste externo independiente de PAW central | Acceptance Auditor `ses_dc3ef829dffe51XXeCbNfrlu2B`; infraestructura local, no producto |
| REC-G02 | PASS | [22 críticas Hex + 6 grupos directos](c02-feedback.md), P2 corregido y revalidado; [segunda crítica y auditoría](../evidence/REC-G02-acceptance.md) | Product & UX `ses_dc61a6b6affeYI2Ny20mCr4I5V`; Acceptance Auditor `ses_dc3ef829dffe51XXeCbNfrlu2B` |
| REC-G03 | REVIEW_REQUIRED | [Resolución](../design/c02-four-pov-resolution.md) y [crítica/segunda crítica](../evidence/REC-G03-resolution-review.md); cobertura profunda incompleta y auditoría independiente no disponible | Auditor pendiente |
| REC-G04 | REVIEW_REQUIRED | [Biblioteca](../evidence/REC-G04-library.md) con consumidores reales, build/typecheck/navegador; sin auditoría independiente | Auditor pendiente |
| REC-G05 | REVIEW_REQUIRED | [Transferencia](../evidence/REC-G05-materialization.md) parcial verificada en QA, sin mutaciones ni variantes completas | Auditor pendiente |
| REC-G06 | REVIEW_REQUIRED | [Veredicto](../evidence/REC-G06-final-acceptance.md): FULL PASS no certificado; no C03 | Auditor humano pendiente |

## Registro trazable

Relación canónica: FEEDBACK → DECISION → SURFACE → COMPONENT → IMPLEMENTATION → TEST → EVIDENCE → ACCEPTANCE.
Decisiones vigentes: [REC-D001](../decisions/REC-D001-fidelity-first.md) y [REC-D002](../decisions/REC-D002-feedback-binding.md). Registro temporal: [feedback](c02-feedback.md).
Feedback temporal y resolución de superficies se agregan como tablas referenciadas, no como seis informes duplicados. Ninguna fila equivale a implementación o prueba.

## Estado inicial protegido

Dos cambios preexistentes: `apps/web/src/app/globals.css` (navbar active) y `supabase/config.toml` (local_smtp comentado). No se incluyen como trabajo propio.
SHA256 iniciales: globals.css `E6555A3A3D75AD79426F56F96997B2E57222D8E7137B803DD707169F83F4656F`; config.toml `2147F623FCE1735CF62387D2A069A492055F13C8F7132820766FE743A88C702E`.
Índice Git inicialmente vacío. Preservar cambios ajenos y no stagear por carpetas.

## Límites del checkpoint anterior (histórico)

Se implementaron y verificaron raíces/selector/navbar/contenido comercial; no se certifica cobertura profunda ni aceptación independiente de G03–G06. No se ejecutaron mutaciones de negocio. `PHYSICAL_DEVICE_NOT_TESTED`. No C03. No FULL PASS ni aceptación humana. Handoff: [C02-RECOVERY](../sessions/HANDOFF_C02_RECOVERY.md).

## Ejecución correctiva vigente — Reception primero

Implementado en producto, sin store fixture: cabecera e identidad contextual; Agenda Presentes/Próximos/Actividad; revisión editable Staff; selectores compartidos con Client; atención realizada vinculada a reserva sin inicio manual; Caja con acciones contextuales y pago mixto; Inventario Productos/Insumos por finalidad; Más con cuatro destinos y herramientas delegadas secundarias; cliente contextual sin repetir contacto; navegación raíz sin apilar módulos; tinta recortada en navbar y segmentados.

Extensiones mínimas de lectura: disponibilidad Staff autenticada con `bookings.create` reutiliza el motor existente con autoridad Staff; agenda proyecta atención vinculada con aislamiento y alcance de lectura; clientes publica contacto principal y detalle de contactos existente; lecturas financieras con filtros antes del límite y cursores compuestos ISO UTC con microsegundos; atenciones terminales sin venta activa. Sin migraciones nuevas de este mini-lote, ampliaciones de permisos ni cambios de reglas de dominio.

Evidencia real en `../evidence/c02-simplification/`: `reception-mutations.json` (reserva UI/API/DB, petición no recibida y replay original, llegada y atención sin venta/consumo automáticos); `reception-cash-runtime.json` (recorrido anterior: caja QA propia, egreso, venta desde atención, mixto, arqueo/cierre con diferencia cero); `reception-navigation-runtime.json` (Más→Clientes→reserva contextual). Nueva evidencia del 2026-12-04: `reception-checkout-recovery.json`, `reception-checkout-settled-loss.json`, `reception-checkout-settled-reload.json`, `reception-checkout-pending-replay.json`, `reception-financial-recovery.json`, `reception-read-regressions.json`; resultados, límites y dependencias en [correcciones R2](../evidence/c02-simplification/caja-correcciones-r2.md). Son recorridos específicos, no aceptación completa de Reception ni validación bancaria real.

Primera crítica independiente `ses_dc2a7fe8affePeTcbV4LP3d1gD`: R1_REQUIRED, 3 P1 + 3 P2. Segunda crítica efectiva: cinco hallazgos previos corregidos en código, rail parcialmente corregido y siete deficiencias materiales nuevas en Caja/Inventario/rail. Su reevaluación posterior cerró cinco por inspección y añadió un octavo hallazgo P1: un replay aceptado con resultado monetario no terminal podía desbloquear otro cobro. Se corrigió con bloqueo basado en resultado verificado y se probó en runtime; la reevaluación independiente final se lanzó al final del lote. Comparación externa del crítico limitada por permisos; no simular fidelidad ni aceptación. Dependencias P1 cerradas por contrato autorizado: `cash.close` puede leer sus sesiones y snapshots sin `cash.open` (`cash/queries.ts` usa `requireAnyCapability`); `checkoutId` deriva del `operation_id` en `checkout/commands.ts`, por lo que el replay real devuelve el mismo checkout sin segundo efecto. Se agregaron dos dependencias P2 sin corrección completa: intentos antiguos de reserva sin campo de Productos (normalizados en `BookingDirect.tsx`) y trascendencia de la intención de Productos entre sesiones (por ahora solo en sesión actual, documentado). No se modificaron permisos amplios ni comandos financieros.

| Gate | Estado actual | Relación REC / evidencia pendiente |
|---|---|---|
| S-G01 | R1_REQUIRED | REC-G03/G05/G06; raíces y recuperaciones focalizadas verificadas; dependencias P1, productos en reserva, profundas, mínimos mixtos/globales y reevaluación pendientes |
| S-G02 | NOT VERIFIED | Owner no extendido mientras S-G01 permanezca abierto |
| S-G03 | NOT VERIFIED | Barber no extendido mientras S-G01 permanezca abierto |
| S-G04 | NOT VERIFIED | Client comparte selectores, no se acepta experiencia comercial completa |
| S-G05 | R1_REQUIRED | REC-G04; consumidores reales, consolidación y revalidación restantes |
| S-G06 | R1_REQUIRED | Navbar/segmentados cambiados; muestreo disponible, falta cierre de motion/gestos/retorno |
| S-G07 | R1_REQUIRED | Rail medido en 320/360/375/390/430/768/1280/1440; diagnóstico de Más disponible; no certifica todas las profundas ni dispositivo físico |
| S-G08 | R1_REQUIRED | Recorridos UI/API/DB reejecutados tras la corrección final (cobro total con respuesta perdida, reanudación tras recarga, replay incierto bloqueado, múltiplos intentos, minimos, consumo y productos intención); 100 unit tests y 126 H05 en base QA vigente, builds API/Web exitosos. Idempotencia backend cerrada para replay. Se corrigió la sincronización de `checkout.confirmed_minor` al resolver dinero y se amplió `f46-closure.spec.ts`; pendiente de ejecución QA por ausencia de PostgreSQL/GoTrue tras el reinicio. |
| S-G09 | R1_REQUIRED | [Tercera crítica externa](../evidence/c02-simplification/tercera-critica-veredicto.md) recibida: sin P0, octavo hallazgo P1 cerrado, P2 abiertos. No PASS ni aceptación humana. |
| S-G10 | NOT VERIFIED | No publicación, push ni migración productiva; versión oficial intacta |

No FULL PASS, no aceptación artística humana, no C03. HEAD sigue `85db6012`; cambios locales sin stagear. Preservar todos los cambios previos, incluidos los de la sesión anterior.
