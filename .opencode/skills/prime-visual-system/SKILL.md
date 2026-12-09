---
name: Prime Visual System
description: Construir y mantener el sistema visual PRIME de AgendaTuTurno (negro/violeta): tokens, jerarquía, tipografía, color, densidad, componentes y antipatrones. Usar al implementar o revisar CSS, design tokens, shell o componentes compartidos.
metadata:
  opencode/autoinvoke: true
---

# PRIME · Visual System

Gobierna **cómo se ve y se organiza la atención**. No decide qué capacidad existe (`@prime-product-design`) ni el comportamiento temporal (`@prime-motion-continuity`).

## Dirección artística ratificada

Negro · violeta · superficies sobrias · contraste adecuado · tipografía precisa · jerarquía intencional · geometría consistente · motion discreto · identidad propia.

**No** implementar Liquid Glass por defecto. **No** copiar iOS. **No** usar recursos llamativos como sustituto de una buena experiencia. **No** personalizar cromática por negocio en esta campaña, pero **sí** evitar acoplar los fundamentos a datos de YoungKingZ.

## Economía de atención

Toda superficie debe responder: ¿qué se reconoce primero, qué permanece visible, qué se subordina, qué aparece bajo demanda, qué se elimina?

- I0 recibe protagonismo; I1 contexto; I2/I3 se retiran a profundización; IX desaparece.
- No distribuir importancia según el número de datos que devuelve una API.
- No aplicar una densidad única a todos los POV. Barbero (de pie, una mano) ≠ Dueño (lectura rápida) ≠ Cliente (descubrimiento).

## Economía editorial

Eliminar: bienvenidas innecesarias, descripciones de módulos evidentes, aclaraciones de aclaraciones, lenguaje técnico interno, frases promocionales en Staff, etiquetas duplicadas, texto que rellena espacio.

Conservar **sin recortar**: consecuencias económicas, privacidad, MFA, token invitado, cambio de rol, cierre de sesiones, errores y recuperación. La interfaz comunica por composición antes que por explicación redundante.

Vocabulario único: `turno|reserva|atención` · `cliente|ficha|cuenta` · `caja|cobro|venta` · `contexto|función|identidad`. Todo código/estado/ID visible pasa por una capa de presentación (`[CODE]`, `CONFIRMED`, `operationId`, `E.164`, `CAP-*`, `S33`, `H09`).

## Jerarquía y composición

- Una región protagonista; agrupación por actividad; separadores significativos.
- Evitar: cards dentro de cards, bordes decorativos, glow indiscriminado, gradientes sin propósito, todas las métricas igual de protagonistas, badges decorativos, iconos sin significado, headers gigantes, layout genérico de dashboard.
- No prohibir recursos visuales de forma dogmática: usarlos cuando exista razón de experiencia.

## Fundamentos (tokens)

Definir y usar **solo tokens semánticos**: `canvas`, `surface`, `raised`, `line`, `text`, `muted`, `brand`, `brand-strong`, `accent-text`, `focus`, `ok`, `warn`, `danger`. Nunca hardcodear hex sueltos en componentes.

- Contraste WCAG 2.2 SC 1.4.3 como referencia; estados nunca solo por color.
- Escala tipográfica, pesos, `tabular-nums` para importes/horas/cantidades.
- Espaciado consistente; geometría (radio) coherente; elevación con propósito.
- Safe areas y responsive 320 / 360 / 390 / 430 / 768 / 1280 / 1440 sin overflow horizontal.

## Capas

- **L01 Foundations** — tokens y reglas.
- **L02 Primitives** — Button, Field, StatusPill, EmptyState, Icon.
- **L03 Interaction** — Sheet, diálogo, tabs, selector, menú, lista, feedback.
- **L04 Domain** — turno, atención, existencia, cobro, venta, profesional, cliente, pedido, curso, indicador.
- **L05 Surface Composition** — patrones por actividad.
- **L06 Experience Patterns** — navegación, continuidad, handoff, confirmación, recuperación, estados.

Regla: **no crear componentes sin consumidor real**; no duplicar equivalentes; no forzar abstracciones que produzcan interfaces poco naturales.

## Estados

Todo componente material contempla: default · pressed · focus · selected · disabled · loading · error · empty · success · pending · desactualizado · resultado incierto · read-only · restricted. Diferenciar estado visual de estado funcional; no inventar estados de dominio.

## Antipatrones de interfaces generadas por IA

- Simetría perfecta sin jerarquía; secciones repetidas con el mismo peso.
- Términos genéricos ("Gestiona tus..." / "Bienvenido a...") como relleno.
- Iconos decorativos en cada fila; emojis como sistema iconográfico.
- Gradientes morados sobre fondos oscuros "por estética".
- Demasiadas tarjetas con sombras suaves y bordes redondeados idénticos.
- Copy robórico y explicativo donde una etiqueta bastaría.

## Preguntas obligatorias

1. ¿Qué se reconoce en el primer vistazo?
2. ¿Este dato merece protagonismo o es IX?
3. ¿Hay dos componentes que resuelven lo mismo?
4. ¿El color es el único portador de significado?
5. ¿Este elemento existe por experiencia o por relleno?

## Criterios de cierre

- [ ] Tokens semánticos en código, sin hex sueltos en componentes.
- [ ] Jerarquía intencional verificada a 390 px y 1280 px.
- [ ] Estados materiales implementados y accesibles.
- [ ] Copy editorial revisado (sin branding redundante en Staff).
