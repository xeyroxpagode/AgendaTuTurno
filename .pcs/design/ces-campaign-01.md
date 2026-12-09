# H010 — Canonical Experience System · Campaña 01

Fecha de activación: 2026-12-07. Autoridad: Actor A ratificó íntegramente `H010_CES_CAMPANA_01_MASTER_EXECUTION_V1.0.md`, §§00,22–24 prevalecen. **Ejecución autorizada, aceptación pendiente.** No Campaña 02/03, producción, push, merge ni despliegue.

## Baseline efectivo · CES-D01 (parcial)

- Root único: `C:\Users\thega\Desktop\YoungKingZ-H09-Implementation`, confirmado mediante Git y PCS.
- Rama: `feature/h09-global-reporting-implementation`; HEAD inicial `85db6012eb250eab6f73325a80c7ac68d0832361`. No volver al HEAD histórico ni crear worktree/rama.
- Origin real: `https://github.com/xeyroxpagode/YoungKingzBarber.git`. Discrepa de la URL histórica `AgendaTuTurno`; identidad efectiva reconciliada por `.pcs/identity.md`, arquitectura monorepo y handoff coincidentes. No cambiar remote.
- Sesión inicialmente abierta en `stellar-garden`, detached HEAD `35aab9e`; trasladada al root PCS sin escribir allí.
- 187 archivos preexistentes modificados/untracked protegidos, sin incluir el nuevo capturador CES. Índice Git vacío. Copia local ignorada, hashes y parche: `.tmp/ces-campaign-01/baseline/manifest.json`, `files/`, `preexisting.patch`. No backup externo ni restauración automática. No incluir estos cambios ajenos en commits CES.
- Handoff recuperado íntegramente: `.pcs/sessions/HANDOFF_C02_RECOVERY.md`, ledger, checkpoint C02. Resultados históricos NO constituyen pruebas CES. P2, fidelidad, motion y entorno QA pendientes continúan visibles.
- Capacidades efectivas: herramientas Git/read/grep/glob/patch/shell, Python 3.12, 7-Zip 26, ffmpeg/ffprobe, pnpm, navegador OpenCode conectado (lista vacía, no error), subagentes independientes operativos. Resolver PAW ejecutado mediante `paw/commands/inspect.ps1`, selección PRIME. No reconstruir PAW.
- `.pcs/architecture/paw-adoption.md` conserva gobierno de roots y excepción de metadatos Git. Nuevas extracciones pesadas solo `.tmp/ces-campaign-01/` ignorada. Fuentes originales read-only.

## Autoridad y contradicciones

1. Contrato CES ratificado y mensaje actual: alcance, límites, 10 tareas y 19 objetos; no otra propuesta.
2. `LAMASIMPORTANTE.rar`: prioridad máxima para correcciones explícitas; extraído con 7z, 31 archivos, sin error. Metadatos: 650174 ms, offset 237 ms; 12 keyframes. Contact sheet inspeccionado. Transcripción automática recuperada; no afirmar escucha WAV ni reproducción continua.
3. `ELRESTO.rar`: extraído con 7z, 102 archivos, cuatro revisiones (incluye 2026-12-05 no cubierta por el ledger antiguo). Procesamiento detallado en curso.
4. Prototipos autoridad de composición aprobada; no ganador universal Owner; HomePlus solo patrones autorizados. H01–H09 autoridad funcional.
5. CURRENT autoridad técnica, no estética automática. PCS C02 es historia reutilizable, **no orden de iniciar Campaña 02 ni freno a unidades independientes de CES**. Su restricción de extender POV después de Reception corresponde al contrato anterior; el nuevo contrato ordena CES en los cuatro contextos con aceptación independiente.

Los comentarios de anotación no autorizan cambiar lifecycle, grants o backend. La preferencia por flujo de cobro directo exige mantener hechos de negocio existentes. Autonomía de composición localizada no equivale a aprobación artística humana.

## Ownership y ejecución progresiva

| Unidad | Responsable | Escritura | Dependencia / revisor |
|---|---|---|---|
| CES-T01-BASELINE | Orchestrator + QA delegado | Orchestrator `.pcs`, capturador `scripts/ces-baseline.py`; QA sin escritura | baseline antes de frontend; Acceptance Auditor independiente |
| CES-T02-SOURCES | Product & UX delegado | sin escritura; devuelve fuentes/timestamps/decisiones | originales y adjuntos; EGM independiente |
| CES-T04-INVENTORY | Explore delegado | sin escritura; devuelve símbolos/superficies/tokens | PCS/prototipos/producto; Architect independiente |
| CES-T05…T09-ENGINEERING | Orchestrator / especialistas por lote explícito | todavía no asignada una familia; fundamentos centralizados | recuperación + contratos por familia antes de edición; QA + EGM |
| CES-T10-ACCEPTANCE | Acceptance Auditor independiente | read-only; Orchestrator consolida informe sin alterar veredicto | objetos materiales y evidencia vigente |

Los tres especialistas de recuperación son sesiones separadas efectivas, no alias del implementador. No escriben archivos compartidos. Cada familia posterior requiere objetivo, fuentes, ownership, consumidor, pruebas y crítica propios.

## Estado de paquetes

| Paquete | Estado | Próximo resultado exigido |
|---|---|---|
| T01.01 | IN_PROGRESS | runtime/QA cuatro POV y baseline técnico reproducible |
| T01.02 | IN_PROGRESS | referencias audiovisuales + código/runtime originales + Source Registry |
| T01.03 | IN_PROGRESS | reconciliar correcciones nuevas y rechazados con procedencia |
| T01.04 | IN_PROGRESS | denominador de superficies/componentes/variantes/capacidades |
| T01.05 | NOT_STARTED | arquitectura y contratos, sin biblioteca paralela |
| T01.06 | NOT_STARTED | F01–F12 y ampliaciones por cobertura; consumidores reales tempranos |
| T01.07 | NOT_STARTED | motion/continuidad/foco/reduced motion observados |
| T01.08 | NOT_STARTED | contratos microscópicos de todas las superficies, navegación/permiso/responsive |
| T01.09 | NOT_STARTED | integraciones reales UI/API/DB, pruebas, performance y regresión |
| T01.10 | NOT_STARTED | aceptación independiente, correctivos, checkpoint y G01 |

## Objetos y aceptación

CES-D01 parcial aquí; CES-D02–D19 pendientes de consolidación/materialización (ninguno aprobado por mera presencia). Registro estructurado: `.pcs/sessions/checkpoints/ces-campaign-01.json`. Mantener 28 condiciones G01 y totalidad de subtareas del contrato como denominador, no marcar PASS por build.

Próxima acción: consolidar resultados de recuperación, abrir prototipos/runtime, aceptar contratos iniciales por familia y comenzar componentes con consumidores del frontend real. No cierre global ni FROZEN emitidos.
