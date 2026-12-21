// GoTrue runs in postgres. Only the isolated RC1 database needs a local
// projection of the real provider rows required by the domain foreign keys.
import postgres from "postgres";
import { buildApp } from "../../apps/api/src/app.js";
import { runtime, supabaseAdmin } from "../../apps/api/src/lib/runtime.js";
import { requireLocalAuthFixture } from "../../tests/support/local-auth-fixture.js";

requireLocalAuthFixture(runtime.databaseUrl, runtime.supabaseUrl);
const url = new URL(runtime.databaseUrl);
if (url.pathname !== "/youngkingz_h10_rc1" || runtime.host !== "127.0.0.1") {
  throw Error("RC1 QA database and loopback required");
}
const domain = postgres(url.href, {max: 3});
url.pathname = "/postgres";
const provider = postgres(url.href, {max: 3});
const app = await buildApp();
app.addHook("onRequest", async request => {
  const token = request.headers.authorization?.match(/^Bearer (.+)$/i)?.[1];
  if (!token) return;
  const { data: { user } } = await supabaseAdmin.auth.getUser(token);
  if (!user) return;
  const { session_id: id } = JSON.parse(Buffer.from(token.split(".")[1]!, "base64url").toString());
  if (!id) return;
  const [session] = await provider`select created_at::text from auth.sessions where id=${id} and user_id=${user.id}`;
  if (!session) return;
  await domain`insert into auth.users(id,email,phone) values (${user.id},${user.email ?? null},${user.phone ?? null}) on conflict (id) do nothing`;
  await domain`insert into auth.sessions(id,user_id,created_at) values (${id},${user.id},${session.created_at}) on conflict (id) do nothing`;
});
await app.listen({ host: runtime.host, port: runtime.port });
