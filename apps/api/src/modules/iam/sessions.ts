import { DomainError, terminateSessionsSchema } from "@youngkingz/contracts";
import { tenantOrigin } from "../../lib/commercial.js";
import { runtime, supabaseAdmin } from "../../lib/runtime.js";
import { rows, sql } from "../../lib/sql.js";
import type { Actor } from "./authorization.js";

export async function requestStaffPasswordRecovery(email: string, origin?: string) {
  const redirectTo = new URL("/auth/callback", tenantOrigin(origin) ? origin : runtime.webOrigin).href;
  await supabaseAdmin.auth.resetPasswordForEmail(email, { redirectTo });
  return { accepted: true, message: "If the account exists, recovery instructions will be sent." };
}

export async function reconcileStaffSessions(accountId: string) {
  await rows(sql`
    update iam.access_sessions s set revoked_at=now(),revoked_reason='PROVIDER_SESSION_ENDED'
    where s.account_id=${accountId} and s.revoked_at is null and s.auth_session_id is not null
      and not exists (
        select 1 from auth.sessions provider
        join iam.user_accounts account on account.auth_user_id=provider.user_id
        where provider.id::text=s.auth_session_id and account.id=s.account_id
      )`);
}

export async function terminateStaffSessions(actor: Actor, authorization: string, body: unknown) {
  const { scope } = terminateSessionsSchema.parse(body);
  const [current] = await rows<{ auth_session_id: string }>(sql`
    select auth_session_id from iam.access_sessions where id=${actor.accessSessionId} and account_id=${actor.accountId}`);
  if (!current?.auth_session_id) throw new DomainError("SESSION_REVOKED", "Session is no longer active", 401);

  const providerScope = scope === "ALL" ? "global" : scope === "CURRENT" ? "local" : "others";
  const { error } = await supabaseAdmin.auth.admin.signOut(authorization.slice("Bearer ".length), providerScope);
  if (error) throw new DomainError("EXTERNAL_OUTCOME_UNKNOWN", "Could not confirm session termination. Check your active sessions before trying again.", 502);

  const target = scope === "CURRENT" ? sql`auth_session_id=${current.auth_session_id}`
    : scope === "OTHERS" ? sql`auth_session_id is distinct from ${current.auth_session_id}` : sql`true`;
  const revoked = await rows(sql`
    update iam.access_sessions s set revoked_at=now(),revoked_reason='USER_TERMINATED'
    where account_id=${actor.accountId} and revoked_at is null and ${target}
      and not exists (
        select 1 from auth.sessions provider
        join iam.user_accounts account on account.auth_user_id=provider.user_id
        where provider.id::text=s.auth_session_id and account.id=s.account_id
      )
    returning id`);
  return { terminated: revoked.length };
}
