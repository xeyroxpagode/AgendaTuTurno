# Backup y restauración (gratuito)

## Exportación

```powershell
./scripts/cloud-backup.ps1
```

Genera `artifacts/cloud/backups/<timestamp>/` con:

- `schema.sql` — dump lógico del esquema (sin datos).
- `data.sql` — dump `data-only`.
- `manifest.json` — fecha, proyecto y SHA256 de ambos archivos.

Prueba real: `20261126-001343`, 367.756 bytes de esquema, 13.885 bytes de
datos (sin filas porque staging está vacío).

## Restauración aislada (probada)

```powershell
# 1. Esquema Auth gestionado por Supabase (solo en entorno local):
docker exec supabase_db_youngkingz-h01 pg_dump -U postgres -d postgres --schema=auth --schema-only `
  | Out-File -LiteralPath "$env:TEMP\opencode\ykz-auth-schema.sql" -Encoding utf8

# 2. Restaurar en una base NUEVA (no toca la original):
node scripts/cloud-restore-db.mjs artifacts/cloud/backups/20261126-001343 `
  --admin-url "postgresql://postgres:postgres@127.0.0.1:56022/postgres" `
  --create-database ykz_restore_probe `
  --pre-sql "$env:TEMP\opencode\ykz-auth-schema.sql"
```

Resultado verificado: `restore_verified domain_tables=101`.

## Limitaciones honestas

- Supabase Free **no incluye PITR**; este es un backup lógico, no point-in-time.
- El dump no incluye usuarios Auth ni la tabla `supabase_migrations`.
  Para una restauración completa con datos reales, el destino debe ser un
  **proyecto Supabase nuevo** (que ya trae `auth`), no una base vacía.
- La verificación local usa el esquema `auth` del contenedor como preludio y
  omite `data.sql` cuando no hay filas; con datos reales el preludio no basta.
- No se programó cron de backup: Supabase Free no ofrece scheduling gratuito
  confiable. La frecuencia debe ejecutarse desde CI/máquina local con
  secretos disponibles; hoy es manual.
- Por esto **no se declara PRODUCTION READY**: falta backup automático y
  probado con datos reales.
