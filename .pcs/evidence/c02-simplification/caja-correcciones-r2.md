# Reception — correcciones de Caja tras segunda crítica

Fecha: 2026-12-04. Estado: **R1_REQUIRED**, no aceptación de S-G01 ni publicación. Actualizado con cierre de dependencias N3 y pendientes de Reception.
Árbol local: `feature/h09-global-reporting-implementation`, HEAD `85db6012eb250eab6f73325a80c7ac68d0832361`, con cambios sin stagear. No publicación ni commit de aceptación.

## Autoridad y alcance

Contrato activo y fuentes: [ledger](../../design/c02-recovery-ledger.md). Este registro no reemplaza la segunda crítica ni convierte decisiones técnicas en aceptación humana. Mini-lote: conservar capacidades, completar Reception y cerrar dependencias. N1/N2 en frontend; N3 mínimo autorizado por Actor A: lectura compuesta para `cash.close` y derivation de `checkoutId` desde el `operation_id`. Sin esquema nuevo, sin grant amplio y sin reglas financieras alteradas.

Hallazgos de origen: segunda crítica read-only de `ses_dc2a7fe8affePeTcbV4LP3d1gD`, siete deficiencias materiales. El crítico examinó código, capturas y JSON aportados; no ejecutó aquellos recorridos ni pudo contrastar los prototipos externos. Su reevaluación posterior cerró cinco deficiencias por inspección, mantuvo dependencias P1, dejó los mínimos mixtos sin runtime y añadió un octavo hallazgo P1. Un primer intento de reevaluar ese último hallazgo terminó con `subscription_sharing_usage_limit_exceeded`; se reintentó al final del lote. Hasta que exista veredicto externo, **no hay cierre independiente**. No sustituir esa revisión por la evaluación del propio implementador.

## Correcciones y límites

| Hallazgo | Corrección efectiva | Evidencia / límite |
|---|---|---|
| Checkout sin salida tras 404 e identidad retenida | DTO e identidad en `sessionStorage`, scoped por negocio/rol/venta; consulta original, replay manual sólo tras 404 de esa consulta; normalización de `responseBody` mediante detalle de checkout; entrada contextual para retomarlo tras recarga; identidad liberada tras resultado terminal | [Checkout](reception-checkout-recovery.json): petición no recibida, replay idéntico, parcial con respuesta perdida, reload, consulta sin segundo POST y nuevo cobro legítimo del saldo; [cobro total](reception-checkout-settled-loss.json) y [reanudación tras recarga](reception-checkout-settled-reload.json): un solo POST. No prueba banco real |
| Una fuente de Caja bloquea todas las demás | `Promise.allSettled`; no consultar sesiones sin `cash.open` **ni `cash.close`**; no presentar falta de lectura como caja cerrada, saldo ausente ni movimientos inexistentes | [Lecturas](reception-read-regressions.json): 403 **inyectado** en red, pendientes y nueva venta disponibles. La lectura compuesta para `cash.close` quedó cerrada en backend por autorización mínima, sin permiso de apertura ni movimientos |
| Ventanas recientes tratadas como conjuntos completos | Sesiones OPEN y pendientes filtrados antes del límite, cursores compuestos; atenciones terminales sin venta activa (`unbilled`), no sólo las de hoy; checkout contextual consulta su venta directamente, incluso saldada | Comparación API/DB con páginas de dos elementos: 7 cajas cerradas, 11 checkouts y 20 atenciones sin venta. Filtro PARTIAL sólo encontró conjunto vacío; no certifica caso denso de ventas parciales ni carga mayor de 100 |
| “Seguir trabajando” desmonta borrador | Mantener operación montada y ocultarla sólo durante confirmación de salida | [Finanzas](reception-financial-recovery.json): cantidades, fondo inicial y nombre conservados |
| Ingreso e historial perdidos | Ingreso secundario contextual; consulta CLOSED independiente; reutilizar `CashDetail` de Finanzas para conteo, esperado, motivo y movimientos | Mismo recorrido: ingreso persistido, caja QA propia cerrada con diferencia cero; historial abierto desde Caja y detalle consultado |
| Mínimos reinterpretados en Inventario | Mostrar criticidad de backend en vez de comparar saldo de una finalidad con mínimos globales/de ubicación | Corregido en código; casos específicos mixtos y mínimos globales **NOT VERIFIED** en este mini-lote |
| Rail 360–375 incompatible | Alinear columnas y visibilidad hasta 375 px | Geometría runtime verificada en 320/360/375/390/430/768/1280/1440; capturas específicas 360 y 375. Sin dispositivo físico |

La prueba de paginación reprodujo un defecto adicional del parche: el cursor devolvía fecha PostgreSQL (`YYYY-MM-DD HH:mm:ss.ffffff+00`) y la página siguiente era rechazada con 400 por el validador ISO. Se serializan las fechas de cursor como ISO UTC de seis decimales, sin perder microsegundos ni cambiar el instante. La reejecución completó todas las páginas del dataset contrastado. No es certificación de aislamiento bajo escrituras concurrentes ni prueba de carga.

