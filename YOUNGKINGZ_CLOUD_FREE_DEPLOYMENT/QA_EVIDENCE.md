# Evidencia de QA (staging gratuito)

Fecha: 2026-11-26. Rama: `cloud/free-deployment`. Sin usuarios reales.

## Build y tipos

- `pnpm typecheck` + `pnpm build`: **PASS**.
- Next 16 compila 51 rutas; aparecen `/health` y las rutas H09
  `/historial`, `/resumen`, `/ventas/[id]`.
- API compila con `tsc` y arranca con `tsx src/server.ts`.

## Base de datos

- `supabase db push --yes`: **37 migraciones aplicadas** (H01–H09 + D20).
- `node scripts/cloud-verify-db.mjs`: `migrations=37 domain_tables=101`.

## Tests

- `vitest run tests/h04/unit tests/h05/unit tests/h06/unit tests/h08/unit tests/h09/unit`:
  **5 archivos, 38 tests, PASS**.
- H07 no tiene suite unitaria; cubierta por typecheck/build.
- Integración/E2E completas requieren GoTrue local y datos sembrados;

## Salud y API pública

| Verificación | Resultado |
|---|---|
| `GET /health` Web | `200 {"status":"ok","service":"youngkingz-web"}` |
| `GET /health` API | `200 {"status":"ok","service":"youngkingz-api"}` |
| `GET /v1/public/course-businesses` | `200 {"data":[]}` |
| `GET /v1/public/booking-businesses` | `200 {"businesses":[]}` |
| `GET /v1/iam/me` sin token | `401` |
| `GET /v1/reporting/owner-summary` sin token | `401` |
| `GET /v1/businesses/current` sin token | `401` |
| `OPTIONS /v1/reporting/owner-summary` desde origen Web | `204`, `access-control-allow-origin=https://youngkingz-web-staging.onrender.com` |

El estado vacío de las listas públicas es correcto: staging no tiene negocios
aprovisionados. No se crearon negocios ni usuarios de prueba reales.

## Navegador (surface check)

| Ruta | Resultado |
|---|---|
| `/` | Renderiza selector Cliente / Staff / Reservar / Cursos; sin errores. |
| `/reservar` | Renderiza pasos 1–4; sin alerta de error; sin errores de consola. |
| `/cursos/publicos` | Renderiza; sin alerta de error; sin errores de consola. |
| `/cliente/ingresar` | Renderiza formulario de acceso cliente. |
| `/agenda` (staff) | Redirige a `/login?reason=expired` → control del proxy activo. |

## Fallos encontrados y corregidos

1. **Deploy inicial de la API `update_failed`:** transitorio; se relanzó con
   `render deploys create ... --wait` y terminó `succeeded`.
2. **500 en endpoints públicos por `ENETUNREACH` IPv6:** los logs mostraron
   `connect ENETUNREACH 2600:1f18:...:5432`. El host directo de Supabase solo
   publica AAAA y Render Free no tiene salida IPv6. Corregido usando el pooler
   regional (`aws-0-us-east-1.pooler.supabase.com:6543`, A IPv4). Verificado:
   los tres endpoints pasan a 200.

## No cubierto / limitaciones informadas

- Recorridos autenticados de H01–H09 (Owner/Barber/Reception/Client): no se
  aprovisionó un usuario QA en staging; **no se usaron usuarios reales**.
- Concurrencia e idempotencia con datos reales: cubiertas por tests locales,
  no ejecutadas contra staging con carga.
- SMS: no disponible; canal `ENVELOPE`.
- SMTP: Resend aprobado pero sin dominio verificado; rige 2 emails/hora.
- E2E completo (Playwright) no ejecutado en staging.
- Dominio `agendatuturno.qd.je`: sin cambios de DNS.
- Suspensión de Render Free: no se validó estabilidad prolongada.

**Veredicto:** staging funcional dentro de los límites Free. No se declara
PRODUCTION READY.
