// Crea un negocio y un OWNER de QA aislado en Supabase staging.
// Lee secretos de archivos temporales; no los imprime.
// Uso: DATABASE_URL=<pooler> SUPABASE_KEYS_FILE=<json> QA_PASSWORD_FILE=<txt> node scripts/cloud-qa-seed.mjs
import fs from "node:fs";
import { randomUUID } from "node:crypto";
import postgres from "postgres";

const databaseUrl = process.env.DATABASE_URL;
const keysFile = process.env.SUPABASE_KEYS_FILE;
const passwordFile = process.env.QA_PASSWORD_FILE;
const email = process.env.QA_EMAIL ?? "qa-owner-cloud@example.test";
if (!databaseUrl || !keysFile || !passwordFile) {
  console.error("Se requieren DATABASE_URL, SUPABASE_KEYS_FILE y QA_PASSWORD_FILE");
  process.exit(1);
}

const keyBytes = fs.readFileSync(keysFile);
const keyText = keyBytes[0] === 0xff && keyBytes[1] === 0xfe
  ? keyBytes.toString("utf16le").replace(/^\uFEFF/, "")
  : keyBytes.toString("utf8").replace(/^\uFEFF/, "");
const keys = JSON.parse(keyText);
const serviceKey = (keys.find((k) => k.name === "service_role" && k.type === "legacy") ?? {}).api_key;
const projectRef = "ftgjwyfnpnpkhonienwk";
const supabaseUrl = `https://${projectRef}.supabase.co`;
if (!serviceKey) { console.error("No hay service_role key"); process.exit(1); }

let password = fs.existsSync(passwordFile) ? fs.readFileSync(passwordFile, "utf8").trim() : "";
if (!password) {
  password = `Qa-${randomUUID().replaceAll("-", "")}-Aa1!`;
  fs.writeFileSync(passwordFile, password, { encoding: "utf8", mode: 0o600 });
}

const adminRes = await fetch(`${supabaseUrl}/auth/v1/admin/users`, {
  method: "POST",
  headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, "Content-Type": "application/json" },
  body: JSON.stringify({ email, password, email_confirm: true }),
});
const adminBody = await adminRes.json();
if (!adminRes.ok && !String(adminBody.msg ?? "").includes("already")) {
  console.error(`AUTH_USER_FAILED: ${adminRes.status} ${adminBody.msg ?? adminBody.error ?? ""}`);
  process.exit(1);
}
const authUserId = adminBody.id;
if (!authUserId) {
  const lookup = await fetch(`${supabaseUrl}/auth/v1/admin/users?page=1&per_page=100`, {
    headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
  });
  const list = await lookup.json();
  const found = (list.users ?? []).find((u) => u.email === email);
  if (!found) { console.error("No se pudo resolver el usuario de QA"); process.exit(1); }
  var resolvedId = found.id;
} else {
  var resolvedId = authUserId;
}

const sql = postgres(databaseUrl, { ssl: "require", max: 1 });
try {
  const result = await sql.begin(async (tx) => {
    let business = await tx`select id from business.businesses where provisioning_key = ${"young-kingz-pilot"} limit 1`;
    if (!business.length) {
      business = await tx`
        insert into business.businesses(id, provisioning_key, display_name, timezone)
        values (${randomUUID()}, ${"young-kingz-pilot"}, ${"Young Kingz QA"}, ${"America/Argentina/Buenos_Aires"})
        returning id`;
    }
    const businessId = business[0].id;
    await tx`update business.businesses set status = 'ACTIVE' where id = ${businessId}`;
    const existing = await tx`select id from iam.user_accounts where auth_user_id = ${resolvedId} limit 1`;
    if (existing.length) return { businessId, accountId: existing[0].id, created: false };

    const person = await tx`insert into iam.persons(first_name, last_name) values (${"QA"}, ${"Owner"}) returning id`;
    const staff = await tx`
      insert into team.staff_members(business_id, person_id, employment_status, access_status)
      values (${businessId}, ${person[0].id}, 'ACTIVE', 'ACTIVE') returning id`;
    await tx`insert into team.staff_relationship_periods(business_id, staff_member_id) values (${businessId}, ${staff[0].id})`;
    await tx`insert into iam.staff_role_states(business_id, staff_member_id) values (${businessId}, ${staff[0].id})`;
    await tx`
      insert into iam.role_assignments(business_id, staff_member_id, role, effective_at)
      values (${businessId}, ${staff[0].id}, 'OWNER', now())`;
    const account = await tx`
      insert into iam.user_accounts(person_id, auth_user_id, verified_email, status)
      values (${person[0].id}, ${resolvedId}, ${email}, 'ACTIVE') returning id`;
    return { businessId, accountId: account[0].id, created: true };
  });
  console.log(`qa_seed business=${result.businessId} account=${result.accountId} created=${result.created}`);
} catch (error) {
  console.error(`QA_SEED_FAILED: ${error.message}`);
  process.exitCode = 1;
} finally {
  await sql.end({ timeout: 5 });
}