## Octavo hallazgo: replay con resultado monetario no terminal

La reevaluación del crítico dedujo que un replay aceptado con tarjeta incierta o transferencia pendiente podía borrar el intento durable antes de confirmar el resultado y dejar habilitada una nueva revisión. No afirmó duplicación observada. Corrección aplicada en `CheckoutPanel`: `unconfirmed` bloquea la revisión con independencia del DTO guardado y de la lista de cobros; `acceptResult` unifica la respuesta normal y el replay, establece el bloqueo **antes** de consultar el estado y lo conserva si la consulta está pendiente o falla. Sólo un estado terminal verificado libera la identidad.

Recorrido [reception-checkout-pending-replay.json](reception-checkout-pending-replay.json): tarjeta QA `UNKNOWN`, primer POST no recibido, consulta 404, replay con la misma identidad y respuesta aceptada; la lista `saleCheckouts` se forzó a `[]` para aislar el bloqueo local de un refetch. No reaparecieron los botones “Revisar cobro” ni “Confirmar cobro”; un `requestSubmit()` directo del formulario tampoco habilitó un segundo envío. Con la comprobación posterior se registraron dos POST en total —el primero abortado y el replay—, un checkout persistido y cero dinero confirmado. La captura queda en `reception-checkout-replay-incierto-bloqueado-390.png`. El fixture incierto se resolvió desde la UI con `PROVEN_FAILED`, `operations.resolve` y evidencia sintética explícita; la resolución terminal se verificó en la base (intento, dinero y checkout). No hubo red bancaria real, cambio de permisos ni modificación backend.

El bloqueo está verificado por recorrido propio y por inspección interna. El primer reintento de reevaluación independiente falló por límite de uso del proveedor; se lanzó un segundo al final del lote. Hasta que se registre su veredicto, sigue **sin cierre externo** y no se declara PASS.

## Dependencias cerradas y pendientes

1. **CERRADO · N3 autorizado · idempotencia de checkout:** `checkoutId` se deriva del `operation_id` en `apps/api/src/modules/checkout/commands.ts`; el mismo payload e identidad devuelven el mismo checkout y no repiten entrega ni otros efectos posteriores. El replay real en QA pasó de `409` a HTTP 200 sin segundo efecto ([reception-checkout-recovery.json](reception-checkout-recovery.json)); la regresión `c02-checkout-replay.spec.ts` comprueba actor distinto, una sola money operation, un solo movimiento de caja y un solo checkout. No se cambió el esquema ni se relajó la autoría.
2. **CERRADO · N3 autorizado · lectura para cerrar:** `requireAnyCapability` permite `cash.open` **o** `cash.close` para listar sesiones y consultar snapshots; abrir y mover efectivo siguen exigiendo sus capacidades propias. `c02-cash-close-read.spec.ts` verifica al actor con sólo `cash.close` y la negativa a quien no tiene ninguna de las dos. La UI volvió a ofrecer lectura y cierre a ese operador.
3. **CERRADO en runtime focalizado:** varios intentos durables ([reception-checkout-multiple.json](reception-checkout-multiple.json)), reanudación tras recarga ([settled reload](reception-checkout-settled-reload.json)), mínimos globales/por ubicación con finalidad mixta ([minimums](reception-inventory-minimums.json)), consumo declarado desde el detalle ([consumption](reception-inventory-consumption.json)) y Productos como intención en la reserva que se precargan en la venta ([products](reception-booking-products.json)).
4. **PENDIENTE:** veredicto independiente del cierre final; fidelidad con los prototipos y aceptación humana; cobertura de más de 100 elementos por fuente, tarjeta incierta con red real y otros POV. No extender Owner/Barber/Client antes de cerrar Reception.

## Pruebas ejecutadas

