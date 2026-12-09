# PAW + PCS — adopción local

## Identidad y protección

Único root de escritura del proyecto: `C:\Users\thega\Desktop\YoungKingZ-H09-Implementation`.
Fuentes externas read-only: los cuatro `YoungKingZ-*-Design`, `figma-app`, `YKZ-H010-GLOBAL-EXECUTION`, PCS histórico y `C:\Users\thega\AgenticWorkshop`.
Fuente Hex autorizada expresamente por Actor A: `C:\Users\thega\AppData\Local\hex\annotations` (solo revisiones pertinentes).
Temporales: `.tmp/` dentro del proyecto; no copiar/versionar RAR, WAV o MP4 indiscriminadamente. Reglas declarativas no constituyen sandbox del SO.

Excepción inherente al worktree y a los commits locales autorizados: Git escribe metadatos en `YoungKingZ-Owner-Design/.git/worktrees/YoungKingZ-H09-Implementation` y objetos/refs en el common-dir `YoungKingZ-Owner-Design/.git`. Confirmados mediante `git rev-parse`. Solo a través de operaciones Git focalizadas; no habilita modificar archivos del prototipo Owner ni otros índices/worktrees. No nuevos worktrees/ramas.

Procedimiento manual de rutas: resolver ruta absoluta con `Path.GetFullPath`, comprobar pertenencia al root completo con separador final y comparación Windows case-insensitive, rechazar escapes `..` fuera del root; inspeccionar `ReparsePoint/LinkType/Target` en cada ancestro y destino antes de escribir. Si un enlace dirige fuera del root, detener esa escritura y pedir autorización. Verificación inicial: Desktop, root, `.pcs`, `.tmp` y derivados presentes sin reparse points. Repetir en nuevas carpetas; no atribuir protección dinámica al script central.

## PAW realmente recuperado

Se leyeron README, AGENTS/PDS, Capability Registry, Agent Registry, PCS, adaptador OpenCode y código de init/context/checkpoint/inspect/gates/governance central. No se modificó PAW central.

Verificado: `paw inspect fidelity-ui` falla en dispatcher (`paw/paw.ps1:44`, splat de caracteres). Fallback ejecutado: `& 'C:\Users\thega\AgenticWorkshop\paw\commands\inspect.ps1' -Tarea 'fidelity UI UX motion contexto QA'`: selecciona PRIME diseño/visual/interacción/critic/motion. No equivale a activar instrucciones; se recuperan explícitamente con skill/read.

Integración manual proporcional con `patch`: `init.ps1` no escapa paths Windows al construir JSON (`:159`, `:231`) y genera configuración de otra plataforma innecesaria; no se ejecuta ni se copia PCS histórico. `workspace-governance.ps1:21` mantiene roots del piloto; se usa el registro explícito de este documento sin alterar configuración global. `quality-gates.ps1` solo comprueba presencia de archivos; sus PASS no certifican REC-G01 ni producto. `checkpoint.ps1` contiene metadatos, no un backup de código; complementar con checkpoint narrativo y Git.

## Capacidades y asignación efectiva

- Orchestrator y Context Maintainer: sesión principal, perfiles centrales leídos; único escritor canónico.
- Exploración delegada read-only: fuentes de prototipos y arquitectura/QA por separado.
- Product & UX Designer: sesión independiente para Hex; perfil central e instrucciones PRIME.
- Crítico y Acceptance Auditor: sesiones read-only separadas, se convocan sobre evidencia de cada gate; no se declara independencia por cambiar el nombre de una respuesta.
- Herramientas: read/grep/glob, shell PowerShell, Git, ffmpeg/ffprobe y navegador OpenCode; Playwright del proyecto a comprobar en runtime.
- MCP: discovery ejecutado, sin resources/templates; no se confirma integración Hex automática. `routing.json` HEX-01 dice `keep: no page registration or local dev server`.

Skills recuperadas y aplicadas: cuatro PAW (root/contexto/decisiones/gates); PRIME product (actividad humana), functional integrity (invariantes/checkpoints), browser evidence (UI/API/DB), design critique (veto/refinamiento), visual (autoridad artística), interaction (contexto/borradores), motion (continuidad), continuous critic (Barber, exige memoria previa). Biblioteca externa leída: frontend-ui-engineering, accessibility-engineering y spec-driven-development.

## Conflictos resueltos por autoridad

El contrato ya proporciona alcance y gates: no abrir otra campaña ni detener la sesión después de redactar spec como recomienda la skill externa. No aplicar su prohibición genérica de copiar layouts al material propio expresamente autorizado por Actor A. No sustituir violeta por antipatrones genéricos; preservar foco y consecuencias por accesibilidad. No usar optimistic success para hechos económicos/físicos.

## Validación pendiente

Sesión fresca independiente recuperó identidad, arquitectura y autoridad correctas. Parseo JSON/root/decisiones, ignore, copias recuperables y preservación de hashes ejecutados: [evidencia](../evidence/REC-G01-verification.md). Primera crítica corregida y revalidada; segunda crítica/Acceptance Auditor aceptó REC-G01 para infraestructura local. Sin contraste externo independiente de PAW central por restricciones del perfil crítico; no se certifican comandos centrales ni calidad del producto.
