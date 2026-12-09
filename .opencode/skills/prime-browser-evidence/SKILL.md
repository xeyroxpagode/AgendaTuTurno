---
name: Prime Browser Evidence
description: Producir evidencia válida en navegador para AgendaTuTurno: mobile-first, recorridos reales, capturas comparativas, red, responsive, accesibilidad y distinción UI/API/DB. Usar al verificar cualquier superficie o antes de declarar PASS.
metadata:
  opencode/autoinvoke: true
---

# PRIME · Browser Evidence

La evidencia manual/runtime prevalece sobre tests declarativos. Esta skill define **qué cuenta como prueba** y qué no. Alimenta `@prime-design-critique`; respeta los límites de `@prime-functional-integrity`.

## Regla de oro

**Prohibido certificar pruebas no ejecutadas.** Una captura sin recorrido, una API sin UI o un fixture sin mutación no son evidencia de experiencia. Distinguir siempre:

- **Evidencia confirmada** — observada en navegador con datos reales de QA.
- **Inferencia** — deducida de código o documentación.
- **Decisión del usuario** — autoridad de Actor A.
- **Recomendación** — propuesta no ratificada.
- **Validación pendiente** — sin ejecutar.

## Mobile-first

- Viewport de referencia: **390 px**. Comprobar además 320 / 360 / 430, tablet 768, desktop 1280 / 1440.
- Diferenciar navegador emulado de dispositivo físico. **No afirmar pruebas físicas** si no se realizaron.
- Nunca revisar solo desde un monitor grande; sin overflow, controles cortados ni superposiciones.

## Recorridos

1. Iniciar desde el acceso natural (no desde una URL inventada).
2. Navegar mediante controles **visibles**.
3. Ejecutar la operación real.
4. Observar feedback.
5. Verificar resultado.
6. Comprobar API y persistencia cuando corresponda.
7. Comprobar consecuencias (handoff, estado del otro extremo, trazabilidad).
8. Comprobar retorno (foco, scroll, filtro, selección).
9. Registrar hallazgos.

Ante bloqueo móvil: capturar evidencia → aplicar fallback desktop → comprobar operación → investigar causa → corregir si está en alcance → **volver a probar desde móvil**. El fallback desktop **nunca** es PASS móvil.

## Evidencia visual y dinámica

- Capturas por superficie, viewport y estado (empty / normal / denso / error / loading / pending / terminal).
- Capturas comparativas CURRENT/TARGET con el mismo perfil de datos.
- Evidencia dinámica: consola, red, traces, secuencias de frames cuando aporten; diferenciar medición de evaluación perceptual.
- Persistir evidencia con nombre estable: superficie + POV + viewport + estado + fecha.

## Red y estado

- Inspeccionar requests: sin duplicados, sin refetch innecesario, con `operationId` conservado.
- Verificar que la UI no afirme éxito si la escritura falló.
- Diferenciar **UI** (lo que se ve) de **API** (respuesta) y **DB** (persistencia). Una llamada API correcta no certifica UX; una mutación sembrada no certifica su propia creación.

## Accesibilidad

WCAG 2.2 AA como objetivo; comprobar según capacidades: contraste, nombres accesibles, foco visible, teclado, semántica, comunicación de errores, ampliación, reduced motion, alternativas a gestos, dependencia del color y targets táctiles (~44×44 px CSS). Usar axe-core cuando aporte. **No declarar conformidad completa** si la comprobación no fue exhaustiva.

## Prohibiciones

- Sustituir una interacción por una llamada API para certificar UX.
- Usar producción como fallback.
- Hardcodear éxito, saltarse controles de identidad o desactivar seguridad para "probar".
- Incluir contraseñas, tokens, cookies ni secretos en evidencia compartible.
- Presentar tiempo de automatización como duración de trabajo humano.

## Formato mínimo de registro

| Campo | Contenido |
|---|---|
| ID | `EVD-A03-<nnn>` |
| Superficie / POV / estado | explode |
| Viewport | 320/360/390/430/768/1280/1440 |
| Acción ejecutada | recorrido real, paso a paso |
| Resultado observado | UI + API + persistencia |
| Evidencia | ruta de captura / log / trace |
| Límite | emulado, no ejecutado o N3 |

## Criterios de cierre

- [ ] Recorrido desde acceso natural con controles visibles.
- [ ] Capturas mobile-first + desktop con estados materiales.
- [ ] UI, API y DB distinguidos; sin éxito simulado.
- [ ] Accesibilidad comprobada dentro de lo disponible; límites declarados.
