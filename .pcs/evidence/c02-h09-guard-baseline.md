# Guardas H09 — base QA observada

Fecha: 2026-12-07. Contenido sin secretos: sólo nombre de base y patrones de guarda.

## Hecho comprobado

El entorno QA declarado por `C:\Users\thega\AppData\Local\Temp\opencode\ykz-h010-qa\qa.env` apunta a:

- Host: `127.0.0.1`
- Puerto: `55322`
- Base: `postgres`

Tras el reinicio del servidor, `55322` no escuchaba (`DB not listening`), por lo que la ejecución de pruebas quedó además bloqueada por `ECONNREFUSED`.

## Guardas encontradas en el código

| Archivo | Guarda | Resultado esperado |
|---|---|---|
| `tests/h09/api/reporting-api.spec.ts:15-18` | `/^youngkingz_h0[78]_/` | BLOCKED en `postgres` |
| `tests/h09/api/reporting-concurrency.spec.ts:33` | `startsWith("youngkingz_h08_qa_h09rec_20261125")` | BLOCKED |
| `tests/h09/support/f2.ts:31-33` | `startsWith("youngkingz_h08_qa_h09rec_20261125")` | BLOCKED |
| `tests/h09/integration/reporting-oracles.spec.ts:16-18` | `/^youngkingz_h0[78]_/` | BLOCKED |

## Veredicto

Las pruebas H09 ejecutadas el 2026-12-03 con 8 suites/36 pruebas omitidas no son PASS ni FAIL funcional: fueron **BLOCKED** por guardas de seguridad de base QA. Para reintentarlas hace falta un entorno aislado con base `youngkingz_h05_*`/`youngkingz_h08_qa_h09rec_*` y servicios PostgreSQL/GoTrue activos. No se modifica el entorno ni se relajan las guardas.
