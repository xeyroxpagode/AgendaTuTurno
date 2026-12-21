import { businessOrigin } from "../../lib/commercial.js";
import type { FastifyRequest } from "fastify";
import { DomainError, issueInvitationSchema } from "@youngkingz/contracts";
import type { Actor } from "./authorization.js";
import { audit, executeOperation, type Tx } from "../system/operations.js";
import { assertActorStillAuthorized } from "./staff-authority.js";
import { createOpaqueToken, stableHash } from "../../lib/crypto.js";
import { database, supabaseAdmin } from "../../lib/runtime.js";
import { rows, sql } from "../../lib/sql.js";

export async function listInvitations(actor:Actor,staffId:string){return rows(sql`select id,email::text,status::text status,delivery_status::text "deliveryStatus",expires_at "expiresAt",created_at "createdAt" from iam.account_invitations where business_id=${actor.businessId} and staff_member_id=${staffId} order by created_at desc`);}

async function deliver(email:string,id:string,businessId:string){const redirectTo=`${await businessOrigin(businessId)}/activate?invitation=${id}`;let {error}=await supabaseAdmin.auth.admin.inviteUserByEmail(email,{redirectTo});if(error&&["email_exists","user_already_exists"].includes(error.code??"")||error?.message.toLowerCase().includes("already")){const fallback=await supabaseAdmin.auth.signInWithOtp({email,options:{shouldCreateUser:false,emailRedirectTo:redirectTo}});error=fallback.error;}await database.client`update iam.account_invitations set delivery_status=${error?"FAILED":"SENT"},delivery_error_code=${error?.code??null},updated_at=now() where id=${id}`;if(error)throw new DomainError("EXTERNAL_OUTCOME_UNKNOWN","Invitation was recorded but email delivery failed",502,{invitationId:id});}

export async function issueInvitation(actor: Actor, staffId: string, raw: unknown, operation: string, capability: "iam.invitations.issue" | "iam.invitations.reissue" = "iam.invitations.issue") {
  const input = issueInvitationSchema.parse(raw);
  const authorize = (tx: Tx) => assertActorStillAuthorized(tx, actor, capability, { staffMemberId: staffId });
  const result = await executeOperation({ operationId: operation, command: "invitation.issue", actor, payload: { staffId, ...input }, authorizeReplay: authorize }, async tx => {
    const [member] = await tx`select id from team.staff_members where id=${staffId} and business_id=${actor.businessId} for update`;
    await authorize(tx);
    if (!member) throw new DomainError("NOT_FOUND", "Staff member not found", 404);
    await tx`update iam.account_invitations set status='SUPERSEDED',updated_at=now()
      where business_id=${actor.businessId} and staff_member_id=${staffId} and status='PENDING'`;
    const opaque = createOpaqueToken();
    const [invitation] = await tx`insert into iam.account_invitations(business_id,staff_member_id,email,token_hash,expires_at)
      values (${actor.businessId},${staffId},${input.email},${opaque.hash},now()+interval '72 hours') returning id,email::text`;
    await audit(tx, { actor, operationId: operation, action: "invitation.issued", capability, resourceType: "INVITATION", resourceId: invitation!.id, changes: { email: input.email } });
    return invitation!;
  });
  if (!result.replayed) await deliver(result.data.email, result.data.id, actor.businessId);
  return result;
}

export async function reissueInvitation(actor:Actor,invitationId:string,operation:string){const previous=(await rows<{staff_member_id:string,email:string}>(sql`select staff_member_id,email::text email from iam.account_invitations where id=${invitationId} and business_id=${actor.businessId}`))[0];if(!previous)throw new DomainError("NOT_FOUND","Invitation not found",404);return issueInvitation(actor,previous.staff_member_id,{email:previous.email},operation,"iam.invitations.reissue");}

export async function revokeInvitation(actor: Actor, invitationId: string, operation: string) {
  const authorize = (tx: Tx) => assertActorStillAuthorized(tx, actor, "iam.invitations.revoke");
  return executeOperation({ operationId: operation, command: "invitation.revoke", actor, payload: { invitationId }, authorizeReplay: authorize }, async tx => {
    const [item] = await tx`select id from iam.account_invitations where id=${invitationId} and business_id=${actor.businessId} and status='PENDING' for update`;
    await authorize(tx);
    if (!item) throw new DomainError("NOT_FOUND", "Pending invitation not found", 404);
    await tx`update iam.account_invitations set status='REVOKED',revoked_at=now(),updated_at=now()
      where id=${item.id} and business_id=${actor.businessId}`;
    await audit(tx, { actor, operationId: operation, action: "invitation.revoked", capability: "iam.invitations.revoke", resourceType: "INVITATION", resourceId: invitationId });
    return item;
  });
}

function bearer(request:FastifyRequest){const value=request.headers.authorization;if(!value?.startsWith("Bearer "))throw new DomainError("UNAUTHENTICATED","Authentication is required",401);return value.slice(7);}

