# C02 · Tercera crítica independiente (S-G01 / S-G09)

Agente: `egm-codebase-details`, sesión `ses_dae5c3f47ffemNhBXDfILQpvt2`, read-only. Fecha: 2026-12-07.

## Veredicto

- **S-G01: R1_REQUIRED.** No PASS. No BLOCKED: los P1 están corregidos en código y con evidencia focalizada; quedan P2 y falta aceptación humana/fidelidad contrastable.
- **S-G09: R1_REQUIRED.** La tercera ronda emitió veredicto, no PASS.
- **Octavo hallazgo P1: CERRADO por el crítico.** El replay con resultado monetario no terminal ya no desbloquea un nuevo cobro. Fundamento: `CheckoutPanel.tsx:203-230` fija `unconfirmed` antes de consultar el estado y lo conserva si no es terminal; `recoveryId` bloquea `prepareReview` y el botón; `money/commands.ts` conserva attempt `UNKNOWN/STARTED` mientras el dinero no sea `SUCCEEDED`; `operations.resolve` consolida a terminal. Evidencia `reception-checkout-pending-replay.json`: 2 POST, 1 checkout, 0 dinero confirmado, lista atrasada inyectada y resolución QA terminal.
- **P0:** ninguno.
- **P1:** ninguno abierto tras el cierre del octavo hallazgo.

## P2 pendientes

1. Contradicción documental: registro decía «no consultar sesiones sin `cash.open`» mientras el código y la dependencia N3 permiten `cash.open || cash.close`. **Corregido** en `caja-correcciones-r2.md`.
2. `money.resolve` actualizaba dinero pero no `checkout.checkouts.confirmed_minor`; el snapshot podía quedar «Confirmado $0». **Corregido** en `apps/api/src/modules/money/commands.ts` con actualización atómica de `status`, `confirmed_minor`, `revision` y `updated_at`; se amplió `tests/h05/integration/f46-closure.spec.ts:122-124` para exigir 5.000 confirmados en checkout. **Pendiente de ejecución QA**: el entorno actual no tiene PostgreSQL/GoTrue, por lo que la corrección queda verificada por tipos y código, no por runtime.
3. Intención de Productos no persiste entre sesiones (`sessionStorage`). Abierto; requiere decisión de alcance, no se simula.
4. Intentos antiguos sin campo `products` normalizados por inspección, sin replay runtime de intento pre-Productos.
5. Paginación probada con páginas de dos elementos; sin >100 ni escrituras concurrentes.
6. Tarjeta incierta/transferencias usan fixtures QA sintéticos; sin red bancaria real.
7. Sin contraste de fidelidad con los cuatro prototipos ni aceptación artística humana; Owner/Barber/Client siguen NOT VERIFIED.
8. Muestreo de navbar de una sola transición; sin reduced-motion, gestos, retorno de scroll ni dispositivo físico. S-G06/S-G07 permanecen R1_REQUIRED.

## Nit

`CheckoutPanel.tsx:330` tiene una condición inalcanzable (`unconfirmed && !recoveryId`) porque `recoveryId` ya incluye `unconfirmed`. No hay pérdida funcional: la rama `recoveryId` ofrece consulta/replay del original.

## Límites del crítico

Inspección estática de archivos y JSON; no ejecutó comandos, tests, build ni navegador. No afirmó verificación runtime propia. Proveedor disponible en esta ronda.

No se declara FULL PASS, aceptación humana ni C03.
