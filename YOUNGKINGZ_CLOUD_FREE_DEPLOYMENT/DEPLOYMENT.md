# Despliegue reproducible

## Precondiciones

- Rama `cloud/free-deployment` publicada en `origin`.
- Archivos temporales (fuera del repo):
  - `render-token.txt`
  - `supabase-staging-keys.json` (`supabase projects api-keys -o json`)
  - `supabase-staging-db-password.txt`
- Supabase CLI vinculada: `supabase link --project-ref ftgjwyfnpnpkhonienwk`.

## Base de datos

```powershell
supabase db push --yes                 # 37 migraciones, forward-only
$env:DATABASE_URL = "postgresql://postgres:<password>@db.ftgjwyfnpnpkhonienwk.supabase.co:5432/postgres?sslmode=require"
node scripts/cloud-verify-db.mjs       # migrations=37 domain_tables=101

# Runtime en Render (IPv4 obligatorio):
# postgresql://postgres.ftgjwyfnpnpkhonienwk:<password>@aws-0-us-east-1.pooler.supabase.com:6543/postgres?sslmode=require
```

Nunca ejecutar `db reset` contra staging: es destructivo. Para cambios de
esquema, crear una migración nueva con timestamp posterior.

## Servicios Render

```powershell
./scripts/cloud-render-setup.ps1
```

El script es idempotente: crea los servicios si faltan y aplica todas las
variables de entorno. Los secretos se leen de los archivos temporales;
`render.yaml` declara los mismos servicios con `sync: false` para secretos.

Variables sensibles (valores reales **no versionados**):

| Servicio | Variables |
|---|---|
| API | `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `WEB_ORIGIN`, `CORS_ALLOWLIST`, `BOOKING_GUEST_KEY_V1`, `BOOKING_QUOTE_SECRET` |
| Web | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_API_URL` |

Fijas: `NODE_ENV=production`, `BOOKING_RECOVERY_DELIVERY_CHANNEL=ENVELOPE`,
`ENABLE_CLIENT_BOOKING=true`.

## Verificación posterior

```powershell
Invoke-RestMethod https://youngkingz-api-staging.onrender.com/health
Invoke-RestMethod https://youngkingz-web-staging.onrender.com/health
```

Si un servicio está dormido, el primer request puede tardar ~1 minuto
(limitación del plan Free, no error de aplicación).

## Rollback

1. **Código:** revertir el servicio al deploy anterior desde Render
   (`/v1/services/{id}/deploys` → `POST /rollback` o dashboard). No se hizo
   `autoDeploy`, así que el rollback no dispara un redeploy automático.
2. **Esquema:** no hay down-migrations. Restaurar desde el backup lógico en
   un proyecto/database aislado y migrar hacia adelante; ver
   `BACKUP_RESTORE.md`.
3. **DNS:** no se modificó; no hay rollback de DNS pendiente.
4. **Secretos:** rotar `BOOKING_GUEST_KEY_V1`, `BOOKING_QUOTE_SECRET` y la
   contraseña DB si se expusieron; la contraseña DB fue compartida por chat
   durante esta operación y debe rotarse antes de producción.