export async function acceptInvitation(request: FastifyRequest, invitationId: string, operationId: string) {
  const { data, error } = await supabaseAdmin.auth.getUser(bearer(request));
  if (error || !data.user?.email || !data.user.email_confirmed_at) throw new DomainError("UNAUTHENTICATED", "Verified identity is required", 401);
  const user = data.user;
  const verifiedEmail = user.email!;
  const email = verifiedEmail.toLowerCase();
  const requestHash = stableHash({ invitationId, email });
  const result = await database.client.begin(async tx => {
    await tx`select pg_advisory_xact_lock(hashtextextended(${operationId}, 104))`;
    const [prior] = await tx`select o.request_hash,o.command_name,o.status::text status,o.response_body,a.auth_user_id
      from system.operation_attempts o left join iam.user_accounts a on a.id=o.actor_account_id
      where o.operation_id=${operationId} for update of o`;
    if (prior) {
      if (prior.command_name !== "invitation.accept" || prior.request_hash !== requestHash || prior.auth_user_id !== user.id) {
        throw new DomainError("IDEMPOTENCY_CONFLICT", "Operation is bound to the original invitation and identity", 409);
      }
      if (prior.status === "SUCCEEDED") return { response: prior.response_body };
      throw new DomainError("CONFLICT", "Acceptance is being reconciled", 409);
    }
    const [target] = await tx`select business_id,staff_member_id from iam.account_invitations where id=${invitationId} and lower(email::text)=${email}`;
    if (!target) {
      const [exists] = await tx`select 1 from iam.account_invitations where id=${invitationId}`;
      throw new DomainError("INVITATION_INVALID", "Invitation is invalid for this identity", exists ? 403 : 404);
    }
    const [member] = await tx`select person_id,access_status::text access_status,employment_status::text employment_status
      from team.staff_members where id=${target.staff_member_id} and business_id=${target.business_id} for update`;
    const [invitation] = await tx`select * from iam.account_invitations
      where id=${invitationId} and business_id=${target.business_id} and staff_member_id=${target.staff_member_id} for update`;
    if (!member || !invitation) throw new DomainError("INVITATION_INVALID", "Invitation is invalid", 404);
    if (String(invitation.email).toLowerCase() !== email) throw new DomainError("INVITATION_INVALID", "Invitation belongs to another verified email", 403);
    if (invitation.status === "ACCEPTED") {
      const [existing] = await tx`select id from iam.user_accounts where id=${invitation.accepted_by_account_id} and auth_user_id=${user.id}`;
      if (!existing) throw new DomainError("INVITATION_INVALID", "Invitation belongs to its original identity", 403);
      return { response: { accepted: true, accountId: existing.id, staffMemberId: invitation.staff_member_id } };
    }
    if (invitation.status === "EXPIRED") return { expired: true };
    if (invitation.status !== "PENDING") throw new DomainError("INVITATION_INVALID", "Invitation is not pending", 409);
    if (new Date(invitation.expires_at).getTime() <= Date.now()) {
      await tx`update iam.account_invitations set status='EXPIRED',updated_at=now() where id=${invitationId}`;
      return { expired: true };
    }
    if (member.employment_status === "INACTIVE" || member.access_status === "REVOKED" || member.access_status === "SUSPENDED") {
      throw new DomainError("ACCESS_RESTRICTED", "Staff access cannot be activated through this invitation", 403);
    }
    await tx`insert into system.operation_attempts(operation_id,business_id,command_name,request_hash) values (${operationId},${invitation.business_id},'invitation.accept',${requestHash})`;
    const byAuth=await tx`select id,person_id from iam.user_accounts where auth_user_id=${user.id} for update`;const byPerson=await tx`select id,auth_user_id from iam.user_accounts where person_id=${member.person_id} for update`;let accountId:string;
    if(byAuth.length&&byAuth[0]!.person_id!==member.person_id)throw new DomainError("CONFLICT","Authenticated account belongs to another Person",409);
    if(byPerson.length&&byPerson[0]!.auth_user_id&&byPerson[0]!.auth_user_id!==user.id)throw new DomainError("CONFLICT","Person is linked to another identity",409);
    if(byPerson.length){accountId=byPerson[0]!.id;await tx`update iam.user_accounts set auth_user_id=${user.id},verified_email=${verifiedEmail},status='ACTIVE',updated_at=now() where id=${accountId}`;}else{const [account]=await tx`insert into iam.user_accounts(person_id,auth_user_id,verified_email,status) values (${member.person_id},${user.id},${verifiedEmail},'ACTIVE') returning id`;accountId=account!.id;}
    await tx`insert into iam.account_security_states(account_id) values (${accountId}) on conflict(account_id) do nothing`;
    await tx`update team.staff_members set employment_status='ACTIVE',access_status='ACTIVE',revision=revision+1,updated_at=now() where id=${invitation.staff_member_id}`;
    await tx`update iam.role_assignments set effective_at=coalesce(effective_at,now()),revision=revision+1 where staff_member_id=${invitation.staff_member_id} and revoked_at is null`;
    await tx`update iam.account_invitations set status='ACCEPTED',accepted_by_account_id=${accountId},accepted_at=now(),updated_at=now() where id=${invitationId}`;
    await tx`update business.businesses set status=case when status='PROVISIONED' and exists(select 1 from iam.role_assignments where staff_member_id=${invitation.staff_member_id} and role='OWNER' and revoked_at is null) then 'ACTIVE'::business.business_status else status end,version=version+1,updated_at=now() where id=${invitation.business_id}`;
    const response={accepted:true,accountId,staffMemberId:invitation.staff_member_id};await tx`update system.operation_attempts set actor_account_id=${accountId},status='SUCCEEDED',response_status=200,response_body=${JSON.stringify(response)}::jsonb,completed_at=now() where operation_id=${operationId}`;await tx`insert into system.audit_events(business_id,actor_account_id,operation_id,action,capability,resource_type,resource_id,outcome,changes) values (${invitation.business_id},${accountId},${operationId},'invitation.accepted','iam.self.update','INVITATION',${invitationId},'SUCCEEDED',${JSON.stringify({staffMemberId:invitation.staff_member_id})}::jsonb)`;return { response };
  });
  if (result.expired) throw new DomainError("INVITATION_EXPIRED", "Invitation expired", 410);
  return result.response;
}
