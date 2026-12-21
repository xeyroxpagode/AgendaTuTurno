import { DomainError } from "@youngkingz/contracts";
import type { Tx } from "../system/operations.js";
import type { ClientPrincipal } from "./service.js";

export type AuthenticatedClientSession = ClientPrincipal & { tokenExpiresAt: Date };

export async function assertClientStillAuthorized(tx: Tx, session: AuthenticatedClientSession): Promise<void> {
  const [active] = await tx`
    select s.id from iam.client_access_sessions s
    join iam.user_accounts a on a.id=s.account_id
    join iam.client_identity_states i on i.account_id=a.id
    where s.id=${session.clientSessionId} and s.provider_session_id=${session.providerSessionId}
      and a.id=${session.accountId} and a.auth_user_id=${session.authUserId} and a.status='ACTIVE'
      and i.status='ACTIVE' and i.verified_phone_e164=${session.verifiedPhone}
      and s.revoked_at is null and s.expires_at > clock_timestamp()
      and s.security_revision_at_creation=a.security_revision and a.security_revision=${session.securityRevision}
    for share of a,i,s`;
  if (!active || session.tokenExpiresAt.getTime() <= Date.now()) {
    throw new DomainError("SESSION_REVOKED", "La sesión Client ya no está autorizada", 401);
  }
}
