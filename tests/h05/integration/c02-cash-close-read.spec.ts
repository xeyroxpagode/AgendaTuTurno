import { beforeAll, describe, expect, it } from "vitest";
import type { Actor } from "../../../apps/api/src/modules/iam/authorization.js";
import { closeCashSession } from "../../../apps/api/src/modules/cash/commands.js";
import { cashSessionQuerySchema, getCashSnapshot, listCashSessions } from "../../../apps/api/src/modules/cash/queries.js";
import { database } from "../../../apps/api/src/lib/runtime.js";
import { assertQaDatabase, expectCode, op, openCash, seedActor, seedBusiness } from "../support.js";

/**
 * C02 · La autoridad para cerrar exige poder consultar la sesión que se cierra.
 * La lectura compuesta NO concede apertura ni movimientos de efectivo.
 */
describe("C02 · lectura de caja para quien puede cerrar sin abrir", () => {
  let owner: Actor;
  let closer: Actor;
  let unauthorised: Actor;
  let cashSessionId: string;

  beforeAll(async () => {
    await assertQaDatabase();
    const businessId = await seedBusiness("C02 Cierre sin apertura QA");
    owner = await seedActor(businessId, "OWNER", "Dueño C02");
    closer = await seedActor(businessId, "RECEPTIONIST", "Cajera cierre C02", { withoutCapabilities: ["cash.open"] });
    unauthorised = await seedActor(businessId, "RECEPTIONIST", "Sin caja C02", { withoutCapabilities: ["cash.open", "cash.close"] });
    cashSessionId = (await openCash(owner, "Caja C02 cierre QA")).cashSessionId;
  });

  it("quien sólo puede cerrar consulta sesiones y snapshot, y cierra con revision real", async () => {
    expect(closer.capabilities.has("cash.open")).toBe(false);
    expect(closer.capabilities.has("cash.close")).toBe(true);
    const sessions = await listCashSessions(closer, cashSessionQuerySchema.parse({ status: "OPEN" }));
    expect(sessions.some((session) => session.cashSessionId === cashSessionId)).toBe(true);
    const snapshot = await getCashSnapshot(closer, cashSessionId);
    expect(snapshot.cashSessionId).toBe(cashSessionId);
    expect(snapshot.expectedAmountMinor).toBe(10_000);

    await closeCashSession(closer, cashSessionId, {
      countedAmountMinor: 10_000, expectedRevision: snapshot.revision
    }, op());

    const [closed] = await database.client`
      select status::text status, difference_minor::int "differenceMinor" from cash.cash_sessions
       where business_id = ${closer.businessId} and id = ${cashSessionId}`;
    expect(String(closed?.status)).toBe("CLOSED");
    expect(Number(closed?.differenceMinor)).toBe(0);
  });

  it("sin cash.open ni cash.close la lectura sigue denegada", async () => {
    await expectCode(listCashSessions(unauthorised, cashSessionQuerySchema.parse({})), "FORBIDDEN");
    await expectCode(getCashSnapshot(unauthorised, cashSessionId), "FORBIDDEN");
  });
});
