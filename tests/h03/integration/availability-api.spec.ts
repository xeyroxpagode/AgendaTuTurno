import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { afterAll,beforeAll,describe,expect,it } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../../../apps/api/src/app";
import { seedStaffAgendaBusiness, STAFF_CREATE_DATE, type StaffAgendaSeed } from "./staff-agenda-fixtures";
import { database } from "../../../apps/api/src/lib/runtime";
import { mirrorLocalAuthSession, mirrorLocalAuthUser, requireLocalAuthFixture } from "../../support/local-auth-fixture";
import { lockAvailabilityGuard } from "../../../apps/api/src/modules/availability/guard";

const supabaseUrl=process.env.SUPABASE_URL??"http://127.0.0.1:55321";
const databaseUrl = process.env.DATABASE_URL!;
const anonKey=process.env.SUPABASE_ANON_KEY??"";
let app:FastifyInstance;
let fixture: StaffAgendaSeed;
let ownerToken="",receptionToken="",barberToken="";

async function signIn(email:string,password:string){
  const client=createClient(supabaseUrl,anonKey,{auth:{persistSession:false,autoRefreshToken:false}});
  const result=await client.auth.signInWithPassword({email,password});
  if(result.error)throw result.error;
  const session = result.data.session;
  if (!session) throw new Error("GoTrue sign-in did not return a session");
  await mirrorLocalAuthSession(database.client, databaseUrl, session);
  return session.access_token;
}

const request=(token:string,method:string,url:string,payload?:unknown)=>app.inject({method,url,headers:{authorization:`Bearer ${token}`,"x-operation-id":randomUUID(),...(payload===undefined?{}:{"content-type":"application/json"})},payload});

beforeAll(async()=>{
  requireLocalAuthFixture(databaseUrl, supabaseUrl);
  if(!anonKey)throw new Error("SUPABASE_ANON_KEY is required");
  app=await buildApp();
  fixture = await seedStaffAgendaBusiness("Disponibilidad API QA");
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey) throw new Error("SUPABASE_SERVICE_ROLE_KEY is required");
  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
  const createActor = async (accountId: string) => {
    const email = `availability-${accountId}@example.test`;
    const password = `Qa-${randomUUID()}!x`;
    const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    if (error) throw error;
    await mirrorLocalAuthUser(database.client, databaseUrl, data.user.id, email);
    await database.client`update iam.user_accounts set auth_user_id=${data.user.id}, verified_email=${email} where id=${accountId}`;
    return signIn(email, password);
  };
  [ownerToken,receptionToken,barberToken]=await Promise.all([
    createActor(fixture.ownerAccount), createActor(fixture.receptionistAccount), createActor(fixture.barberAccount)
  ]);
});
afterAll(async()=>{await app.close();});

describe("H03.U03 API authorization",()=>{
  it("allows Owner and Receptionist reads but rejects Barber and Receptionist management",async()=>{
    expect((await request(ownerToken,"GET","/v1/businesses/current/hours")).statusCode).toBe(200);
    expect((await request(receptionToken,"GET","/v1/businesses/current/hours")).statusCode).toBe(200);
    expect((await request(barberToken,"GET","/v1/businesses/current/hours")).statusCode).toBe(403);
    const denied=await request(receptionToken,"PUT","/v1/businesses/current/hours",{expectedRevision:0,week:{MONDAY:[],TUESDAY:[],WEDNESDAY:[],THURSDAY:[],FRIDAY:[],SATURDAY:[],SUNDAY:[]}});
    expect(denied.statusCode).toBe(403);
  });

  it("allows Barber only through the self availability authority",async()=>{
    const result=await request(barberToken,"POST","/v1/availability/me/search",{serviceIds:[fixture.serviceCut],fromDate:STAFF_CREATE_DATE,throughDate:STAFF_CREATE_DATE});
    expect(result.statusCode).toBe(200);
    const availability = result.json();
    expect(availability).toMatchObject({ business: { id: fixture.business }, serviceIds: [fixture.serviceCut], days: [{ date: STAFF_CREATE_DATE }] });
    const slots = availability.days[0].slots;
    expect(slots.length).toBeGreaterThan(0);
    expect(slots.every((slot: { staffMemberId: string }) => slot.staffMemberId === fixture.barberStaff)).toBe(true);
    expect((await request(barberToken,"POST","/v1/availability/impacts/evaluate",{kind:"STAFF_SCHEDULE",removedServiceIds:[]})).statusCode).toBe(403);
  });

  it("fails a public tenant without Booking Policy closed and without leaking SQL",async()=>{
    const businessId=randomUUID();
    await database.client`insert into business.businesses(id,provisioning_key,display_name,timezone,status) values (${businessId},${`api-${businessId}`},'No policy','UTC','ACTIVE')`;
    const response=await app.inject({method:"POST",url:`/v1/public/businesses/${businessId}/availability/search`,headers:{"content-type":"application/json"},payload:{serviceIds:["b0000000-0000-4000-8000-000000000001"],fromDate:"2026-11-05",throughDate:"2026-11-05",professionalPreference:{type:"ANY"}}});
    expect(response.statusCode).toBe(409);
    expect(response.json()).toMatchObject({error:{code:"BOOKING_POLICY_MISSING"}});
    expect(response.body).not.toContain("postgres");
    await database.client`delete from business.businesses where id=${businessId}`;
  });

  it("rejects a queued Owner write when the authenticated session is revoked before the guard is released", async () => {
    const initial = await request(ownerToken, "GET", "/v1/businesses/current/hours");
    expect(initial.statusCode).toBe(200);
    const original = initial.json();
    expect(original.week.WEDNESDAY.length).toBeGreaterThan(0);
    const operationId = randomUUID();
    const { response } = await database.client.begin(async tx => {
      await lockAvailabilityGuard(tx, fixture.business);
      const [blocker] = await tx`select pg_backend_pid() pid`;
      const response = Promise.resolve(app.inject({
        method: "PUT", url: "/v1/businesses/current/hours",
        headers: { authorization: `Bearer ${ownerToken}`, "x-operation-id": operationId, "content-type": "application/json" },
        payload: { expectedRevision: original.revision, week: { ...original.week, WEDNESDAY: [] } },
      }));
      await expect.poll(async () => {
        const [waiting] = await database.client`select count(*)::int n from pg_stat_activity
          where ${Number(blocker?.pid)}=any(pg_blocking_pids(pid)) and query like '%availability.business_guards%'`;
        return waiting?.n;
      }, { interval: 25, timeout: 3_000 }).toBe(1);
      expect((await request(ownerToken, "POST", "/v1/iam/account-security/compromised")).statusCode).toBe(200);
      return { response };
    });
    const denied = await response;
    expect(denied.statusCode).toBe(401);
    expect(denied.json()).toMatchObject({ error: { code: "SESSION_REVOKED" } });
    const after = await request(receptionToken, "GET", "/v1/businesses/current/hours");
    expect(after.statusCode).toBe(200);
    expect(after.json()).toEqual(original);
    expect(await database.client`select 1 from system.audit_events where operation_id=${operationId}`).toHaveLength(0);
  }, 7_500);
});
