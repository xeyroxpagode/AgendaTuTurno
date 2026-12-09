---
name: Prime Product Design
description: Diseñar productos desde la actividad humana, la jornada y la responsabilidad real. Usar al definir experiencia TARGET, POV, handoffs, frecuencia, automatización segura o límitesentre capacidad existente y ampliación de producto en AgendaTuTurno.
metadata:
  opencode/autoinvoke: true
---

# PRIME · Product Design

Esta skill gobierna **qué** se construye y **para quién**. No decide píxeles (ver `@prime-visual-system`), interacción (ver `@prime-interaction-design`) ni integración (ver `@prime-functional-integrity`).

## Filosofía

**MENOS APLICACIÓN, MÁS BARBERÍA.** La complejidad técnica puede existir detrás; no debe trasladarse al usuario. AgendaTuTurno es el producto; YoungKingZ es un tenant. Ninguna interfaz puede depender de que el negocio se llame YoungKingZ.

## Método PEDM (obligatorio por familia material)

1. **PEDM-01 Human Context:** persona, responsabilidad, situación, frecuencia, objetivo, riesgo, interrupciones, dispositivo, contexto laboral.
2. **PEDM-02 Intent & Outcome:** ¿qué quiere conseguir? ¿cuándo lo considera terminado? Los *endpoints* no son objetivos humanos.
3. **PEDM-03 Information Architecture:** I0 imprescindible / I1 contexto / I2 secundaria / I3 histórica / IX redundante.
4. **PEDM-04 Action Architecture:** principal, frecuente, secundaria, ocasional, excepción, riesgo, accesos alternativos.
5. **PEDM-05 Friction Elimination:** cuestionar campos, pasos, decisiones, confirmaciones, navegación, repetición, textos, esperas, cambio de contexto.
6. **PEDM-06 Composition:** jerarquía, regiones, agrupación, protagonismo, densidad (delegar a `@prime-visual-system`).
7. **PEDM-07 Interaction & Motion:** INTENCIÓN → RESPUESTA → RESULTADO → CONTINUIDAD (delegar a `@prime-motion-continuity`).
8. **PEDM-08 Implementation:** construir sobre el frontend real, nunca un prototipo descartable.
9. **PEDM-09 Experience Verification:** ejecutar en navegador con datos reales (ver `@prime-browser-evidence`).
10. **PEDM-10 Critical Refinement:** criticar, comparar, corregir, repetir (ver `@prime-design-critique`).

La profundidad es proporcional a **frecuencia × complejidad × riesgo**. Una acción simple no merece diez páginas.

## Responsabilidades por POV

| POV | Responsabilidad | No debe hacer por defecto |
|---|---|---|
| Barbero | Su jornada, próximos turnos, atenciones, consumos declarados | Administrar finanzas o inventario |
| Recepción | Coordinar agenda, llegadas, ventas, cobros, caja, multitarea | Registrar dos veces lo que el Barbero ya confirmó |
| Dueño | Supervisar, entender, profundizar, decidir | Ver un dashboard gigante con igual protagonismo para todo |
| Cliente | Descubrir la barbería, elegir, reservar, recuperar | Encontrar branding del proveedor de software |

## Jornada transversal

`CLIENTE → RECEPCIÓN → BARBERO → RECEPCIÓN → DUEÑO`. Para cada handoff declarar: productor del dato, consumidor, cambio de estado, actualización requerida, contexto transferido, acción complementaria, permiso, excepción. **No duplicar registros que el sistema ya conoce.**

## Frecuencia y economía de esfuerzo

- La navegación y el protagonismo derivan de **frecuencia + actividad + relación**, no del número de filas que devuelve una API.
- Medir el esfuerzo humano (decisiones, cambios de contexto, repeticiones), nunca el tiempo de automatización como si fuera trabajo humano.
- Una operación cómoda y repetible vale más que diez operaciones disponibles pero incómodas.

## Automatización segura

- Derivar datos automáticamente **solo** cuando pueda hacerse correctamente (persona, negocio, fecha, recurso, contexto).
- **Nunca** automatizar hechos físicos, económicos o de seguridad sin autoridad y confirmación: cantidades, consumos reales, pagos, llegadas, prestación de servicios.
- Default editable ≠ hecho confirmado. Un turno transcurrido no registra consumo por sí solo.
- Conservar `ZERO` ≠ `EMPTY` ≠ `NOT_CONFIGURED` ≠ `UNKNOWN`.

## Capacidad existente vs ampliación de producto

- `CONNECT_EXISTING`: reutilizar contrato vigente sin cambiar semántica.
- `PRODUCT_GAP_REQUIRES_APPROVAL`: registrar necesidad, datos, permisos, administración y dependencia; **no** implementarla como si existiera.
- Clasificación disponible: KEEP · REFINE · ADAPT · COMPLETE · CONNECT_EXISTING · CONSOLIDATE · SPLIT · RETHINK · REMOVE_REDUNDANCY · PRODUCT_GAP_REQUIRES_APPROVAL.

## Preguntas obligatorias

1. ¿Qué actividad humana real está aquí, y con qué frecuencia?
2. ¿Quién produce este dato y quién lo consume?
3. ¿Qué es I0 y qué es IX en esta superficie?
4. ¿Qué se está automatizando y quién dio autoridad para ello?
5. ¿Esta capacidad existe hoy o es un gap de producto?

## Antipatrones

- Diseñar para YoungKingZ en lugar de cualquier barbería.
- Confundir un endpoint con un objetivo humano.
- Crear una aplicación por POV en lugar de una experiencia con vistas por POV.
- Introducir una funcionalidad porque apareció en un prototipo histórico.
- Ocultar una capacidad "por minimalismo" cuando es seguridad o contexto.

## Criterios de cierre

- [ ] Cada familia tiene PEDM-01…05 con evidencia de E02/E04/E10.
- [ ] Handoffs con productor, consumidor, permiso y excepción.
- [ ] Autonomía segura: ningún hecho físico/económico automatizado sin confirmación.
- [ ] Gaps registrados como dependencias, no simulados.
