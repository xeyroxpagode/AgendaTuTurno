# Plan de cutover y eliminación de legacy (DR-D17)

> Estrategia de sustitución segura: Implementación TARGET → migración de consumidores → comprobación funcional → eliminación de implementación sustituida → regresión. No dejar eliminación de legacy como actividad indefinida.

## 1. Clasificación de código CURRENT

| Clasificación | Criterio | Ejemplos |
|---------------|----------|----------|
| Lógica funcional válida | Código que satisface necesidades definitivas | Clientes API, hooks de operación, validaciones de dominio |
| Presentación válida | UI que coincide con TARGET | Componentes CES con consumidor real (9 de 39) |
| Presentación incompatible | UI estructuralmente incompatible con TARGET | Shell raíz, navegación por POV, algunas composiciones de superficie |
| Implementación duplicada | Mismo componente con nombres diferentes | Detectar en DR05 |
| Componente redundante | Componente sin necesidad en TARGET | 30 componentes CES M3 sin consumidor (evaluar individualmente) |
| CSS obsoleto | Estilos en conflicto con tokens | globals.css, unified.css overrides |
| Import innecesario | Imports no usados | Detectar en lint/typecheck |
| Export innecesario | Exports sin consumidor | 30 componentes CES sin consumidor |
| Código aparentemente muerto | Sin consumidores estáticos ni dinámicos | Verificar antes de eliminar |
| Ruta redundante | Ruta que no corresponde a superficie TARGET | Detectar en inventario de rutas |
| Artefacto histórico | Archivos de sesiones previas no usados | Documentar, no eliminar sin verificación |

## 2. Legacy Register (elementos candidatos a retiro)

Cada elemento se registra con: archivo, símbolo, responsabilidad, consumidores estáticos, consumidores dinámicos, dependencias, solución TARGET, estrategia de migración, momento de sustitución, precondiciones de eliminación, verificación, impacto, rollback.

**Ejemplos iniciales (pendiente de completar en DR10):**

