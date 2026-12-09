# REC-G01 — evidencia de adopción y corrección

Fecha: 2026-12-03. Responsable de estas comprobaciones: Orchestrator; no constituyen aceptación independiente.

## Comprobaciones ejecutadas

- `git rev-parse --show-toplevel`, branch, HEAD, status, worktrees y remotes: workspace H09 y HEAD `85db6012eb250eab6f73325a80c7ac68d0832361`, rama `feature/h09-global-reporting-implementation`.
- Git metadata: git-dir `C:/Users/thega/Desktop/YoungKingZ-Owner-Design/.git/worktrees/YoungKingZ-H09-Implementation`; common-dir `C:/Users/thega/Desktop/YoungKingZ-Owner-Design/.git`.
- Comparación del piloto: `YoungKingZBarber` tiene raíz/árbol Git distinto, rama `opencode/p1-recovered-handoff`, HEAD `86a7eb91aa06148d927a5f1c7f42511dd14f76cd`, mismo remote; PCS Vite histórico preservado sin cambios.
- `paw inspect fidelity-ui` vía dispatcher: FAIL reproducido por argumentos; ejecución directa `paw/commands/inspect.ps1 -Tarea ...`: selección PRIME disponible. No instalación ni activación automática inferidas.
- `paw/commands/context.ps1`: ejecución satisfactoria sobre PCS H09. Su lectura por PowerShell 5 sin `-Encoding UTF8` muestra mojibake; archivos UTF-8 recuperados correctamente por `read`/Node. Se usa recuperación selectiva explícita, no sus extractos truncados como fuente suficiente.
- Node parseó `decisions/index.json`, verificó `root === process.cwd()` y existencia de cada entrada: `PCS JSON/root/decisions OK`.
- `git check-ignore`: `.env`, `.tmp/probe.mp4`, `.pcs/sessions/logs/probe.log`, `probe.secret`, `probe.credential` y `credentials.json` ignorados. No se abrieron credenciales.
- `Get-Item`: Desktop, root H09, `.pcs`, `.tmp` y `.tmp/c02-recovery` sin `ReparsePoint`, LinkType ni Target. Esto comprueba las rutas inspeccionadas, no aislamiento general del SO.
- `git diff --check`: sin errores (advertencia normal LF/CRLF en `.gitignore`). Índice Git vacío.
- Navegador OpenCode disponible: apertura real de `http://127.0.0.1:3100/`, snapshot y captura; no valida todavía fidelidad ni funciones.
- ffprobe: ambos MP4 H.264, 1920×1072, duraciones 515.292867 y 317.418767 s; audio separado. `scripts/c02-recovery-media.py`: 103 + 63 muestras cada 5 s, 15 hojas en `.tmp/c02-recovery`, todas inspeccionadas. No reproduce audio ni video continuo.

## Primera crítica independiente

Sesión `ses_dc6189b4cffeOHza2pH4BPiOV1`, egm-codebase-details, read-only. Veredicto BLOCKED; no P0. Hallazgos P1: excepción de metadatos Git/roots y respaldo recuperable no demostrado; P2: checkpoint central serializa objeto PowerShell en 16380 líneas. Además denegación de lectura externa impidió contraste de PAW.

Correcciones:

1. Excepción de metadatos y procedimiento de rutas explícitos en [adopción](../architecture/paw-adoption.md). No habilita escribir código en prototipos.
2. Copias byte a byte y parche binario de **solo dos cambios previos** guardados en `.tmp/c02-recovery/preexisting/`. SHA256 de originales y copias idénticos a los iniciales del ledger. Recuperación manual posible; no ejecutada sobre archivos del usuario.
3. Checkpoint defectuoso generado por esta sesión eliminado; [checkpoint mínimo](../sessions/checkpoints/c02-recovery.json) reemplaza metadatos, sin afirmar restauración automática.
4. Actor A autorizó expresamente lectura externa por revisores de PAW y metadatos compartidos después de la denegación. Reintentar únicamente con esa autorización, nunca sortear un nuevo rechazo.

## Revalidación y aceptación independiente

El crítico revalidó las tres correcciones sin nuevos P0/P2/P3, pero mantuvo BLOCKED para contraste externo: su perfil `.opencode/agents/egm-codebase-details.md:8–18` deniega ese acceso. No se sorteó la denegación.

Acceptance Auditor independiente `ses_dc3ef829dffe51XXeCbNfrlu2B` revisó únicamente workspace/evidencia local, hizo segunda crítica de detalle y emitió **PASS REC-G01, exclusivamente infraestructura local**. Confirmó por sus herramientas: Git root/rama/HEAD, recuperación fresca, parseo JSON y roots, enlaces, hashes y comparación byte a byte de copias/originales, parche limitado a dos archivos; `git apply --reverse --check` satisfactorio sin aplicar restauraciones, rutas sin reparse points, ignore, índice vacío y diff check.

Sin P0/P1 materiales locales pendientes. Límite P2 explícito: no reprodujo comandos centrales ni contrastó archivos centrales; sus ejecuciones siguen atribuidas al Orchestrator. No se certifica PAW central, producto, G02–G06 ni aceptación humana. P3 de sincronización documental resuelto registrando este dictamen, ledger y checkpoint. El contexto aún no fue recuperado desde otro clon; no se afirma backup remoto.
