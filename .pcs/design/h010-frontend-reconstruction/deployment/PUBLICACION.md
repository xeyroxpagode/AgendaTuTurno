# Publicación (DR-D18)

> Fuente: render.yaml, scripts cloud, contratos H01–H09. No ejecutar push ni despliegue durante este dry run.

## 1. Rama y diferencias

| Elemento | Rama desarrollo | Rama Cloud |
|----------|-----------------|------------|
| Rama | `cloud/free-deployment` (actual) | `cloud/free-deployment` (misma) |
| HEAD | `7e86689` | `7e86689` (registrado) |
| Diferencias | Desarrollo local | Despliegue en Render |

## 2. Configuración Render

| Servicio | Nombre | Plan | Región | Rama | AutoDeploy | Health check |
|----------|--------|------|--------|------|------------|--------------|
| API | `youngkingz-api-staging` | Free | Oregon | cloud/free-deployment | false | `/health` |
| Web | `youngkingz-web-staging` | Free | Oregon | cloud/free-deployment | false | `/health` |

Build commands:
- API: `pnpm install --frozen-lockfile --prod=false && pnpm --filter @youngkingz/api build`
- Web: `pnpm install --frozen-lockfile --prod=false && pnpm --filter @youngkingz/web build`

Start commands:
- API: `pnpm --filter @youngkingz/api start`
- Web: `pnpm --filter @youngkingz/web start`

## 3. Variables requeridas (sin valores sensibles)

| Variable | Servicio | Sensible |
|----------|----------|----------|
| NODE_ENV | API, Web | No |
| DATABASE_URL | API | Sí (sync: false) |
| SUPABASE_URL | API, Web | Sí |
| SUPABASE_SERVICE_ROLE_KEY | API | Sí |
| WEB_ORIGIN | API | No |
| CORS_ALLOWLIST | API | No |
| BOOKING_GUEST_KEY_V1 | API | Sí |
| BOOKING_QUOTE_SECRET | API | Sí |
| BOOKING_RECOVERY_DELIVERY_CHANNEL | API | No (ENVELOPE) |
| ENABLE_CLIENT_BOOKING | API | No ("true") |
| NEXT_PUBLIC_SUPABASE_URL | Web | Sí |
| NEXT_PUBLIC_SUPABASE_ANON_KEY | Web | Sí |
| NEXT_PUBLIC_API_URL | Web | Sí |

## 4. Compatibilidad Supabase

- Proyecto YoungKingzBarber (Supabase Cloud)
- Project ref histórico: `ftgjwyfnpnpkhonienwk`
- Migraciones aplicables: verificar versión instalada antes de migrar
- Backups: verificar procedimiento
- Rollback: documentado por corte

## 5. Validación

- Health checks: `/health` en API y Web
- CORS: configurado en API
- Autenticación: Supabase Auth
- Versión efectiva: verificar tras build
- Cuatro cuentas remotas: Owner, Barber, Reception, Client
- Validación HTTPS: `https://agendatuturno.qd.je`

## 6. Servicio libre (free plan)

- Cold starts: ~60 segundos según mediciones previas
- AutoDeploy desactivado: despliegues manuales
- Distinguir: servicio dormido vs suspendido vs desplegando vs error de app vs error de conectividad vs incompatibilidad de config vs fallo de auth

## 7. Rollback

Por corte vertical, según CUTOVER-PLAN.md. Revertir cambios del corte fallido y revalidar dependencias.

## 8. Nota

La implementación posterior debe completarse y validarse localmente antes de solicitar la publicación definitiva. Agrupar cambios en un único push de publicación de una versión realmente completa. No solicitar otro push del mismo commit cuando ya esté en GitHub.
