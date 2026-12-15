import { DomainError, grantableCapabilitiesByRole, roleCapabilities, type Capability, type RoleCode } from "@youngkingz/contracts";
import type { Actor } from "./authorization.js";
import type { Tx } from "../system/operations.js";

export async function assertActorStillAuthorized(tx: Tx, actor: Actor, capability?: Capability, scope?: { staffMemberId?: string }): Promise<void> {
  // Los comandos de prueba pueden operar sobre un Actor sin sesión; HTTP siempre autentica la suya.
  if (!actor.accessSessionId && !actor.roleAssignmentId) return;
  const [session] = await tx`
    select s.revoked_at "revokedAt", s.expires_at "expiresAt", s.active_role_assignment_id "activeRoleAssignmentId",
      s.context_revision "contextRevision"
    from iam.access_sessions s
    where s.id=${actor.accessSessionId} and s.business_id=${actor.businessId} and s.account_id=${actor.accountId}
      and s.staff_member_id=${actor.staffMemberId}
    for share`;
  if (!session || session.revokedAt || new Date(session.expiresAt as Date).getTime() <= Date.now()) {
    throw new DomainError("SESSION_REVOKED", "La sesión operativa ya no está vigente", 401);
  }
  const [assignment] = await tx`
    select r.id, r.role::text role, r.revoked_at "revokedAt"
    from iam.role_assignments r
    where r.id=${actor.roleAssignmentId} and r.business_id=${actor.businessId}
      and r.staff_member_id=${actor.staffMemberId} and r.effective_at is not null
    for share`;
  if (!assignment || assignment.revokedAt || assignment.id !== session.activeRoleAssignmentId || Number(session.contextRevision) !== actor.contextRevision) {
    throw new DomainError("FORBIDDEN", "El contexto de rol activo cambió durante la operación", 403);
  }
  if (!capability) return;
  const role = assignment.role as RoleCode;
  if (roleCapabilities[role]?.includes(capability)) return;
  if (grantableCapabilitiesByRole[role]?.includes(capability)) {
    const [grant] = await tx`
      select id from iam.capability_grants
      where role_assignment_id=${actor.roleAssignmentId} and capability=${capability} and revoked_at is null
        and valid_from <= clock_timestamp() and (expires_at is null or expires_at > clock_timestamp())
        and (scope->>'staffMemberId' is null or scope->>'staffMemberId'=${scope?.staffMemberId ?? null})
      for share`;
    if (grant) return;
  }
  throw new DomainError("FORBIDDEN", `Missing capability: ${capability}`, 403);
}
