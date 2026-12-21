/**
 * H03.U04 · Excepciones Staff autorizadas (override cancel/reschedule).
 */
import { DomainError } from "@youngkingz/contracts";
import { cancelBooking } from "./cancel.js";
import { rescheduleBooking } from "./reschedule.js";
import type { Tx } from "../../system/operations.js";

export async function staffExceptionCancel(input: {
  businessId: string; reservationId: string; expectedRevision: number; reason: string;
  actorAccountId: string; operationId: string; now?: Date; authorize?: (tx: Tx) => Promise<void>;
}) {
  if (!input.reason || input.reason.trim().length < 3) throw new DomainError("VALIDATION_ERROR", "reason is required", 400);
  return cancelBooking({
    businessId: input.businessId,
    reservationId: input.reservationId,
    expectedRevision: input.expectedRevision,
    principal: "STAFF",
    accountId: input.actorAccountId,
    reason: input.reason,
    operationId: input.operationId,
    bypassCutoff: true,
    now: input.now,
    authorize: input.authorize,
  });
}

export async function staffExceptionReschedule(input: {
  businessId: string; reservationId: string; expectedRevision: number;
  localDate: string; visibleStart: string; professionalPreference?: { type: "ANY" } | { type: "SPECIFIC"; staffMemberId: string };
  reason: string; actorAccountId: string; operationId: string; now?: Date; authorize?: (tx: Tx) => Promise<void>;
}) {
  if (!input.reason || input.reason.trim().length < 3) throw new DomainError("VALIDATION_ERROR", "reason is required", 400);
  const result = await rescheduleBooking({
    businessId: input.businessId,
    reservationId: input.reservationId,
    expectedRevision: input.expectedRevision,
    principal: "STAFF",
    accountId: input.actorAccountId,
    localDate: input.localDate,
    visibleStart: input.visibleStart,
    professionalPreference: input.professionalPreference,
    allowStaffOverride: true,
    reason: input.reason,
    operationId: input.operationId,
    bypassCutoff: true,
    now: input.now,
    authorize: input.authorize,
  });
  return result;
}
