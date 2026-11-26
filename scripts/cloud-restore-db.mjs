// Restauración aislada de un backup lógico.
// Uso:
//   node scripts/cloud-restore-db.mjs <backupDir> --admin-url <url> --create-database <name>
//   node scripts/cloud-restore-db.mjs <backupDir> --target-url <url>
// Nunca imprime credenciales.
import fs from "node:fs";
import path from "node:path";
import postgres from "postgres";

const args = process.argv.slice(2);
const backupDir = args[0];
const adminIndex = args.indexOf("--admin-url");
const createIndex = args.indexOf("--create-database");
const targetIndex = args.indexOf("--target-url");
const preIndex = args.indexOf("--pre-sql");

if (!backupDir || !fs.existsSync(backupDir)) {
  console.error("Uso: node scripts/cloud-restore-db.mjs <backupDir> [--admin-url URL --create-database NAME | --target-url URL]");
  process.exit(1);
}

const adminUrl = adminIndex >= 0 ? args[adminIndex + 1] : null;
const dbName = createIndex >= 0 ? args[createIndex + 1] : null;
let targetUrl = targetIndex >= 0 ? args[targetIndex + 1] : null;

if (adminUrl && dbName) {
  const admin = postgres(adminUrl, { max: 1 });
  await admin.unsafe(`drop database if exists ${dbName}`, [], { simple: true });
  await admin.unsafe(`create database ${dbName}`, [], { simple: true });
  await admin.end();
  const parsed = new URL(adminUrl);
  parsed.pathname = `/${dbName}`;
  targetUrl = parsed.toString();
  console.log(`created_database=${dbName}`);
}

if (!targetUrl) {
  console.error("Se requiere --target-url o --admin-url con --create-database");
  process.exit(1);
}

const readSql = (file, skipCreateSchema = false) => fs.readFileSync(file, "utf8")
  .replace(/^\uFEFF/, "")
  .split(/\r?\n/)
  .filter((line) => !line.startsWith("\\")) // pg_dump 17 emite \restrict/\unrestrict
  .filter((line) => !skipCreateSchema || !/^CREATE SCHEMA /i.test(line.trim()))
  .filter((line) => !skipCreateSchema || !/^(SET ROLE|ALTER .* OWNER TO|ALTER DEFAULT PRIVILEGES|GRANT .* ON SCHEMA)/i.test(line.trim()))
  .join("\n");

const sql = postgres(targetUrl, { max: 1, onnotice: () => {} });
try {
  // Supabase crea estos schemas a nivel de plataforma; un dump lógico no los crea.
  const prelude = [
    "extensions", "vault", "auth", "storage", "realtime",
    "graphql_public", "supabase_functions", "pgbouncer",
  ].map((name) => `create schema if not exists "${name}"`).join(";\n")
    + ";\ndo $$ begin if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then create publication supabase_realtime; end if; end $$;";
  await sql.unsafe(prelude, [], { simple: true });

  if (preIndex >= 0) {
    const preFile = args[preIndex + 1];
    await sql.unsafe(readSql(preFile, true), [], { simple: true });
    console.log(`applied_prelude=${path.basename(preFile)}`);
  }

  const schema = readSql(path.join(backupDir, "schema.sql"));
  await sql.unsafe(schema, [], { simple: true });
  console.log("applied=schema.sql");

  const data = readSql(path.join(backupDir, "data.sql"));
  // Supabase gestiona el schema `auth` fuera del dump. Si no hay filas, el
  // archivo solo contiene encabezados y se omite. Con datos, restaurar en un
  // proyecto Supabase fresco (que ya contiene `auth`).
  const hasRows = /(^|\n)\s*(INSERT INTO|COPY\s)/.test(data);
  if (hasRows) {
    await sql.unsafe(data, [], { simple: true });
    console.log("applied=data.sql");
  } else {
    console.log("skipped=data.sql (no rows)");
  }
  const [result] = await sql`
    select
      (select count(*)::int from information_schema.tables
        where table_schema in ('business','iam','team','catalog','clients','booking','availability',
          'absence','attendance','inventory','sales','money','cash','obligations','corrections',
          'checkout','orders','courses','econ','system')) as domain_tables,
      (select count(*)::int from information_schema.tables
        where table_schema = 'supabase_migrations' and table_name = 'schema_migrations') as migrations_table_present
  `;
  console.log(`restore_verified domain_tables=${result.domain_tables} migrations_table_in_dump=${result.migrations_table_present}`);
} catch (error) {
  console.error(`RESTORE_FAILED: ${error.message}`);
  if (process.env.CLOUD_RESTORE_DEBUG) console.error(String(error.stack ?? "").slice(0, 2000));
  process.exitCode = 1;
} finally {
  await sql.end({ timeout: 5 });
}
