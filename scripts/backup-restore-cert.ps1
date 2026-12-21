$ErrorActionPreference = "Stop"
& (Join-Path $PSScriptRoot "assert-local-supabase.ps1")
$container = "supabase_db_youngkingz-h01"
$restoreDb = "youngkingz_h01_restore_cert"
$dumpInContainer = "/tmp/youngkingz-h01-custom.dump"
$evidenceDir = Join-Path $PSScriptRoot "..\docs\h01\evidence\runtime"
New-Item -ItemType Directory -Force -Path $evidenceDir | Out-Null
$existing = docker exec $container psql -U postgres -d postgres -tAc "select 1 from pg_database where datname='$restoreDb'"
if ($existing -eq "1") { throw "Restore database already exists; refusing to overwrite $restoreDb." }

# Dump completo de la aplicación: excluye sólo esquemas de plataforma.
docker exec $container pg_dump -U postgres -d postgres -Fc --no-owner --no-privileges --exclude-schema=auth --exclude-schema=storage --exclude-schema=realtime --exclude-schema=_realtime --exclude-schema=supabase_functions --exclude-schema=supabase_migrations --exclude-schema=vault --exclude-schema=graphql --exclude-schema=graphql_public --exclude-schema=extensions --exclude-schema=net --exclude-schema=public --exclude-schema=pgbouncer -f $dumpInContainer
docker cp "${container}:$dumpInContainer" (Join-Path $evidenceDir "youngkingz-h01-cert.dump") | Out-Null
# El event trigger de plataforma (GraphQL placeholder) no pertenece a la aplicación restaurada.
docker exec $container sh -c "pg_restore -l $dumpInContainer | grep -v 'EVENT TRIGGER' > /tmp/youngkingz-h01-restore.list"
docker exec $container createdb -U postgres -T template0 $restoreDb
$appSchemas = "'business','iam','team','catalog','availability','booking','attendance','sales','money','cash','obligations','checkout','corrections','orders','courses','econ','inventory','clients','media','absence','portfolio','system'"
$keyTables = @("business.businesses","iam.persons","iam.user_accounts","team.staff_members","catalog.services","booking.reservations","attendance.attendances","sales.sales","money.money_operations","inventory.entries","orders.product_orders","courses.course_sessions","system.audit_events")
try {
  # Preparar el destino: extensiones de plataforma y rol pgbouncer que el dump referencia.
  docker exec $container psql -U postgres -d $restoreDb -v ON_ERROR_STOP=1 -c "create schema if not exists auth; create table auth.users(id uuid primary key); create schema if not exists extensions; create schema if not exists vault; create extension if not exists pgcrypto; create extension if not exists citext; create extension if not exists btree_gist;" | Out-Null
  docker exec $container psql -U postgres -d $restoreDb -v ON_ERROR_STOP=0 -c "create role pgbouncer;" | Out-Null
  docker exec $container pg_restore -U postgres -d $restoreDb --section=pre-data --use-list=/tmp/youngkingz-h01-restore.list $dumpInContainer
  $authIds = docker exec $container psql -U postgres -d postgres -tAc "select distinct auth_user_id from iam.user_accounts where auth_user_id is not null"
  foreach ($authId in $authIds) {
    $cleanId = $authId.Trim()
    if ($cleanId -notmatch "^[0-9a-f-]{36}$") { throw "Unexpected Auth UUID in backup source." }
    docker exec $container psql -U postgres -d $restoreDb -v ON_ERROR_STOP=1 -c "insert into auth.users(id) values ('$cleanId');" | Out-Null
  }
  docker exec $container pg_restore -U postgres -d $restoreDb --section=data --use-list=/tmp/youngkingz-h01-restore.list $dumpInContainer
  docker exec $container pg_restore -U postgres -d $restoreDb --section=post-data --use-list=/tmp/youngkingz-h01-restore.list $dumpInContainer

  # 1) Conteos de tablas clave: recuperación de datos reales, no sólo 4 tablas.
  foreach ($table in $keyTables) {
    $source = (docker exec $container psql -U postgres -d postgres -tAc "select count(*) from $table").Trim()
    $restored = (docker exec $container psql -U postgres -d $restoreDb -tAc "select count(*) from $table").Trim()
    if ($source -ne $restored) { throw "Backup verification failed for $table. Source=$source Restored=$restored" }
  }
  # 2) Integridad estructural: tablas/vistas, funciones, triggers y constraints por esquema.
  $fingerprintSql = "select (select count(*) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname in ($appSchemas) and c.relkind in ('r','p','v','m','S')), (select count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname in ($appSchemas)), (select count(*) from pg_trigger t join pg_class c on c.oid=t.tgrelid join pg_namespace n on n.oid=c.relnamespace where not t.tgisinternal and n.nspname in ($appSchemas)), (select count(*) from pg_constraint k join pg_namespace n on n.oid=k.connamespace where n.nspname in ($appSchemas))"
  $sourcePrint = (docker exec $container psql -U postgres -d postgres -tAc $fingerprintSql).Trim()
  $restoredPrint = (docker exec $container psql -U postgres -d $restoreDb -tAc $fingerprintSql).Trim()
  if ($sourcePrint -ne $restoredPrint) { throw "Structural verification failed. Source=$sourcePrint Restored=$restoredPrint" }
  Write-Output "Backup and isolated restore verified: tables=$($keyTables.Count) fingerprint=$restoredPrint"
}
finally {
  docker exec $container dropdb -U postgres --if-exists $restoreDb
}
