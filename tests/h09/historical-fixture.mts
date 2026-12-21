// Fixture histórico sintético H09: hechos económicos e históricos consistentes
// en el período de los oráculos (2026-11-24..25) sobre una base QA aislada.
// No acredita flujos reales: permite que los oráculos SQL independientes y la
// API de Reporting se comparen sobre los MISMOS hechos persistidos.
import { randomUUID } from "node:crypto";
import postgres from "postgres";

const url = new URL(process.env.DATABASE_URL ?? "");
if (!/^youngkingz_h0[78]_/.test(url.pathname.slice(1)) || !["127.0.0.1", "localhost"].includes(url.hostname)) {
  throw new Error("Unsafe H09 historical fixture target");
}
const sql = postgres(url.href, { max: 1 });
const business = "11111111-1111-4111-8111-111111111111";
const owner = "33333333-3333-4333-8333-333333333333";
const MARKER = "H09-HISTORICAL-FIXTURE";
try {
  const [existing] = await sql`select id from money.money_operations where business_id=${business} and note=${MARKER} limit 1`;
  if (existing) {
    console.log("H09 historical fixture already present");
  } else {
    await sql.begin(async (tx) => {
      const occurred = new Date("2026-11-24T15:00:00.000Z");
      const attempt = async (command: string) => {
        const id = randomUUID();
        await tx`insert into system.operation_attempts(operation_id,business_id,actor_account_id,command_name,request_hash,principal_kind,principal_ref)
          values (${id},${business},${owner},${command},${randomUUID()},'STAFF',${owner})`;
        return id;
      };
      const paymentOp = await attempt("qa.h09.historical-payment");
      const [payment] = await tx`insert into money.money_operations(business_id,operation_id,kind,status,amount_minor,confirmed_minor,actor_account_id,note,created_at,resolved_at)
        values (${business},${paymentOp},'PAYMENT','SUCCEEDED',10000,10000,${owner},${MARKER},${occurred.toISOString()},${occurred.toISOString()}) returning id`;
      await tx`insert into money.money_components(business_id,money_operation_id,position,method,outcome,amount_minor,tendered_minor,change_minor)
        values (${business},${payment!.id},1,'CASH','CONFIRMED',6000,10000,4000),(${business},${payment!.id},2,'CARD','CONFIRMED',4000,null,0)`;
      await tx`insert into system.audit_events(business_id,actor_account_id,operation_id,action,capability,scope,resource_type,resource_id,outcome,occurred_at)
        values (${business},${owner},${paymentOp},'qa.h09.historical','qa.h09',${JSON.stringify({ type: "BUSINESS", businessId: business })}::jsonb,'MONEY_OPERATION',${payment!.id},'SUCCEEDED',${occurred.toISOString()})`;
    });
    console.log("H09 historical fixture prepared (money payment + audit event in 2026-11-24..25)");
  }
} finally {
  await sql.end();
}
