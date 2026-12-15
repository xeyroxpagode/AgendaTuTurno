import { contextSwitchSchema, DomainError, type Capability, type RoleCode } from "@youngkingz/contracts";
import type { Actor } from "./authorization.js";
import { executeOperation, audit } from "../system/operations.js";
import { rows, sql } from "../../lib/sql.js";
import { assertActorStillAuthorized } from "./staff-authority.js";

export async function contexts(actor:Actor){return rows(sql`select ra.id "roleAssignmentId",ra.role::text role,case when s.active_role_assignment_id=ra.id then true else false end active from iam.role_assignments ra left join iam.access_sessions s on s.id=${actor.accessSessionId} where ra.business_id=${actor.businessId} and ra.staff_member_id=${actor.staffMemberId} and ra.revoked_at is null and ra.effective_at is not null order by ra.created_at`);}
export async function currentContext(actor:Actor){return {businessId:actor.businessId,staffMemberId:actor.staffMemberId,accessSessionId:actor.accessSessionId,roleAssignmentId:actor.roleAssignmentId,role:actor.role,revision:actor.contextRevision,capabilities:[...actor.capabilities]};}
export async function switchContext(actor: Actor, raw: unknown, operation: string) {
  const input = contextSwitchSchema.parse(raw);
  return executeOperation({
    operationId: operation, command: "context.switch", actor, payload: input,
    authorizeReplay: async (tx) => {
      await assertActorStillAuthorized(tx, actor, "iam.contexts.switch");
      const [original] = await tx`select s.context_revision from system.audit_events e
        join iam.access_sessions s on s.id=e.resource_id and s.business_id=e.business_id
        where e.business_id=${actor.businessId} and e.operation_id=${operation} and e.action='context.switched'
          and e.resource_type='ACCESS_SESSION' and s.id=${actor.accessSessionId} and s.active_role_assignment_id=${input.roleAssignmentId}`;
      if (!original || Number(original.context_revision) !== input.revision + 1) {
        throw new DomainError("STALE_REVISION", "Context changed in another tab", 409);
      }
    },
  }, async (tx) => {
    const [current] = await tx`select context_revision from iam.access_sessions
      where id=${actor.accessSessionId} and revoked_at is null and expires_at > clock_timestamp() for update`;
    if (!current) throw new DomainError("SESSION_REVOKED", "Session is revoked", 401);
    if (Number(current.context_revision) !== input.revision) throw new DomainError("STALE_REVISION", "Context changed in another tab", 409);
    await assertActorStillAuthorized(tx, actor, "iam.contexts.switch");
    const [target] = await tx`select id,role::text role from iam.role_assignments
      where id=${input.roleAssignmentId} and business_id=${actor.businessId} and staff_member_id=${actor.staffMemberId}
        and revoked_at is null and effective_at is not null for share`;
    if (!target) throw new DomainError("FORBIDDEN", "Requested context is not active", 403);
    await tx`update iam.access_sessions set active_role_assignment_id=${input.roleAssignmentId},context_revision=context_revision+1,last_seen_at=now() where id=${actor.accessSessionId}`;
    await tx`insert into iam.user_context_preferences(account_id,business_id,role_assignment_id)
      values (${actor.accountId},${actor.businessId},${input.roleAssignmentId})
      on conflict(account_id,business_id) do update set role_assignment_id=excluded.role_assignment_id,revision=iam.user_context_preferences.revision+1,updated_at=now()`;
    await audit(tx, { actor, operationId: operation, action: "context.switched", capability: "iam.contexts.switch", resourceType: "ACCESS_SESSION", resourceId: actor.accessSessionId, changes: { roleAssignmentId: input.roleAssignmentId } });
    return { roleAssignmentId: input.roleAssignmentId, role: target.role as RoleCode, revision: input.revision + 1 };
  });
}
export function permissions(actor:Actor):{role:RoleCode;capabilities:Capability[]}{return {role:actor.role,capabilities:[...actor.capabilities]};}
