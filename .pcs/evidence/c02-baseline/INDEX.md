# Índice de precedencia de observaciones C02

Las capturas se generaron con `scripts/c02-runtime-observe.cjs`. No todas son definitivas.

| Artefacto | Estado | Uso |
|---|---|---|
| `observations.json` | **Fuente vigente de raíces Staff** | Seis observaciones finales (Owner/Barber/Reception × 390/1280) con URL real y contenido cargado, timestamp 2026-12-03T13:35:43Z. |
| `observations-owner.json` | INTERMEDIO | Raíces Owner correctas, pero sobre versión anterior de Resumen. No usar para veredicto final. |
| `observations-barber.json` | SUPERSEDED | Capturó `/inicio-equipo` sin `headings`; se corrigió el harness para esperar la ruta y el contenido. |
| `observations-reception.json` | SUPERSEDED | Misma limitación intermedia que Barber. |
| `owner-*.png`, `barber-*.png`, `reception-*.png` | **Vigente** | Las versiones finales sobrescriben a las intermedias en las mismas rutas. |

Regla: para validar una familia usar `observations.json` más la imagen correspondiente. Los archivos intermedios se conservan como registro de corrección del harness, no como evidencia de raíz aceptada.
