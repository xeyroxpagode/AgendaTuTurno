# REC-G03 — resolución comparada y crítica

Fecha: 2026-12-03. Alcance: resolver las cuatro experiencias antes de fijar biblioteca y transferir. No certifica implementación ni aceptación humana.

## Evidencia de contraste directo

- Fuentes abiertas localmente sin escribir en ellas: Owner `:5311`, Barber `:5312`, Reception `:5313`, Client `:5314`, HomePlus `:5315`. Servidor propio `scripts/c02-reference-server.mjs` con `configLoader:'runner'`, `envDir:false`, caché en `.tmp/` y alias Windows corregido. Se verificó por snapshot que las cinco responden y que Herbert/Client muestran el stage de revisión, no un teléfono real.
- Recorridos directos ejecutados en esta sesión principal: Owner Resumen→Equipo (Agenda/Personal en el prototipo), Barber Agenda→próxima reserva→formulario de finalización (servicios, insumos editables, estado parcial, confirmación deshabilitada por stock), Reception Hoy→Nuevo turno, Client portada editorial con obras/profesionales/productos/cursos, HomePlus barra flotante y selector segmentado. Las capturas de las fuentes quedan en `.tmp/c02-recovery` y se usarán como referencia, no como evidencia productiva.
- Producto real: `http://127.0.0.1:3100` con API `:4100`. `scripts/c02-runtime-observe.cjs` hizo login UI real para Owner/Barber/Reception y capturó raíces 390/1280 antes y después de la transferencia: `.pcs/evidence/c02-baseline/observations*.json` e imágenes. No se ejecutaron mutaciones financieras ni de inventario sobre QA para esta comparación.
- HomePlus: `FloatingNavigationBar.tsx` confirma indicador único de 52px que se desplaza con transición `left var(--motion-structural) var(--motion-ease-move)`; `controls.tsx` confirma píldora medida con `translate3d` y thumb, no ancho supuesto. `motion.ts` confirma 260ms structural y regla sin rebote. No se copió la paleta terracota.

## Matriz de resolución

La fuente ejecutable de la resolución es [c02-four-pov-resolution.md](../design/c02-four-pov-resolution.md): 29 superficies con composición, componentes, datos, contenido, responsive y criterio futuro. Las tres condiciones integrales están resueltas en §2.1–2.3 y se aplican a cada fila. Las decisiones sobre técnica de máscara, paginación y breakpoints quedan justificadas en la biblioteca (REC-G04), no como alternativas abiertas.

## Primera crítica

La auditoría se realizó en la sesión principal porque los agentes independientes agotaron el límite de uso del proveedor. Esto se declara como limitación: no se presenta como crítica externa independiente.

Hallazgos corregidos antes de la transferencia:

1. Owner Resumen mostraba tres tarjetas, tabla de medios, aclaraciones de estado y cinco pestañas protagonistas. Se sustituyó por aviso de cantidad, importe, jornada y Atención/Actividad con píldora; `ZERO` pasó a etiqueta comprensible «Sin importes» conservando el estado H09.
2. Equipo era una pantalla administrativa sin Agenda/Personal. Se agregó el selector en el mismo destino, sin nuevas rutas ni cambios de permiso.
3. El selector segmentado no era una píldora deslizante. Se recuperó el mecanismo medido de Owner/HomePlus en `packages/ui`.
4. La navbar teñía el destino antes de que llegara el indicador. Se añadió una capa recortada con la misma geometría y duración espacial; `aria-current` sigue inmediato.
5. Client no tenía portada editorial ni fotografía profesional. Se creó la dependencia mínima de presentación pública, se aplicó en QA y se conectó al catálogo público con marcado explícito de contenido de prueba.
6. No se introdujeron matrículas, cobros académicos, Storage ni funcionalidad de C03.

## Segunda crítica

Revisión adicional sobre la resolución ejecutada:

- F01–F73 y la cobertura profunda completa de I1–I44/M1–M83 no están demostradas superficie por superficie. La matriz las enumera pero la evidencia de implementación no cubre cada variante. Esto impide declarar completitud G03/G05 para esas familias.
- No hay frame-by-frame ni medición perceptual de la navbar; existe inspección de estilos computados y transición CSS, con límite explícito.
- La observación de Client con datos QA usa assets locales etiquetados «prueba QA»; no son fotografías del negocio real.
- Se mantienen rutas administrativas históricas (`/team/economia`, `/team/professionals`, etc.) como deep links compatibles; la resolución agrupa la navegación principal sin eliminarlas.
- El inspector de prototipos y los wordmarks de tenant no se copiaron a Staff.

## Resultado

REC-G03 queda **REVIEW_REQUIRED**, no PASS: la resolución es ejecutable y fue transferida parcialmente, pero la cobertura profunda y la crítica independiente no están completas. No se bloquea la extracción de biblioteca ni la transferencia ya ejecutada, porque no hay una decisión ambigua que pueda provocar otra reinterpretación; sí se bloquea el veredicto final de cierre.
