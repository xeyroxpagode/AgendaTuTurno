---
name: Prime Interaction Design
description: Diseñar acciones, formularios, navegación y continuidad de trabajo ergonómicos en AgendaTuTurno. Usar al definir flujos, accesos contextuales, correcciones, interrupciones o recuperación antes de implementar UI.
metadata:
  opencode/autoinvoke: true
---

# PRIME · Interaction Design

Gobierna **cómo se actúa**. La arquitectura de información se decide con `@prime-product-design`; la forma visual con `@prime-visual-system`; el feedback temporal con `@prime-motion-continuity`; la integración con `@prime-functional-integrity`.

## Arquitectura de acciones

Por situación declarar exactamente **una acción principal** inequívoca. Complementarias frecuentes: como máximo las que la actividad reclama. Secundarias y ocasionales: bajo regla explícita (menú, sheet, disclosure). Riesgo: revisión causal proporcional al consecuencia, nunca confirmación ritual.

Regla: *consulta sin confirmación · registro cotidiano breve · estructura con validación progresiva · operación sensible con revisión causal.*

## Acciones contextuales y accesos alternativos

- Toda acción relevante debe alcanzarse desde el objeto sobre el que actúa, no solo desde un módulo lejano.
- Todo gesto tiene alternativa visible (botón/enlace). Nunca hover como único mecanismo de descubrimiento.
- Un deep link consume contexto: profesional, servicio, fecha, `operationId`. **Preservar la selección al entrar**; no pedirla dos veces.
- Regla de oro del Cliente: desde perfil de profesional → reservar con ese profesional; desde servicio → conservar servicio; desde imagen vinculada a servicio → aprovechar contexto si el modelo lo soporta.

## Reutilización de datos

- No pedir dos veces lo que la sesión, el contexto o la entidad ya conocen.
- Los defaults seguros son editables **solo** para persona, negocio, fecha, recurso y contexto.
- Nunca inferir cantidades, consumos, pagos, llegada ni prestación.

## Formularios

1. Pedir solo I0.
2. Validación progresiva: formato → presencia → consecuencia.
3. Mostrar formato comprensible sin exponer estándares internos (`E.164`, `operationId`, `CAP-*`).
4. El error dice qué pasó, qué se conserva y cuál es la siguiente acción legítima; restaura foco.
5. Ningún botón de envío queda habilitado sobre un estado incierto.

## Ergonomía

- Targets táctiles habituales 44–48 px CSS en `/agenda`, `/caja`, `/resumen`, `/ventas`.
- Safe areas; una mano; sin controles secundarios dominando el contenido operativo.
- Densidad por POV, no una única densidad global.

## Navegación y complejidad progresiva

- La navegación nace de la actividad: destinos principales, secundarios, contextuales, administrativos, detalle, historial, retorno y deep links.
- Tabs con URL cuando el contexto deba sobrevivir a reload/back/deep link.
- Sheet para tarea ligera en contexto; diálogo para decisión; página completa para operación compleja; panel lateral para detalle sin perder lista.
- No convertir cada acción en una ruta; no fusionar operaciones con permisos o riesgos incompatibles.

## Interrupciones y multitasking

- Al llegar una necesidad nueva durante una operación: conservar borrador mínimo autorizado, diferenciado de operación enviada.
- Alternar sin duplicar entidades; retomar con root, vista, fecha, scroll, filtro, entidad, foco y selección intactos **si siguen válidos**.
- Cambio de actor o negocio invalida drafts y cachés ajenos. Back nunca muta.

## Correcciones y prevención de errores

- Corregir es una acción de primera clase: accesible desde el registro, con trazabilidad y permiso.
- Diferenciar `draft → review → processing → éxito confirmado / fallo probado / incierto`.
- Ante timeout: **consultar el intento original** por `operationId`; nunca reintentar a ciegas ni afirmar éxito.
- Pagos mixtos y devoluciones respetan su semántica; no mostrar éxito antes de confirmación real.

## Preguntas obligatorias

1. ¿Cuál es la acción principal y por qué es la esperada aquí?
2. ¿Qué dato ya conocido se está volviendo a pedir?
3. ¿Qué borrador se pierde al interrumpir?
4. ¿El retorno conserva foco, scroll, filtro y selección?
5. ¿La corrección es recuperable y trazable?

## Antipatrones

- Modal para cualquier acción.
- Hover como único descubrimiento.
- Confirmar operaciones de lectura.
- Reintentos financieros automáticos.
- Pedir el profesional otra vez después de llegar desde su perfil.
- Esconder el `operationId` detrás de un "éxito" no confirmado.

## Criterios de cierre

- [ ] Una acción principal por situación; accesos alternativos visibles.
- [ ] Contexto de entrada conservado (deep link, selección, filtro).
- [ ] Borradores e invalidación por cambio de autoridad definidos.
- [ ] Errores con siguiente acción legítima y foco restaurado.
