import { z } from "zod";
import type { Actor } from "../iam/authorization.js";
import { rows, sql } from "../../lib/sql.js";
import { saleSnapshot } from "./domain.js";
import { database } from "../../lib/runtime.js";
import { deriveSaleBalance, requireCapability } from "../h05/domain.js";
import { resolveAttendanceScope } from "../attendance/commands.js";

/**
 * H05 · CAP-05-01 Sales · consultas.
 * Todo se filtra por el `business_id` del Actor: no hay forma de leer datos
 * de otro negocio (F38).
 */

export const saleQuerySchema = z.object({
  status: z.enum(["DRAFT", "CONFIRMED", "CANCELLED", "ALL"]).default("ALL"),
  balance: z.enum(["PENDING", "PARTIAL", "SETTLED", "ALL"]).default("ALL"),
  queue: z.literal("COLLECTION").optional(),
  attendanceId: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  before: z.string().datetime().optional(),
  beforeId: z.string().uuid().optional()
}).strict();

export async function listSales(actor: Actor, query: z.infer<typeof saleQuerySchema>) {
  requireCapability(actor, "sales.create");
  const collection = query.queue === "COLLECTION";
  const attendanceScope = collection && (actor.capabilities.has("attendance.read") || actor.capabilities.has("attendance.read.all"))
    ? resolveAttendanceScope(actor) : null;
  const attendanceName = attendanceScope ? sql`, (select at.contact_snapshot->>'name' from attendance.attendances at
    where at.business_id=s.business_id and at.id=s.attendance_id
      ${attendanceScope.staffMemberId ? sql`and at.attended_by_staff_member_id=${attendanceScope.staffMemberId}` : sql``}) "attendanceName"` : sql``;
  const items = await rows<{ totalMinor: number; settledMinor: number }>(sql`
    with scoped as (select s.id, s.status::text status, s.source::text source, s.attendance_id "attendanceId",
           s.currency, s.total_minor::int "totalMinor", s.revision::int revision,
            s.confirmed_at "confirmedAt", s.cancelled_at "cancelledAt",
            to_char(s.created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') "createdAt",
           coalesce((
             select sum(a.amount_minor)::int from money.money_allocations a
               join money.money_operations m on m.business_id=a.business_id and m.id=a.money_operation_id
              where a.business_id=s.business_id and a.target_type='SALE' and a.target_id=s.id and m.status='SUCCEEDED'
           ),0)::int "settledMinor",
           (select count(*)::int from sales.sale_lines l where l.business_id=s.business_id and l.sale_id=s.id and l.superseded_at is null)::int "lineCount",
           coalesce((select jsonb_agg(jsonb_build_object('name',l.name,'kind',l.kind,'quantity',l.quantity,
                     'unitPriceMinor',l.unit_price_minor,'lineTotalMinor',l.line_total_minor) order by l.revision,l.position)
              from sales.sale_lines l where l.business_id=s.business_id and l.sale_id=s.id and l.superseded_at is null), '[]'::jsonb) lines
           ${attendanceName}
      from sales.sales s
     where s.business_id=${actor.businessId}
       ${query.status !== "ALL" ? sql`and s.status=${query.status}` : sql``}
       ${collection ? sql`and s.status in ('DRAFT','CONFIRMED')` : sql``}
       ${query.attendanceId ? sql`and s.attendance_id=${query.attendanceId}` : sql``}
        ${query.before ? query.beforeId ? sql`and (s.created_at,s.id)<(${query.before}::timestamptz,${query.beforeId}::uuid)` : sql`and s.created_at<${query.before}::timestamptz` : sql``}
    ) select * from scoped
      where (${query.balance}='ALL' or (case when "settledMinor"<=0 then 'PENDING' when "settledMinor">="totalMinor" then 'SETTLED' else 'PARTIAL' end)=${query.balance})
        ${collection ? sql`and ("settledMinor"<=0 or "settledMinor"<"totalMinor")` : sql``}
      order by "createdAt" desc, id desc
     limit ${query.limit}`);
  return items.map((item) => ({ ...item, balance: deriveSaleBalance(item.totalMinor, item.settledMinor) }));
}

export async function getSale(actor: Actor, saleId: string) {
  requireCapability(actor, "sales.create");
  const result = await database.client.begin(async (tx) => saleSnapshot(tx, actor.businessId, saleId));
  return result;
}
