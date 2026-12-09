# 01 — CURRENT_BASELINE

Estado real del código, el despliegue y la infraestructura al momento de la auditoría.
Fecha de recolección: 2026-11-26/27 (hora local `America/Argentina/Buenos_Aires`;
los servicios remotos reportan UTC). Todo lo aquí afirmado está obtenido de
lecturas directas; lo que no pudo verificarse se marca como tal.

## 1. Workspaces, ramas y HEAD

| Workspace | Rama | HEAD local | HEAD remoto | Estado |
|---|---|---|---|---|
| `YoungKingZ-H09-Implementation` (cwd de la auditoría) | `feature/h09-global-reporting-implementation` | `dccf740` | `dccf740` | Limpio (`git status --short` vacío). |
| `YoungKingZ-Cloud-Free-Deployment` | `cloud/free-deployment` | `03dfb2b` | `96478d3` | Limpio; local **4 commits por delante** del remoto. |

Worktrees activos detectados (no se modificó ninguno):

- `YoungKingZ-Owner-Design` `745169e` (`main`)
- `YoungKingZ-Barber-Design` / `YoungKingZ-Reception-Design` `44936c8`
- `YoungKingZ-Cloud-Free-Deployment` `03dfb2b`
- `YoungKingZ-H01-Implementation` `35aab9e` y cinco worktrees temporales en
  `~/.local/share/opencode/worktree/fdffe9/` todos en `35aab9e` (detached)
- `YoungKingZ-H05-Handoff` `a80ae20`, `YoungKingZ-H07-H08-Implementation` `23b7957`
- `YoungKingZ-H09-Implementation` `dccf740`
- `YoungKingZ-U03-Baseline-Verify` `9f06d0b`, `YoungKingZ-U03-Implementation` `72ca98b`

No se crearon ramas ni worktrees, no se hizo `git reset`/`clean`, no se
realizaron commits ni push.

## 2. Commit efectivamente desplegado

Consultado a la API de Render (`GET /v1/services/{id}/deploys?limit=6`), con el
token leído de un archivo temporal **nunca impreso**:

| Servicio | Deploy `live` | Commit del deploy | Trigger | Fecha (UTC) |
|---|---|---|---|---|
| Web `youngkingz-web-staging` | `dep-dc3qbc6c6qcc73bjneq0` | `96478d38ccb7c92ceebb1f48891bece66faf926f` | `manual` | 2026-11-26 03:21→03:23 |
| API `youngkingz-api-staging` | `dep-dc47v1eq1p3s73d6jp3g` | `96478d38ccb7c92ceebb1f48891bece66faf926f` | `api` | 2026-11-26 18:50→18:52 |

**Conclusión confirmada:** el código productivo en Cloud es `96478d3`
(`cloud: readiness for Render Free and Supabase staging`), **no** `03dfb2b`
(local) y **no** `dccf740` (H09 final). `autoDeploy = no` en ambos servicios;
por eso los commits posteriores no se han desplegado.

### Diferencias entre desplegado e implementaciones posteriores

- `git diff --name-only 96478d3..03dfb2b -- apps/api` → **sin cambios**.
- `git diff --name-only 96478d3..03dfb2b -- apps/web/src` → **sin cambios**.
- Los 4 commits locales posteriores (`62e1dbd`, `4166f9d`, `a8bb4c3`, `03dfb2b`)
  añaden solo `scripts/cloud-*.ps1|mjs` y documentación: 325 inserciones en
  4 scripts de setup/CI/backup/dominio. **No hay divergencia de código de aplicación.**
- `3406bff` (checkpoint H09 para Cloud) y `dccf740` (H09 final) tienen **árbol
  idéntico** (`git diff 3406bff dccf740` vacío). La "última versión funcional
  aceptada" documentada en el paquete Cloud es ese checkpoint H09; el despliegue
  contiene ese mismo código funcional más las adaptaciones Cloud (ruta `/health`,
  `HOST`/`PORT`, matcher del proxy y `render.yaml`).

Por tanto no existe una brecha funcional H09 pendiente de desplegar que explique
la lentitud; el diagnóstico debe buscarse en código compartido, base de datos,
autenticación e infraestructura.

## 3. Configuración efectiva de Web / API

Fuente: API de Render (lectura directa) + `render.yaml` + `apps/*/package.json`.

| Parámetro | Web | API |
|---|---|---|
| Región | `oregon` | `oregon` |
| Plan | `free` | `free` |
| Instancias | 1 | 1 |
| Build plan | `starter` | `starter` |
| Cache de build | `no-cache` | `no-cache` |
| Runtime | `node` | `node` |
| `autoDeploy` | `no` | `no` |
| Rama configurada | `cloud/free-deployment` | `cloud/free-deployment` |
| Build command | `pnpm install --frozen-lockfile --prod=false && pnpm --filter @youngkingz/web build` | índice con `@youngkingz/api` |
| Start command | `pnpm --filter @youngkingz/web start` | `pnpm --filter @youngkingz/api start` → `tsx src/server.ts` |
| Health check | `/health` | `/health` |
| Dominio | `agendatuturno.qd.je` (verificado) + `*.onrender.com` | `youngkingz-api-staging.onrender.com` |

