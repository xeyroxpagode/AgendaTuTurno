import postgres from "postgres";
import { mirrorLocalProviderToken, requireLocalAuthFixture } from "../../support/local-auth-fixture";

export async function mirrorProviderSession(accessToken: string): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL!;
  requireLocalAuthFixture(databaseUrl, process.env.SUPABASE_URL ?? "http://127.0.0.1:55321");
  const sql = postgres(databaseUrl, { max: 1 });
  try {
    await mirrorLocalProviderToken(sql, databaseUrl, accessToken);
  } finally {
    await sql.end();
  }
}
