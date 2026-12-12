# H010-V4-002 — Contraste AA del indicador segmentado

- **Estado:** aprobada / vigente
- **Fecha:** 2026-12-11
- **Autoridad:** Actor A — H010 MASTER EXECUTION ORDER V4; ejecución local del contrato de accesibilidad y fidelidad visual
- **Alcance:** N1 (experiencia visual); no modifica N2/N3, contratos H01–H09, permisos ni API

## Hechos comprobados

- `SegmentedControl` superpone una capa de tinta violeta recortada al control y un thumb violeta; el color visible de la etiqueta activa proviene de `--on-brand` sobre el thumb.
- Con `--brand` (`#8B5CF6`), el texto blanco alcanzaba 4.234:1, por debajo del mínimo 4.5:1 de WCAG 2.2 SC 1.4.3 para texto normal.
- Axe reprodujo `color-contrast` en `.yk-segment-ink-cell.yk-segment:nth-child(1) > .yk-segment-label` durante la inspección Wave A.
- Con `--brand-fill` (`#7146D0`), el texto blanco alcanza 6.019:1 y conserva la familia cromática violeta.

## Decisión

El thumb de `.yk-segment-thumb` usa el token semántico `--brand-fill` en vez de `--brand`. La capa `.yk-segment-ink` continúa usando `--on-brand`, el indicador sigue siendo violeta y la transición/recorte no cambian.

## Justificación

Es la corrección mínima que resuelve el incumplimiento sin cambiar geometría, movimiento, orden, texto, semántica accesible ni el momento en que el icono cambia de color al alcanzar el indicador. Evita introducir un literal de color nuevo.

## Alternativas descartadas

- Cambiar el texto activo a oscuro: pasa el contraste, pero invierte la jerarquía visual ratificada y no preserva la semántica de la tinta activa.
- Mantener `--brand` y subir únicamente el tamaño o peso: no corrige el contraste del texto normal y debilita el criterio.
- Ocultar la capa de tinta: elimina la continuidad visual y el comportamiento de iconos linked al indicador.

## Restricciones

- No cambiar `--on-brand` globalmente en este lote: afectaría controles ajenos al defecto.
- No modificar `packages/ui` para resolver un problema de cascada CSS en Web.
- No declarar conformidad WCAG completa por un muestreo focalizado.

## Referencias

- Código: `apps/web/src/app/globals.css`, `.yk-segment-thumb`.
- Evidencia previa: `.tmp/h010-v3/visual-final/axe-targeted.json`.
- Revalidación runtime: `.tmp/h010-v4/evidence/shared/wave-a/axe-targeted.json`.
- Geometría/visual: `.tmp/h010-v4/evidence/shared/wave-a/viewport-geometry.json`, `.tmp/h010-v4/evidence/shared/wave-a/Owner-resumen-390.png`, `.tmp/h010-v4/evidence/shared/wave-a/Owner-resumen-1440.png`.
- Verificación estática focalizada: `pnpm --filter @youngkingz/web typecheck`; `git diff --check`.
