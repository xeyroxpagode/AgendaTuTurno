# CES · R02 — ejecución correctiva en curso

Autoridad: mandato Actor B `R02 — COMPREHENSIVE EXPERIENCE SYSTEM COMPLETION`, recibido en la sesión de continuación del 2026-12-08. Complementa íntegramente el maestro V1.0; no autoriza Campaña 02/03.

## Estado vinculante

**G01 REOPENED / R1_REQUIRED. FULL PASS anterior rechazado.** Las tablas PASS anteriores de `ces-acceptance-record.md` no son autoridad. La autoevaluación no es revisión independiente. Siete/ocho ejemplos de contratos no cubren todas las composiciones. Una llamada API en E2E-05 no certifica inasistencia desde interfaz.

No se certifican migraciones/seed por exit code histórico: el seed duplicado falló y falta reconciliación de esquema/historial. No se afirma ausencia de exposición histórica de credenciales.

## Baseline recuperado

- Git root canónico confirmado; rama `feature/h09-global-reporting-implementation`; HEAD `85db6012eb250eab6f73325a80c7ac68d0832361`; índice vacío.
- Cambios existentes de API, contratos, frontend, pruebas, Supabase, PCS y artefactos preservados. Baseline original: `.tmp/ces-campaign-01/baseline/manifest.json`; no regenerar ni sobrescribir.
- Puertos escuchando: 3100, 4100, 5311–5315, 55321/55322. Esto demuestra listeners, no salud funcional ni fidelidad.
- Se recuperó completo el maestro (2838 líneas), identidad/decisiones/roadmap/deuda, ledger histórico, inventario/reconciliación CES, reglas web y guía Next instalada para Client Components.

## Ownership y dependencias activas

| Unidad | Perfil / sesión | Escritura | Entrega / revisión |
|---|---|---|---|
| R02-QA-H03-05 | Orchestrator como Implementation + QA | `tests/h03/e2e/staff-agenda.spec.ts`, `tests/ces/live.config.ts`; frontend solo si se reproduce defecto | Restaurar UI completa, feedback + DB + autorización; revisión técnica independiente posterior |
| R02-AUDIT-ACCESS | Acceptance Auditor `ses_da91ac3c0ffeL4XKfBYLNm0ZBx` | read-only | Contraste obligaciones/evidencia y acceso real; no sustituye GF06 |
| R02-SUR-BR | Architect + Product/UX `ses_da91a967bffeJi1AaB5R1znLrV` | read-only; Orchestrator consolida | Inventario/acciones Barber+Reception y contratos concretos; EGM separado después |
| Contexto y consolidación | Orchestrator / Context Maintainer | `.pcs/` serializado | Preservar historia y corregir afirmaciones activas sin inventar aceptación |

## Criterios del mini-lote E2E-05

1. Login de Reception y selección del día mediante controles visibles.
2. Abrir reserva aislada; llegada vía UI; feedback en diálogo y estado Presente.
3. DB confirma CONFIRMED, un ARRIVAL_REGISTERED y allocation ACTIVE.
4. Inasistencia vía `No se presentó` → motivo → `Confirmar`; feedback y estado Ausente.
5. DB confirma NO_SHOW/no_show_at, allocation RELEASED y un NO_SHOW_CONFIRMED.
6. Sin llamada directa API como sustitución; conservar E2E-06 con denegación 403.
7. Reejecutar suite completa y revisión independiente; no inferir GF05 global de esta suite.

Ejecución visible: `pnpm exec playwright test --config tests/ces/live.config.ts tests/h03/e2e/staff-agenda.spec.ts --project mobile-390 --headed`. `HEADLESS=false` no tiene efecto en la configuración original, por lo que no acredita ventanas visibles históricas.

## Gates complementarios

GF01–GF06: NOT VERIFIED a nivel integral. Denominadores de decisiones/componentes/patrones/superficies/interacciones todavía no reconciliados; no emitir porcentajes globales. Continuar ingeniería, contratos y runtime en paralelo con lecturas independientes; no detener al superar esta suite.
