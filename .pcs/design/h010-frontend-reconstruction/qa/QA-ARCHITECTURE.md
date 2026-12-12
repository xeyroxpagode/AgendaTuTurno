# Arquitectura de QA (DR-D18)

> Fuente: scripts existentes (vitest.config.ts, playwright.config.ts, playwright.g01.config.ts, package.json scripts), contratos CES, c02-four-pov-resolution.md.

## 1. Runners y configuración

| Runner | Config | Uso |
|--------|--------|-----|
| Vitest | `vitest.config.ts` | Unitarios e integración (tests/h01, h02, h05, h06) |
| Playwright | `playwright.config.ts` | E2E (tests/h06/e2e) |
| Playwright G01 | `playwright.g01.config.ts` | E2E aceptación G01 |
| oxlint | `package.json lint` | Linting |

## 2. Niveles de QA

| ID | Nivel | Alcance |
|----|-------|---------|
| Q01 | Unitarios | Lógica pura, utilidades, parsers (media URL, validaciones) |
| Q02 | Componentes | Componentes CES aislados (harness React real) |
| Q03 | Patrones | Patrones de navegación, selección, fecha, overlay |
| Q04 | Superficies | Cada superficie TARGET en aislamiento |
| Q05 | Recorridos POV | Recorrido completo de cada POV |
| Q06 | Cross-POV | Operaciones entre POV (ver QA-CROSS-POV.md) |
| Q07 | Auth/autorización/aislamiento | Roles, capabilities, RLS, multirol |
| Q08 | Fidelidad visual | ORIGINAL → TARGET → RUNTIME comparación |
| Q09 | Motion y continuidad | Transiciones, indicadores, overlays, reduced motion |
| Q10 | Responsive y accesibilidad | 320–1440px, WCAG 2.2 AA, teclado, focus |
| Q11 | Regresiones y rendimiento | Carga, navegación, mutaciones, cold start |
| Q12 | Aceptación independiente | EGM + Acceptance Auditor (read-only) |

## 3. Contrato de escenario

Cada escenario registra: ID, objetivo, obligación, superficies, identidades, permisos, datos iniciales, fixtures, precondiciones, entorno, ruta, pasos, operación, resultado esperado, assertions, persistencia, seguridad, recuperación, limpieza de datos QA, evidencia, archivo de prueba, runner, comando.

## 4. Datos QA y cuatro cuentas

Ver `qa/CUENTAS-QA.md` y `qa/FIXTURES.md`.

## 5. Fidelidad visual

Procedimiento ORIGINAL → TARGET → RUNTIME. Capturas comparativas en 320/360/390/430/768/1280/1440.

## 6. Rendimiento

Baselines representativos: carga inicial, navegación, renderizado, montajes, actualizaciones, consultas, mutaciones, solicitudes duplicadas, assets, motion, respuesta a interacción, carga de datos, mobile, desktop, cold start.

No inventar presupuestos de rendimiento. Determinar valores fundamentados.

## 7. Publicación

Ver `deployment/`.
