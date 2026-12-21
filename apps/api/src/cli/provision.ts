import { randomUUID } from "node:crypto";
import { BUSINESS_DISPLAY_NAME, BUSINESS_PROVISIONING_KEY, BUSINESS_TIMEZONE, assertYoungKingzLocalDatabase } from "@youngkingz/config";
import { database, runtime } from "../lib/runtime.js";

assertYoungKingzLocalDatabase(runtime.databaseUrl);
const result=await database.client.begin(async tx=>{await tx`select pg_advisory_xact_lock(hashtext(${BUSINESS_PROVISIONING_KEY}))`;const existing=await tx`select id,display_name,timezone,status::text status,version from business.businesses where provisioning_key=${BUSINESS_PROVISIONING_KEY}`;if(existing.length){if(existing[0]!.display_name!==BUSINESS_DISPLAY_NAME||existing[0]!.timezone!==BUSINESS_TIMEZONE)throw new Error("Provisioning conflict: existing Young Kingz data is incompatible");return {created:false,business:existing[0]};}const id=randomUUID();const operationId=randomUUID();const response=JSON.stringify({id});const changes=JSON.stringify({provisioningKey:BUSINESS_PROVISIONING_KEY,status:'PROVISIONED'});await tx`insert into business.businesses(id,provisioning_key,display_name,timezone) values (${id},${BUSINESS_PROVISIONING_KEY},${BUSINESS_DISPLAY_NAME},${BUSINESS_TIMEZONE})`;await tx`insert into system.operation_attempts(operation_id,business_id,command_name,request_hash,status,response_status,response_body,completed_at) values (${operationId},${id},'business.provision','young-kingz-pilot-v1','SUCCEEDED',200,${response}::jsonb,now())`;await tx`insert into system.audit_events(business_id,operation_id,action,resource_type,resource_id,outcome,changes) values (${id},${operationId},'business.provisioned','BUSINESS',${id},'SUCCEEDED',${changes}::jsonb)`;return {created:true,business:{id,display_name:BUSINESS_DISPLAY_NAME,timezone:BUSINESS_TIMEZONE,status:'PROVISIONED',version:1}};});
const [shop] = await database.client`
  select public_slug from business.businesses where id=${result.business.id}
`;
if (!shop?.public_slug) throw new Error("Missing commercial slug after provisioning");
console.log(JSON.stringify({
  ...result,
  commercialUrl: `https://${shop.public_slug}.agendatuturno.qd.je/`,
}, null, 2));
await database.client.end();
