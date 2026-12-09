---
name: Prime Motion Continuity
description: Diseñar feedback, transiciones y continuidad espacial, de datos y de trabajo en AgendaTuTurno. Usar al implementar animaciones, skeletons, gestures, focus, scroll, reduced motion o al revisar continuidad entre pantallas.
metadata:
  opencode/autoinvoke: true
---

# PRIME · Motion & Continuity

Una interacción **no termina cuando el usuario toca un control**: termina cuando comprende qué efecto produjo. Esta skill gobierna el eje temporal; la forma estática es `@prime-visual-system`.

## Filosofía

Separar siempre: **INTENCIÓN → RESPUESTA perceptible → PROCESAMIENTO → RESULTADO → CONTINUIDAD**.

- No exigir una animación llamativa para cada acción; sí exigir feedback suficiente y proporcional.
- No introducir latencia artificial para "lucir fluido".
- `prefers-reduced-motion` es una alternativa real, no un apéndice.

## Especificación por clase material

Para cada clase declarar: propósito · trigger · origen · destino · elementos persistentes · elementos que cambian · dirección · continuidad espacial · duración · curva · cancelación · interrupción · repetición · foco · scroll · reduced motion · criterio de aceptación.

Las 36 clases históricas M01–M36 y las 19 propuestas son **inventario de necesidades**, no obligación de conservar animaciones de superficies desaparecidas. Usar namespace `MOT-###` sin colisiones.

## Continuidad espacial

Evitar parpadeos, remounts visuales innecesarios, saltos, cambios de altura abruptos, desaparición incorrecta de elementos, transiciones sin relación espacial y pérdida de orientación. Los elementos persistentes (shell, barra, contexto) **deben permanecer**; el cambio ocurre en la región de contenido.

## Continuidad de datos

Evitar refetch innecesario, reconstrucción completa de pantalla, datos desactualizados presentados como vigentes, solicitudes duplicadas, feedback de éxito falso y pérdida de información. Un `draft → review → processing → confirmed/failed/uncertain` conserva la semántica de confirmación en cada transición.

## Continuidad de trabajo

Comprobar: cambio de tarea · borrador · regreso · cambio de cliente · alternancia de módulos · error recuperable · operación pendiente · actualización concurrente · sesión · cambio de contexto. El retorno conserva foco, scroll, filtro, selección y entidad **si siguen válidos**; cambiar de actor o negocio invalida lo ajeno.

## Gestos y cancelación

- Desplazamiento horizontal solo entre destinos compatibles, con control visible alternativo.
- Dirección comprensible; el movimiento acompaña al dedo; admite cancelación.
- Sin conflicto con gestos del navegador, scroll ni controles horizontales.
- No implementar swipe indiscriminadamente en toda la aplicación.

## Feedback, foco y teclado

- Feedback inmediato **sin éxito falso**: pressed/loading/pending son estados, no confirmaciones.
- Skeletons con la misma geometría que el contenido final (evitar layout shift).
- El foco nunca se pierde: restaurarlo al cerrar sheet/diálogo o tras un error; `focus-visible` siempre visible.
- Tab/Enter/Escape operativos; Escape cancela cuando la operación es cancelable.
- Scroll preservado al volver; no salto al top sin razón.

## Criterios de rendimiento

- Sin fetch duplicado; sin remounts; estabilidad de layout.
- No inferir fluidez de una duración CSS: observar la transición real en navegador.
- Medir con el mismo perfil de datos/dispositivo; no atribuir a animación un problema de datos.
- No afirmar certificación de FPS sin evidencia de trace.

## Preguntas obligatorias

1. ¿Qué cambió y qué permaneció?
2. ¿El feedback es proporcional al riesgo?
3. ¿Puede cancelarse o interrumpirse?
4. ¿Dónde queda el foco al terminar?
5. ¿La animación comunica contexto, profundidad o retorno?

## Antipatrones

- Success toast antes de confirmación real.
- Spinner que oculta un error de escritura.
- Animación de entrada en cada elemento de una lista larga.
- Gesto sin alternativa visible.
- `transition: all .3s` genérico sin propósito.
- Reduced motion ignorado.

## Criterios de cierre

- [ ] Cada clase material tiene especificación MOT-###.
- [ ] Continuidad espacial, de datos y de trabajo observada en navegador.
- [ ] Foco, Escape y reduced motion verificados.
- [ ] Sin fetch duplicado ni layout shift atribuible a la transición.
