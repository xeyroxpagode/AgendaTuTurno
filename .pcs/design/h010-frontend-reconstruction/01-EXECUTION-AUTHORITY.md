# H010 — Autoridad de ejecución y restricciones (DR00.04)

> Fuente: PCS vigente (`identity.md`, `roadmap.md`, `tech-debt.md`, `decisions/index.json`, `design/c02-recovery-ledger.md`, `design/ces-campaign-01.md`).

## 1. Autoridad de producto y experiencia (orden vinculante)

1. Últimas decisiones explícitas de Actor A.
2. Correcciones ratificadas: REC-D001 (Fidelity First) y REC-D002 (Feedback binding).
3. Decisiones históricas de diseño que continúen vigentes.
4. Prototipo original correspondiente a cada POV.
5. Reconciliación fundamentada entre prototipos.
6. Referencias complementarias autorizadas (HomePlus patrones técnicos, no identidad visual obligatoria).
7. Sistema CES existente cuando satisfaga las necesidades reales del TARGET.

## 2. Autoridad funcional (H01–H09 invariantes)

Las capacidades, restricciones, permisos, invariantes y reglas funcionales aceptadas entre H01 y H09 se preservan. Una referencia visual NO autoriza por sí misma:
- Agregar funcionalidad.
- Ampliar permisos.
- Cambiar reglas de negocio.
- Alterar movimientos financieros.
- Introducir efectos sobre inventario.
- Modificar semántica de reserva.
- Eliminar capacidades existentes.

## 3. Autoridad técnica

La factibilidad se comprueba sobre código real, contratos efectivos, tipos, endpoints, esquemas, dependencias, entornos, pruebas y comportamiento observable. No se usan informes antiguos como sustituto del análisis del código.

## 4. Restricciones de ejecución (dry run)

### Autorizadas
- Inspeccionar repositorio e historial.
- Recuperar documentación PCS.
- Leer archivos y código fuente.
- Analizar dependencias y referencias estáticas.
- Ejecutar herramientas diagnósticas.
- Arrancar prototipos originales y servicios locales.
- Inspeccionar frontend real en navegador.
- Inspeccionar capacidades backend existentes.
- Ejecutar consultas diagnósticas autorizadas.
- Utilizar datos QA aislados.
- Ejecutar pruebas diagnósticas no destructivas.
- Capturar imágenes, secuencias y evidencias.
- Medir geometría, estilos y comportamiento.
- Elaborar propuestas técnicas concretas.
- Escribir contratos, diagramas y pseudodiffs.
- Escribir scripts de comprobación documental aislados.
- Generar y actualizar documentación dentro del PCS.
- Utilizar especialistas y revisores independientes.

### NO autorizadas
- Modificaciones productivas al frontend.
- Reescribir componentes productivos.
- Sustituir composiciones productivas.
- Modificar reglas de negocio.
- Ampliar permisos.
- Aplicar migraciones remotas.
- Modificar datos reales de producción.
- Alterar prototipos originales.
- Crear quinta aplicación o frontend alternativo.
- Crear otro repositorio.
- Pushes, despliegues, Deploy Hooks.
- Cambiar configuración DNS.
- Generar cargos.
- Resets destructivos.
- Eliminar trabajo existente.
- Reconfigurar globalmente PAW, PCS, AXQE, OpenCode o proveedores de modelos.
- Iniciar Campaña 03.

## 5. Discrepancia de baseline documentada (DR00)

| Campo | identity.md / ces-campaign-01.md | Workspace actual (este dry run) |
|-------|----------------------------------|----------------------------------|
| Root | `C:\Users\thega\Desktop\YoungKingZ-H09-Implementation` | `C:\Users\thega\Desktop\YoungKingZ-Cloud-Free-Deployment` |
| Rama | `feature/h09-global-reporting-implementation` | `cloud/free-deployment` |
| HEAD inicial | `85db6012eb250eab6f73325a80c7ac68d0832361` | `7e866896845beb9886dc279fcd8ad2ab98548065` |
| Remote origin | `https://github.com/xeyroxpagode/YoungKingzBarber.git` | `https://github.com/xeyroxpagode/YoungKingzBarber.git` (igual) |
| Remote secundario | `h09-impl` → `C:\Users\thega\Desktop\YoungKingZ-H09-Implementation` | `h09-impl` → misma ruta local |

Estado del árbol de trabajo: limpio (sin cambios sin commit).
Cambios preexistentes protegidos: `apps/web/src/app/globals.css` (navbar active) y `supabase/config.toml` (local_smtp comentado), con SHA256 registrados en ledger C02.

Conclusión: el workspace actual es un derivado/cloud del mismo repositorio. El código efectivo a inspeccionar es el de `YoungKingZ-Cloud-Free-Deployment`. Los documentos PCS que declaran H09-Implementation como root se tratan como historia de referencia; la autoridad efectiva para este dry run es el workspace actual.

## 6. Protección del estado existente

No operaciones destructivas. No `git reset`, `git clean`, push, merge, reset ni clean. No crear ramas ni worktrees sin autorización. Stagear mediante rutas explícitas. Revisar siempre `git diff --cached --name-only`.

## 7. Límite de delegación

Máximo 3 niveles de profundidad de delegación. Una única sesión principal de trabajo. Agentes especializados temporales y reutilizables.

## 8. Criterio de calidad

Cada decisión material conserva: alternativas, evidencia, criterios, selección, justificación, impacto, consumidores, restricciones, verificación prevista.
