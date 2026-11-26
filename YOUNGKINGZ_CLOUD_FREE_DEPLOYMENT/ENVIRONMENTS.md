# Entornos y cupo

## Staging (actual)

| Capa | Valor |
|---|---|
| Supabase | `ftgjwyfnpnpkhonienwk` (BarbersPro, us-east-1), FREE, ACTIVE_HEALTHY |
| Web | `https://youngkingz-web-staging.onrender.com` (Render Free, Oregon) |
| API | `https://youngkingz-api-staging.onrender.com` (Render Free, Oregon) |
| Rama | `cloud/free-deployment` |
| Datos | 0 usuarios Auth;QA aísla por `business_id`; sin usuarios reales |

Auditoría previa al uso: `auth.users = 0`, sin `supabase_migrations`, solo
schemas `graphql`, `pg_toast`, `public`. Por eso se pudo usar como staging sin
sobrescribir datos reales. **No se compartió con usuarios reales.**

## Producción (no creada)

No existe proyecto Supabase de producción separado. Supabase Free permite
solo 2 proyectos activos y ambos están ocupados:

- `ftgjwyfnpnpkhonienwk` — YoungKingzBarber (este staging).
- `pkidoxngqdwoummbdlop` — familyhub (otro Owner; **no se pausó**).

Opciones para habilitar producción, en orden de preferencia:

1. Obtener autorización del otro Owner para pausar `familyhub` y crear un
   proyecto Free nuevo. No ejecutado.
2. Contratar Supabase Pro (USD 25/mes). Fuera del presupuesto USD 0.
3. Reutilizar el proyecto actual para producción **solo después** de migrar
   QA a otro entorno; hoy incumpliría la separación exigida.

## Aislamiento de QA

- Las pruebas usan `business_id` aleatorios y actores de prueba (`@example.test`).
- Ningún flujo de QA usa cuentas reales ni datos de clientes reales.
- La base de staging no contiene datos de producción porque aún no hay producción.

## Regla de separación

Nunca compartir base entre QA y usuarios reales. Si se crea el proyecto de
producción, el de staging permanece con sus migraciones propias y se
sincroniza Only-forward, sin copias inversas.