| Comprobación | Resultado observado | Alcance |
|---|---|---|
| `pnpm --filter @youngkingz/web typecheck` | Sin errores; reejecutado tras la corrección final | Tipos, no runtime |
| `pnpm --filter @youngkingz/api typecheck` | Sin errores | Tipos, no runtime |
| oxlint focalizado sobre Caja, detalle compartido, checkout, hook, adaptadores, Inventario y consultas afectadas | Sin warnings; reejecutado tras la corrección final | No lint global |
| `pnpm exec vitest run tests/h01/unit tests/h03/unit tests/h04/unit tests/h05/unit tests/h06/unit` | 100 tests / 13 archivos aprobados | No demuestra por sí solo experiencia ni recuperación |
| `pnpm exec vitest run tests/h05/unit tests/h05/integration` sobre `youngkingz_h05_c02close_20261202` | 126 tests / 19 archivos aprobados, incluidos los dos nuevos de C02 | La base por defecto del `.env` tiene esquema antiguo y no es válida para esta suite; no se migró |
| Build API y Web con `YKZ_WEB_DIST_DIR=.next/c02-simplification-build` | Exitosos; Web reejecutado tras la corrección final | Build separado; no despliegue ni aceptación visual |
| `reception-mutation.cjs` | 3 checks, sin errores JS; reejecutado tras la corrección final | Reserva/llegada/atención QA, sin venta ni consumo automáticos |
| `reception-checkout-recovery.cjs` | 3 checks UI/API/DB; sin errores JS; replay backend HTTP 200 sin segundo efecto | Transferencias/evidencias sintéticas, tres cobros suman exactamente el total |
| `reception-checkout-multiple.cjs` | 1 check UI/API/DB, sin errores JS, dos POST totales | Dos intentos durables listados, elegidos y recuperados sin duplicar |
| `reception-inventory-minimums.cjs` | 1 check UI/API, sin errores JS | Mínimo global insuficiente, global suficiente y mínimo por ubicación con uso mixto |
| `reception-inventory-consumption.cjs` | 2 checks UI/API/DB, sin errores JS | Detalle desde raíz Reception y consumo declarado vinculado a atención, sin venta automática |
| `reception-booking-products.cjs` | 2 checks UI/API/DB, sin errores JS | Productos como intención en revisión y precarga en la venta desde atención |
| `reception-checkout-settled-loss.cjs` | 1 check UI/API/DB, sin errores JS, un solo POST | Cobro totalmente saldado con respuesta perdida y consulta en la misma sesión |
| `reception-checkout-settled-reload.cjs` | 1 check UI/API/DB, sin errores JS, un solo POST | Cobro saldado con respuesta perdida, recarga, entrada contextual y consulta del original |
| `reception-checkout-pending-replay.cjs` | 2 checks UI/API/DB, sin errores JS, dos POST totales | Replay incierto bloqueado; resolución QA autorizada; lista atrasada inyectada |
| `reception-financial-recovery.cjs` | 7 checks UI/API/DB, sin errores JS; reejecutado tras la corrección final | Apertura/egreso recuperados, borradores, ingreso, cierre e historial; otras sesiones intactas |
| `reception-read-regressions.cjs` | 13 checks, sin errores JS; reejecutado tras la corrección final | Rail, páginas API/DB y fallo de una fuente; no equivale a roles alterados |
| `git diff --check` | Sin errores de whitespace; avisos LF/CRLF | Árbol completo, no descarta cambios previos |

Scripts de QA en `.tmp/c02-simplification/`, ignorados y sin versionar. No imprimir credenciales, tokens, cookies ni referencias privadas de pagos. Las capturas corresponden a QA sintético y navegador emulado.

## Revisión semántica del mini-lote (no independiente)

| Pregunta WS-G | Resultado concreto |
|---|---|
| 1. Actividad aún incómoda | La lectura para cerrar ya está resuelta; quedan fidelity/aceptación y otros POV |
| 2. Protagonismo innecesario | Ingreso e historial quedan secundarios; no reinstalar pestañas técnicas |
| 3. Texto eliminable | Mensajes de recuperación se conservan porque explican la siguiente acción segura |
| 4. Acción fuera de contexto | Historial vuelve a estar en Caja; detalle conserva sus datos financieros |
| 5. Trabajo repetido | Borradores no se desmontan al continuar; replay conserva DTO, no pide recrearlo; varios intentos se eligen sin rehacerlos |
| 6. Contexto perdido | Cobro parcial recuperado conserva venta y permite nueva identidad legítima; cobro total con respuesta perdida se consulta en la misma sesión y, tras recargar, se retoma desde una entrada contextual sin exponer el identificador |
| 7. Consistencia | Un solo `CashDetail` para nueva composición y Finanzas existente; normal y replay comparten `acceptResult` |
| 8. Transición insuficiente | No se reevalúa motion completo en este mini-lote |
| 9. Error sin recuperación natural | 404 inicial resuelto por replay manual del original; resultado incierto tras replay queda bloqueado; replay backend ya devuelve el mismo recurso |
| 10. Capacidad desaparecida | Ingreso, historial, mínimos, consumo y Productos intención recuperados y recorridos |
| 11. Información ambigua | Falta de lectura se presenta desconocida, no cerrada ni cero; pendientes muestran el cliente aunque la atención ya tenga venta |
| 12. Operación no comprobada | Banco real, más de 100 elementos por fuente,Variants de tarjeta y fidelidad con prototipos |
| 13. PASS excesivo | No se concede PASS a S-G01, S-G08 ni veredicto externo; la segunda reevaluación está en curso |
| 14. Alternativa material | Recuperar por consulta + replay original frente a generar intento nuevo: se elige la primera; los productos son intención en el turno, nunca venta/compromiso; el detalle de caja se reutiliza en vez de duplicarse |
| 15. Impedimento de aceptación | Sin veredicto externo, fidelidad contrastable ni aceptación humana; no publicación |

No hay freeze, FULL PASS ni aceptación humana. La reevaluación independiente puede reabrir correcciones; el último intento no pudo ejecutarse por límite de uso del proveedor de subagentes. Los casos no ejecutados siguen pendientes aunque el código compile y los recorridos propios pasen.
