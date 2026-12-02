---
name: Prime Design Critique
description: Evaluación adversarial constructiva de diseño e implementación en AgendaTuTurno: comparar alternativas, aplicar condiciones de veto, registrar decisiones y refinar con revalidación. Usar antes de cerrar cualquier familia, gate o handoff.
metadata:
  opencode/autoinvoke: true
---

# PRIME · Design Critique

Esta skill es el **freno adversarial**. Su objetivo no es elogiar ni bloquear por capricho: es convertir una crítica en una mejora verificable. Se alimenta de `@prime-browser-evidence`.

## Postura

- Cuestionar la propia implementación y la opinión del especialista por igual.
- Toda conclusión lleva **criterio + evidencia**; prohibido el "se ve bien".
- No detenerse ante `R1_REQUIRED`, `PARTIAL` o equivalente: clasificar, corregir, reejecutar, reevaluar.
- No repetir la misma evaluación si no hubo cambios; no gastar ciclos en diferencias subjetivas ya razonadas.

## Ejes de evaluación

| Eje | Pregunta central |
|---|---|
| Funcional | ¿La capacidad sigue disponible y operativa? |
| Cognitivo | ¿Qué exige pensar al usuario que el sistema ya sabe? |
| Editorial | ¿Qué texto sobra o qué consecuencia se ocultó? |
| Visual | ¿Jerarquía, densidad, geometría y consistencia? |
| Interacción | ¿Acción principal esperada, accesos alternativos, corrección? |
| Motion | ¿Feedback y continuidad comunican el resultado? |
| Ergonomía | ¿Una mano, 44 px, safe areas, teclado? |
| Accesibilidad | ¿Contraste, nombre accesible, foco, lector, reduced motion? |
| Universalidad | ¿Depende de YoungKingZ o de un rol concreto por error? |
| Integración | ¿API y persistencia respaldan lo que la UI afirma? |

## Quince preguntas obligatorias (WS-G)

1. ¿Qué necesita hacer el usuario que todavía resulta incómodo?
2. ¿Qué información recibe protagonismo innecesario?
3. ¿Qué texto puede eliminarse sin perder comprensión?
4. ¿Qué acción está ubicada donde no se espera?
5. ¿Qué recorrido exige repetir trabajo?
6. ¿Dónde se pierde contexto?
7. ¿Qué componente rompe la consistencia?
8. ¿Qué transición no comunica su propósito?
9. ¿Qué error no puede recuperarse naturalmente?
10. ¿Qué capacidad desapareció o quedó mal expuesta?
11. ¿Qué información puede resultar ambigua?
12. ¿Qué operación no fue comprobada?
13. ¿Qué PASS excede la evidencia?
14. ¿Qué alternativa mejoraría materialmente el resultado?
15. ¿Qué impide considerar esta experiencia PRIME?

## Comparación de alternativas

Toda decisión de alto impacto muestra **al menos dos alternativas materialmente diferentes** evaluadas en: descubrimiento, comprensión, frecuencia, esfuerzo, continuidad, densidad, ergonomía, escalabilidad, responsabilidades y responsive. Seleccionar una y justificar; no diseñar dos aplicaciones completas.

## Condiciones de veto (un PASS queda prohibido si…)

- Pierde una capacidad material.
- Introduce regresión.
- Expone información indebida o privada.
- Presenta datos incorrectos.
- Resulta inutilizable desde móvil.
- Obliga a repetir trabajo sin justificación.
- Simula funcionamiento.
- Mantiene un defecto material corregible dentro del alcance.
- Presenta una dependencia como resuelta.
- Carece de evidencia suficiente.

## Bucle de refinamiento (obligatorio)

1. Clasificar (P0/P1/P2/P3 · funcional / cognitivo / visual / integración).
2. Relacionar con evidencia concreta.
3. Determinar impacto y alcance (N1/N2/N3).
4. Investigar causa.
5. Proponer solución; comparar alternativas si aporta valor.
6. Implementar corrección autorizada.
7. Reejecutar en navegador.
8. Obtener evidencia actualizada.
9. Reevaluar con las mismas preguntas.
10. Cerrar o reabrir.

Repetir mientras existan defectos materiales ejecutables dentro del alcance. Un defecto N3 preexistente solo queda como dependencia si está identificado, no fue introducido por A03, no se simula y su tratamiento futuro está especificado — **eso no convierte el recorrido en PASS**.

## Registro de decisiones

Cada decisión: ID · fecha · alternativas · criterio · evidencia · autoridad (Actor A / delegada) · consecuencias · estado. No convertir recomendaciones en decisiones ni decisiones en recomendaciones. No reescribir historia para fingir consenso.

## Criterios de cierre

- [ ] Las 15 preguntas respondidas con evidencia, no con adjetivos.
- [ ] Alternativas materiales documentadas en decisiones de alto impacto.
- [ ] Condiciones de veto comprobadas una por una.
- [ ] Cada crítica material tiene corrección + reevaluación o dependencia justificada.
