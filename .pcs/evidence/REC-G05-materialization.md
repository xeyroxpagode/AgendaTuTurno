# REC-G05 — transferencia al producto real

Fecha: 2026-12-03. Estado: **REVIEW_REQUIRED**. No se declara PASS por cobertura profunda incompleta y falta de auditoría independiente.

## Mini-lotes implementados

1. **Biblioteca y navegación.** `packages/ui/src/index.tsx` recuperó píldora medida; `apps/web/src/components/BottomNavigation.tsx` y `unified.css` sincronizaron tinta e indicador. Se corrigió la directiva `"use client"` tras detectar build error en navegador; no se ocultó el fallo.
2. **Owner Resumen.** `SummaryBlocks.tsx`, `ReportingWorkspace.tsx`, `format.ts` y `reporting.css`: fecha → aviso con cantidad → Cobrado → Turnos → Atención/Actividad; tabla de medios y explicaciones técnicas pasan bajo divulgación; el selector comparable usa el componente canónico. `ZERO` se muestra como «Sin importes» sin alterar el estado H09.
3. **Equipo.** `TeamLanding.tsx`: mismo destino `/team`, dos contextos SegmentedControl Agenda/Personal, sin nuevas raíces ni permisos.
4. **Comercial.** Migración QA `202612030001`, DTO públicos y endpoint de profesionales ampliados, `Storefront.tsx` y `client-store.css` con portada editorial, retrato/trabajo del profesional, servicios/productos/cursos; UI de administración profesional con URLs públicas. Fixtures locales en `/qa-c02/*.svg`, marcados como prueba QA. No se creó Storage, inscripción ni cobro académico.
5. **Dependencia funcional.** Se conservaron H03/H04/H05/H07. No se ejecutaron mutaciones de negocio sobre QA durante la transferencia; la mutación de esquema quedó limitada a columnas de presentación y fue aplicada solo al entorno loopback.

## Evidencia de ejecución

- Login UI real para Owner/Barber/Reception y capturas 390/1280: `.pcs/evidence/c02-baseline/observations*.json` + imágenes.
- Navegación Client con API QA real: título «Tu corte, en buenas manos.», `.store-cover-media`, retrato y trabajo de muestra presentes en el DOM.
- Verificación de estilos de navbar: clip activo `inset(0px 50% 0px 25%)` al estar Productos, color del enlace neutro.
- Typecheck API/web, lint focalizado, build completo y tests unitarios/integración H01 PASS. Pruebas H09 rechazadas por guardas de bases QA especializadas (`postgres`), registradas como BLOCKED ambiental, no como fallo de funcionalidad.

## Regresiones detectadas y corregidas

- Importar hooks en `packages/ui` rompió componentes de servidor: se añadió `"use client"` según guía instalada de Next.js; build volvió a PASS.
- `TeamLanding` comparaba un valor fuera del union después de la ramificación: se corrigió el tipo y typecheck PASS.
- La primera portada de Resumen seguía pareciendo un mosaico: se eliminaron bordes/tarjetas y se subió el aviso de cantidad.
- La migración QA no se veía desde `apps/api`: se corrigió la ruta del script de comprobación; columnas confirmadas.

## Limitaciones

- La transferencia cubre raíces y las superficies directamente implicadas por las correcciones Hex, no F01–F73/I1–I44/M1–M83 uno por uno.
- Barber/Reception conservan sus flujos operativos y contratos; no se reescribió la finalización de atención ni Caja porque cualquier cambio allí toca H03/H04/H05 y requiere recorridos de mutación con evidencia UI/API/DB que todavía no se ejecutaron en esta campaña.
- Motion se verificó por estilos computados y CSS, no por captura de frames.
- Dispositivo físico: `PHYSICAL_DEVICE_NOT_TESTED`.
