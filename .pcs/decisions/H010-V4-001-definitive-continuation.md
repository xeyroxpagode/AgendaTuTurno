# H010-V4-001 — Continuación definitiva sobre el worktree recuperado

- **Estado:** aprobada / vigente
- **Fecha:** 2026-12-11
- **Autoridad:** Actor A — H010 MASTER EXECUTION ORDER V4
- **Workspace:** `C:\Users\thega\Desktop\YoungKingZ-Cloud-Free-Deployment`
- **Rama:** `cloud/free-deployment`
- **HEAD al decidir:** `08ffd8c9f098da3edcbec2205be81725964416e2`

## Decisión

Continuar la implementación definitiva sobre el worktree local actual, preservando el progreso válido de Codex. El paquete V4 es la autoridad operativa vigente; los contratos H01–H09 y las decisiones ratificadas de producto permanecen invariantes.

## Justificación

El baseline de Codex y el estado actual comparten el mismo HEAD, pero el estado actual contiene 49 archivos trackeados modificados y 82 rutas untracked, incluidas tres piezas nuevas de producto (`reservation-state.ts`, `BarberAttendanceSupplies.tsx`, `ReceptionAttendanceCheckout.tsx`). Reemplazar, resetear o reinstalar el workspace destruiría avance no consolidado. El delta posterior se materializó sin tocar el worktree mediante un índice Git alterno en `.tmp/h010-v4/continuity/`.

## Restricciones

- No `reset`, `clean`, reclonado, push, merge, deploy, DNS, seeds/migraciones remotas ni Campaña 03.
- Un único runtime local; no contenedores duplicados.
- Un escritor por archivo y serialización de archivos compartidos.
- No declarar PASS sin evidencia runtime; aceptación final independiente obligatoria.
- No versionar `.private`, storageState, credenciales, `create-client-qa.json` ni logs de sesión.

## Consecuencias

- Se reutiliza el runtime, las cuentas QA y los scripts existentes tras inspección.
- El estado persistente se controla desde `CONTROL/CONTINUITY_CHECKPOINT.json` y `CONTROL/TODO_V4.md`.
- La aceptación y revisión final parten sin PASS y se actualizan con evidencia.
