# Reconciliación A01 → estado actual

A01 se ejecutó sobre `116148f` (H05), hoy obsoleto. El checkpoint actual es
`3406bff` (H09). Se reauditó el estado remoto; esto es lo que cambió y lo que
sigue vigente.

| Hallazgo A01 | Estado hoy | Acción |
|---|---|---|
| Supabase Cloud sin auditar (P0) | **Resuelto** | Proyecto auditado por Management API y SQL Editor: 0 usuarios, 0 migraciones, 2 proyectos activos en el workspace. |
| Railway sin autenticar (P0) | **Cambió** | Ya no es hosting prioritario. Render se usa por API token; Railway queda como alternativa futura (sesión de browser disponible). |
| `api.agendatuturno.qd.je` inexistente (P1) | **Vigente** | No se creó DNS. Se usan URLs `onrender.com` para staging. |
| `assertYoungKingzLocalDatabase` (P2) | **Vigente** | Sigue limitado a CLIs locales; no bloquea el runtime Cloud. |
| CORS/cookies/redirects (P2) | **Parcial** | CORS y orígenes resueltos por variables. Redirects de Auth y verificación de dominio Resend siguen pendientes. |
| RLS habilitado sin políticas (P2) | **Vigente** | Aislamiento depende del backend. Riesgo para SaaS multi-business. |
| CI solo H01–H03 (P2) | **Parcial** | Se agregaron 38 tests unitarios H04–H09. Integración/E2E siguen locales. |
| Swagger `/docs` expuesto (P2) | **Vigente** | No se desactivó en producción; superficie a revisar antes de comercial. |
| `supabase/config.toml` inválido | **Resuelto** | `[local_smtp]` → `[inbucket]`; la CLI local y `link` funcionan. |
| Start del API con `node dist/server.js` | **Nuevo P0 resuelto** | No arranca por workspaces TS. Se cambió a `tsx src/server.ts`. |

## Fuentes por autoridad

1. Código y migraciones del checkpoint `3406bff` / `96478d3` (contrato final).
2. Respuestas de la API de Render y la Management API de Supabase (estado remoto real).
3. Documentación oficial de planes Free (límites).
4. CLOUD_A01_CORRECTIVE_REPORT.md (historia, no contrato).

No se reescribió el informe A01 original; este documento registra la
reconciliación sin fingir que el informe siempre dijo lo actual.