| Elemento | Archivo | Símbolo | Responsabilidad | Consumidores estáticos | Consumidores dinámicos | Solución TARGET | Estrategia | Momento | Precondiciones eliminación | Verificación | Impacto | Rollback |
|----------|---------|---------|-----------------|----------------------|----------------------|-----------------|------------|---------|--------------------------|------------|----------|----------|
| Navbar active override | `apps/web/src/app/globals.css` | (CSS rule) | Estilo de navbar activo | Ninguno (CSS global) | Todas las páginas | Tokens en ces-components.css | ADAPT | Tras DR-TF-009 | DR-TF-009 completado y typecheck PASS | Inspección visual de navbar | Medio (afecta todas las páginas) | Restaurar SHA256 registrado |
| Motion override 300ms | `apps/web/src/app/unified.css` | (CSS rule) | Token de motion | Ninguno (CSS global) | Todas las páginas con animación | --duration-spatial 650ms | CORRECT | Tras DR-TF-009 | DR-TF-009 completado | typecheck + inspección de motion | Bajo | Restaurar unified.css anterior |
| 30 componentes CES sin consumidor | `packages/ui/src/index.tsx` | 30 componentes | Componentes UI sin uso en TARGET | Ninguno | Ninguno | Integrar en consumidor real o retirar | INTEGRATE/REMOVE | Por corte de implementación | Cada componente tiene consumidor o se confirma sin necesidad | typecheck + build web | Bajo (no afecta runtime si no se importa) | Revertir import en index.tsx |
| Rutas sin superficie TARGET | `apps/web/src/app/*/page.tsx` | Rutas dinámicas/catch-all | Rutas que no mapean a superficie TARGET | Ninguno | Navegación del usuario | Retirar o redirigir | REMOVE | Tras mapeo completo de rutas | Mapeo de rutas verificado en DEPENDENCY-GRAPH | typecheck + build web | Medio (puede romper deep links) | Revertir ruta eliminada |
| Componente ClientFrame sin reconciliar | `apps/web/src/features/client-auth/ClientFrame.tsx` | ClientFrame | Frame de auth de client | client-auth/* | Sesiones de client | ADAPT para C18 | ADAPT | Tras DR-TF-028 | DR-TF-028 completado | typecheck + flujo de auth client | Bajo | Revertir a ClientFrame actual |
| Componente Storefront sin reconciliar | `apps/web/src/features/public-store/Storefront.tsx` | Storefront | Tienda pública client | public-store/* | Descubrimiento client | ADAPT para C02 | ADAPT | Tras DR-TF-025 | DR-TF-025 completado | typecheck + recorrido client C02 | Medio | Revertir a Storefront actual |
| Componente BookingFlow sin reconciliar | `apps/web/src/features/public-store/BookingFlow.tsx` | BookingFlow | Flujo de reserva client | public-store/* | Reserva client | ADAPT para C07 | ADAPT | Tras DR-TF-026 | DR-TF-026 completado | typecheck + flujo C07 | Alto | Revertir a BookingFlow actual |
| Workspace de economía sin reconciliar | `apps/web/src/features/economy/EconomyWorkspace.tsx` | EconomyWorkspace | Economía de Owner | features/economy/* | O10 finanzas Owner | ADAPT para O10 | ADAPT | Tras DR-TF-030 | DR-TF-030 completado | typecheck + recorrido O10 | Medio | Revertir a EconomyWorkspace actual |
| Workspace de reportes sin reconciliar | `apps/web/src/features/reporting/ReportingWorkspace.tsx` | ReportingWorkspace | Reportes de Owner | features/reporting/* | O11 reporting Owner | ADAPT para O11 | ADAPT | Tras DR-TF-031 | DR-TF-031 completado | typecheck + recorrido O11 | Bajo | Revertir a ReportingWorkspace actual |
| Workspace de cursos sin reconciliar | `apps/web/src/features/courses/CoursesWorkspace.tsx` | CoursesWorkspace | Cursos de Owner/Client | features/courses/* | O13 Owner, C16 Client | ADAPT para O13/C16 | ADAPT | Tras DR-TF-032 | DR-TF-032 completado | typecheck + recorrido O13/C16 | Bajo | Revertir a CoursesWorkspace actual |
| Workspace de historial sin reconciliar | `apps/web/src/features/history/HistoryWorkspace.tsx` | HistoryWorkspace | Historial de atenciones/movimientos | features/history/* | B10 Barber, O10 Owner | ADAPT para B10/O10 | ADAPT | Tras DR-TF-033 | DR-TF-033 completado | typecheck + recorrido B10/O10 | Bajo | Revertir a HistoryWorkspace actual |
| Workspace de schedules sin reconciliar | `apps/web/src/features/schedules/ScheduleWorkspace.tsx` | ScheduleWorkspace | Horarios y ausencias | features/schedules/* | O05 Owner, B12 Barber | ADAPT para O05/B12 | ADAPT | Tras DR-TF-034 | DR-TF-034 completado | typecheck + recorrido O05/B12 | Bajo | Revertir a ScheduleWorkspace actual |

**Regla de seguridad:** No eliminar código solo porque una búsqueda textual no encontró consumidor. Verificar referencias indirectas, estilos, rutas y assets antes del retiro.

## 3. Secuencia de cutover por corte

Para cada corte vertical:

1. Implementar TARGET (nuevos archivos, adaptaciones)
2. Migrar consumidores (páginas/features que usaban el código antiguo)
3. Comprobación funcional (runtime real, pruebas QA)
4. Eliminación de implementación sustituida (código legacy)
5. Regresión (pruebas de todos los cortes previos)

## 4. No coexistencia permanente

No planificar coexistencia permanente de dos frontends equivalentes. Cada transformación incorpora su limpieza asociada. No dejar eliminación de legacy para Campaña 03.

## 5. Prevención de sobreingeniería

Rechazar abstracciones que no aporten claridad, coherencia, reutilización legítima, seguridad, mantenimiento o eficiencia. No dividir archivos, introducir capas o crear paquetes solo por preferencia estética arquitectónica.

## 6. Rollback por corte

Cada corte tiene su rollback documentado en FILE-CHANGE-REGISTRY.json (campo `rollback`). En caso de fallo, revertir al estado anterior del corte y revalidar dependencias.

## 7. Estado del código productivo durante dry run

Sin modificaciones. El código productivo permanece intacto (árbol git limpio). Todas las transformaciones están documentadas como pseudodiffs y contratos, no aplicadas.