`tsx` en producción es una decisión documentada de Cloud (los workspaces
exponen TypeScript y `node --experimental-strip-types` falla con *parameter
properties*); el `tsc` del build no alimenta el proceso final. Consecuencia de
rendimiento: transpilación en cada arranque, dentro de un plan que ya suspende
por inactividad.

**Verificación de árbol (resuelve una ambigüedad detectada en la revisión):**
`git show 96478d3:apps/api/package.json` → `"start": "tsx src/server.ts"`;
`git show HEAD:apps/api/package.json` (Cloud local `03dfb2b`) → lo mismo;
`git -C YoungKingZ-H09-Implementation show dccf740:apps/api/package.json` →
`"start": "node dist/server.js"`. Es decir, el cambio a `node dist` existe
**solo en la rama H09**, no en el despliegue. Toda afirmación de esta auditoría
sobre `tsx` se refiere al commit desplegado `96478d3`.

## 4. Configuración efectiva de Supabase

- Proyecto activo: **`ftgjwyfnpnpkhonienwk` / `YoungKingzBarber`**, región
  **`us-east-1` (Virginia del Norte)**, `ACTIVE_HEALTHY`, PostgreSQL **17.11.0.003**.
- `supabase projects list` muestra además 3 proyectos `INACTIVE`
  (`Sportbook-Core` `sa-east-1`, `Sportbook` `us-west-2` y otro `us-west-2`).
  Esto **actualiza** la afirmación anterior de "2 proyectos activos" del
  documento `ENVIRONMENTS.md`: hoy solo está activo YoungKingzBarber.
- 37 migraciones aplicadas en el despliegue; el dump lógico local contiene
  97 sentencias `CREATE TABLE` y 68 tablas con RLS habilitado. La cifra "101
  tablas de dominio" proviene del script de verificación histórico y no se
  confirmó por recuento directo del dump.
- **0 sentencias `CREATE POLICY`**: todas las tablas con RLS carecen de
  políticas; el API usa `service_role` y el aislamiento depende exclusivamente
  de los filtros `business_id` del backend. Es un riesgo de seguridad/tenant,
  no una causa directa de latencia (RLS se omite para `service_role`).
- Conexión en Render: pooler regional `aws-0-us-east-1.pooler.supabase.com:6543`
  en modo transacción (IPv4). El host directo `db.<ref>.supabase.co` solo
  publica AAAA y Render Free no tiene salida IPv6 (`ENETUNREACH`, corregido en
  `a8bb4c3`). El pool del API es `postgres(..., { max: 10, prepare: false })`.
- Realtime: `supabase/config.toml` tiene `[realtime] enabled = true`, pero no
  hay tablas añadidas a la publicación `supabase_realtime` en migraciones ni
  en el dump.

## 5. Dominio y red

- `https://agendatuturno.qd.je` → Web, certificado TLS válido y forzado a
  HTTPS, registro `A @ 216.24.57.1` en DNS DigitalPlat (zona `hosted`).
- `api.agendatuturno.qd.je` **no existe**; el API permanece en
  `youngkingz-api-staging.onrender.com`.
- Supabase `site_url` y redirects apuntan al dominio final; `WEB_ORIGIN` y
  `CORS_ALLOWLIST` actualizados y aplicados en el deploy `dep-dc47v1eq1p3s73d6jp3g`.
- Discrepancia geográfica **confirmada**: cliente (Argentina) → Render
  **Oregón (US West)** → Supabase **Virginia (US East)** → vuelta. Afecta a
  cada autenticación remota y a cada query.

## 6. Estado de recursos y limitaciones observadas

- No fue posible obtener CPU/memoria de Render: `GET /v1/services/{id}/metrics`
  responde **404** con el token disponible. No hay afirmación cuantitativa de
  uso de recursos; se registra como `UNVERIFIED`.
- Render Free: suspensión tras 15 min de inactividad con reactivación lenta;
  medido en esta auditoría (ver `02_BENCHMARK_EVIDENCE.md`): dominio frío
  **~42.8 s**, API frío **sin respuesta en 70 s** (latencia real ≥70 s, no
  determinada), Web alterno caliente 238 ms.
- Supabase Free: 500 MB DB, 5 GB egress, pausa tras 1 semana de inactividad,
  email integrado 2/h, sin PITR; backup lógico manual verificado localmente.
- `/docs` (Swagger) accesible sin autenticar; `/docs/json` devuelve 97 KB con
  el listado completo de rutas.

## 7. Fuentes y autoridad

1. API REST de Render y Supabase CLI (estado remoto real) — autoridad máxima.
2. Código en `96478d3` / `03dfb2b` (contrato de implementación).
3. `YOUNGKINGZ_CLOUD_FREE_DEPLOYMENT/*.md` (historia y decisiones; se reutiliza
   sin repetir la auditoría Cloud anterior).
4. Mediciones de esta auditoría (`02_BENCHMARK_EVIDENCE.md`).

Los documentos históricos no se reescribieron: `ENVIRONMENTS.md` queda como
registro de su fecha y este documento registra la actualización de datos.
