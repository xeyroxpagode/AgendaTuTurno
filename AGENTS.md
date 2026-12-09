# AgendaTuTurno — ejecución con PAW + PCS

Extiende las instrucciones globales; no las reemplaza.

- Contexto operativo: `.pcs/identity.md`, `.pcs/decisions/index.json`, `.pcs/roadmap.md`.
- Campaña activa: C02-RECOVERY. Autoridad y gates: `.pcs/design/c02-recovery-ledger.md`.
- Antes de escribir: comprobar worktree, rama, HEAD, status y cambios previos. Preservarlos.
- Fidelity First: recuperar los cuatro prototipos y aplicar las correcciones de Actor A; no reinterpretar mediante UI genérica.
- No modificar prototipos, producción ni PAW central; no push, merge, reset ni clean.
- No certificar comportamiento con inspección estática, compilaciones o capturas aisladas.
- Crítica y aceptación independientes, read-only; escrituras canónicas serializadas por el Orchestrator.
- Recuperar las guías de Next.js instaladas antes de modificar `apps/web`.
- Nuevos artefactos de contexto/evidencia en `.pcs/`; temporales pesados en `.tmp/`, sin versionarlos.
- Skills externas subordinadas al contrato explícito de Actor A, incluidos violeta, transferencia fiel y continuidad de ejecución.
