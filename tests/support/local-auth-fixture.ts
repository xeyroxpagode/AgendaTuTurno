import type { Session } from "@supabase/supabase-js";
import postgres from "postgres";

export function requireLocalAuthFixture(databaseUrl: string, supabaseUrl: string): void {
  const database = new URL(databaseUrl);
  const auth = new URL(supabaseUrl);
  if (database.hostname !== "127.0.0.1" || database.port !== "55322" ||
      auth.hostname !== "127.0.0.1" || auth.port !== "55321") {
    throw new Error("These fixtures require the local PostgreSQL and GoTrue services");
  }
}

export async function mirrorLocalAuthUser(
  database: ReturnType<typeof postgres>, databaseUrl: string, userId: string, email: string,
): Promise<void> {
  if (new URL(databaseUrl).pathname === "/postgres") return;
  await database`insert into auth.users(id,email) values (${userId},${email}) on conflict (id) do nothing`;
}

export async function mirrorLocalAuthSession(
  database: ReturnType<typeof postgres>, databaseUrl: string, session: Session,
): Promise<void> {
  await mirrorLocalProviderToken(database, databaseUrl, session.access_token);
}

export async function mirrorLocalProviderToken(
  database: ReturnType<typeof postgres>, databaseUrl: string, accessToken: string,
): Promise<void> {
  requireLocalAuthFixture(databaseUrl, process.env.SUPABASE_URL ?? "http://127.0.0.1:55321");
  const providerUrl = new URL(databaseUrl);
  if (providerUrl.pathname === "/postgres") return;
  providerUrl.pathname = "/postgres";
  const claims = JSON.parse(Buffer.from(accessToken.split(".")[1]!, "base64url").toString("utf8"));
  if (typeof claims.session_id !== "string" || typeof claims.sub !== "string") throw new Error("GoTrue did not return a session and user ID");

  const provider = postgres(providerUrl.href, { max: 1 });
  try {
    const [source] = await provider`select created_at::text as created_at from auth.sessions where id=${claims.session_id} and user_id=${claims.sub}`;
    if (!source) throw new Error("GoTrue session is missing in the provider database");
    await database`insert into auth.sessions(id,user_id,created_at)
      values (${claims.session_id},${claims.sub},${source.created_at}) on conflict (id) do nothing`;
  } finally {
    await provider.end();
  }
}

export async function readLocalBrowserAccessToken(page: import("@playwright/test").Page): Promise<string> {
  const cookies = await page.context().cookies(page.url());
  const first = cookies.find(cookie => /-auth-token(?:\.0)?$/.test(cookie.name));
  if (!first) throw new Error("The browser has no GoTrue session cookie");
  const prefix = first.name.replace(/\.0$/, "");
  let raw = first.value;
  if (first.name !== prefix) {
    for (let index = 1; ; index++) {
      const chunk = cookies.find(cookie => cookie.name === `${prefix}.${index}`);
      if (!chunk) break;
      raw += chunk.value;
    }
  }
  const session = JSON.parse(raw.startsWith("base64-") ? Buffer.from(raw.slice(7), "base64").toString("utf8") : raw);
  if (typeof session.access_token !== "string") throw new Error("The browser GoTrue cookie has no access token");
  return session.access_token;
}
