import { randomBytes, randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { signIn } from "../../h01/e2e/helpers";
import { assertG01Database, createG01Context, g01Api, mirrorBrowserSession, openG01Cash } from "../../h06/g01/runtime";

test("turno, atención, insumo y cobro quedan vinculados y son visibles según el rol", async ({ browser, page }, info) => {
  test.setTimeout(115_000);
  await assertG01Database();
  const owner = await createG01Context("OWNER");
  const barber = await createG01Context("BARBER", owner.businessId);
  const reception = await createG01Context("RECEPTIONIST", owner.businessId);
  const other = await createG01Context("OWNER");
  const { db, businessId } = owner;
  try {
    const request = async (path: string, token?: string, body?: unknown, operationId = randomUUID()) => {
      const headers: Record<string, string> = { "x-operation-id": operationId };
      if (token) headers.authorization = `Bearer ${token}`;
      if (body !== undefined) headers["content-type"] = "application/json";
      return page.request.fetch(`${g01Api}${path}`, { method: body === undefined ? "GET" : "POST", headers, data: body });
    };
    const ok = async (path: string, token?: string, body?: unknown, operationId?: string) => {
      const response = await request(path, token, body, operationId);
      const value = await response.json();
      expect(response.status(), `${path} ${value.error?.code ?? ""}`).toBe(200);
      return value;
    };
    const [ownerToken, barberToken, receptionToken, otherToken] = await Promise.all(
      [owner, barber, reception, other].map((context) => signIn(context.email, context.password)),
    );
    const formatDate = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires", year: "numeric", month: "2-digit", day: "2-digit" });
    const today = formatDate.format(new Date());
    const bookingDate = new Date(Date.parse(`${today}T00:00:00.000Z`) + 86_400_000);
    const tomorrow = bookingDate.toISOString().slice(0, 10);
    const weekday = bookingDate.getUTCDay() || 7;
    const [category] = await db`insert into catalog.service_categories(business_id,name) values (${businessId},'Cortes') returning id`;
    const [service] = await db`insert into catalog.services(business_id,name,category_id,publication,lifecycle)
      values (${businessId},'Corte Cross-POV',${category!.id},'PUBLISHED','ACTIVE') returning id`;
    const [terms] = await db`insert into catalog.service_terms_versions(business_id,service_id,version_number,price_minor,currency,duration_minutes,pre_buffer_minutes,post_buffer_minutes,effective_from)
      values (${businessId},${service!.id},1,12000,'ARS',30,0,0,now()) returning id`;
    await db`update catalog.services set current_terms_version_id=${terms!.id} where business_id=${businessId} and id=${service!.id}`;
    const [set] = await db`insert into team.staff_service_sets(business_id,staff_member_id) values (${businessId},${barber.staffId}) returning id`;
    await db`insert into team.staff_service_assignments(business_id,staff_service_set_id,service_id) values (${businessId},${set!.id},${service!.id})`;
    const [schedule] = await db`insert into team.staff_weekly_schedules(business_id,staff_member_id) values (${businessId},${barber.staffId}) returning id`;
    await db`insert into team.staff_schedule_intervals(business_id,weekly_schedule_id,weekday,start_minute,end_minute)
      values (${businessId},${schedule!.id},${weekday},600,1080)`;
    const [hours] = await db`insert into business.business_hours_configs(business_id) values (${businessId}) returning id`;
    await db`insert into business.business_hours_intervals(business_id,config_id,weekday,start_minute,end_minute)
      values (${businessId},${hours!.id},${weekday},600,1080)`;
    const [policy] = await db`insert into business.booking_policy_versions(business_id,version_number,public_booking_enabled,horizon_calendar_dates,min_lead_minutes,start_step_minutes,cancel_cutoff_minutes,reschedule_cutoff_minutes,created_by)
      values (${businessId},1,true,30,0,30,120,120,${owner.accountId}) returning id`;
    await db`insert into business.booking_policy_states(business_id,current_version_id) values (${businessId},${policy!.id})`;

    await page.goto(`/?businessId=${businessId}`);
    await expect(page.getByRole("heading", { name: `G01 OWNER ${owner.suffix}`, exact: true })).toBeVisible();
    const root = `/v1/public/businesses/${businessId}`;
    const { quote } = await ok(`${root}/booking-quotes`, undefined, {
      serviceIds: [service!.id], professionalPreference: { type: "SPECIFIC", staffMemberId: barber.staffId },
      localDate: tomorrow, visibleStart: "10:00",
    });
    const originalProof = randomBytes(32).toString("base64url");
    const reservation = await ok(`${root}/reservations`, undefined, {
      quote, intentId: randomUUID(), intentProof: originalProof,
      contact: { name: "Invitado Cross-POV", phone: "1155554062" }, acceptTerms: true,
    });
    expect(reservation.status).toBe("CONFIRMED");
    const reservationId = reservation.reservationId;
    const booking = `/v1/staff/bookings/${reservationId}`;
    for (const token of [ownerToken, receptionToken, barberToken]) {
      expect((await ok(booking, token)).reservation).toMatchObject({ id: reservationId, staffMemberId: barber.staffId, revision: 1 });
    }
    expect((await request(booking, otherToken)).status()).toBe(404);
    const arrival = await ok(`${booking}/arrival`, receptionToken, { expectedRevision: 1, arrivalMethod: "PRESENCIAL" });
    expect(arrival).toMatchObject({ reservationId, revision: 2 });

    const attention = await ok("/v1/attendance", barberToken, {
      reservationId, staffMemberId: barber.staffId, attendedByStaffMemberId: barber.staffId, walkIn: false,
      status: "COMPLETED", servicesPerformedSnapshot: [{ serviceId: service!.id, name: "Corte Cross-POV", durationMinutes: 30, priceMinor: 12000, currency: "ARS" }],
    });
    expect(attention).toMatchObject({ reservationId, status: "COMPLETED", revision: 1 });
    const sku = `H03-${owner.suffix}`.toUpperCase();
    await ok("/v1/inventory/items", ownerToken, { sku, name: "Insumo Cross-POV", use: "INTERNAL" });
    const { data: location } = await ok("/v1/inventory/locations", ownerToken, { name: "Insumos del profesional", staffMemberId: barber.staffId });
    await ok(`/v1/inventory/locations/${location.id}/access`, ownerToken, { staffMemberId: barber.staffId, allowed: true });
    const effectiveAt = new Date().toISOString();
    await ok("/v1/inventory/movements", ownerToken, {
      kind: "OPENING", lines: [{ sku, locationId: location.id, purpose: "INTERNAL", quantity: 4 }], effectiveAt, reason: "Apertura Cross-POV",
    });
    const use = { sku, locationId: location.id, purpose: "INTERNAL", quantity: 2, attendanceId: attention.attendanceId, usedByStaffMemberId: barber.staffId, effectiveAt, reason: "Prestación Cross-POV" };
    const useId = randomUUID();
    const consumption = await ok("/v1/inventory/consumptions", barberToken, use, useId);
    expect(await ok("/v1/inventory/consumptions", barberToken, use, useId)).toMatchObject({ data: consumption.data, replayed: true });
    const [stock] = await db`select physical::int physical from inventory.positions where business_id=${businessId} and sku=${sku} and location_id=${location.id} and purpose='INTERNAL'`;
    expect(stock?.physical).toBe(2);

    const { data: sale } = await ok("/v1/sales", receptionToken, { attendanceId: attention.attendanceId, lines: [] });
    expect(sale).toMatchObject({ status: "DRAFT", totalMinor: 12000 });
    const cashSessionId = await openG01Cash(owner);
    const charge = { saleId: sale.saleId, cashSessionId, components: [{ method: "CASH", amountMinor: 12000, outcome: "CONFIRMED" }], deliver: false };
    const chargeId = randomUUID();
    const paid = await ok("/v1/checkout", receptionToken, charge, chargeId);
    // Una venta de servicio queda concluida al cobrarse, sin fase física de entrega.
    expect(paid.data).toMatchObject({ confirmedMinor: 12000, status: "DELIVERED" });
    expect(await ok("/v1/checkout", receptionToken, charge, chargeId)).toMatchObject({ data: paid.data, replayed: true });
    expect(await db`select id from inventory.movements where business_id=${businessId} and kind='DELIVERY'`).toEqual([]);
    const [cash] = await db`select count(*)::int count, sum(amount_minor)::int minor from cash.cash_movements
      where business_id=${businessId} and cash_session_id=${cashSessionId}`;
    expect(cash).toEqual({ count: 1, minor: 12000 });
    expect((await ok(`/v1/attendance/${attention.attendanceId}`, barberToken)).attendance).toMatchObject({ reservationId, revision: 1 });
    const interval = `from=${today}&to=${tomorrow}`;
    const ownerView = await ok(`/v1/reporting/commercial?${interval}`, ownerToken);
    expect(ownerView.sales).toMatchObject({ state: "SUCCESS", data: { salesMinor: "12000", count: 1 } });
    expect(ownerView.money).toMatchObject({ state: "SUCCESS", data: { totalMinor: "12000", count: 1 } });
    expect((await ok(`/v1/reporting/commercial?${interval}`, receptionToken)).money).toMatchObject({ state: "DENIED", data: null });
    const history = await ok(`/v1/reporting/history?${interval}&type=ATTENDANCE&objectId=${attention.attendanceId}`, ownerToken);
    expect(history.items).toEqual(expect.arrayContaining([expect.objectContaining({ objectId: attention.attendanceId, type: "ATTENDANCE" })]));
    expect((await ok(`/v1/reporting/history?${interval}&type=ATTENDANCE&objectId=${attention.attendanceId}`, otherToken)).items).toEqual([]);

    const readDelivery = (operationId: string, intentProof: string) => page.request.get(`${g01Api}${root}/booking-operations/${operationId}`, {
      headers: { "x-intent-proof": intentProof },
    });
    const previous = await readDelivery(reservation.operationId, originalProof);
    expect(previous.status()).toBe(200);
    const priorCredential = (await previous.json()).guestToken;
    const recovery = { reservationId, verificationMethod: "PRESENCIAL", evidenceReference: "Identidad corroborada en QA", reason: "Pérdida de acceso", outcome: "VERIFIED" };
    expect((await request(`${booking}/recover-access`, ownerToken, recovery)).status()).toBe(409);
    await page.goto("/mis-reservas");
    await page.getByText("Perdí mi token de invitado", { exact: true }).click();
    await page.getByRole("button", { name: "Generar código para la barbería" }).click();
    const codeField = page.getByLabel("Código para mostrar en la barbería");
    await expect(codeField).toBeVisible();
    const intentProofDigest = await codeField.inputValue();
    expect(/^[A-Za-z0-9_-]{43}$/.test(intentProofDigest)).toBe(true);
    expect((await request(`${booking}/recover-access`, ownerToken, { ...recovery, intentProofDigest, verificationMethod: "TELEFONO" })).status()).toBe(409);
    expect((await request(`${booking}/recover-access`, receptionToken, { ...recovery, intentProofDigest })).status()).toBe(403);

    const anonymousPage = await page.request.get("/agenda", { maxRedirects: 0 });
    expect(anonymousPage.status()).toBe(307);
    expect(anonymousPage.headers()["cache-control"]).toContain("no-store");
    const anonymousFlight = await page.request.get("/agenda?_rsc=qa", { maxRedirects: 0, headers: { rsc: "1" } });
    expect(anonymousFlight.status()).toBe(307);
    expect(anonymousFlight.headers()["cache-control"]).toContain("no-store");
    expect((await anonymousFlight.text()).includes("Invitado Cross-POV")).toBe(false);

    const staffContext = await browser.newContext({ baseURL: info.project.use.baseURL });
    let reference: string;
    let recovered: { caseId: string; status: string; operationId: string; replayed: boolean };
    try {
      const staff = await staffContext.newPage();
      await staff.goto("/login");
      await staff.getByLabel("Correo", { exact: true }).fill(owner.email);
      await staff.getByLabel("Contraseña", { exact: true }).fill(owner.password);
      const signed = staff.waitForResponse((response) => new URL(response.url()).pathname.endsWith("/auth/v1/token") && response.request().method() === "POST");
      await staff.getByRole("button", { name: "Ingresar", exact: true }).click();
      expect((await signed).status()).toBe(200);
      await expect.poll(async () => (await staffContext.cookies()).some(cookie => cookie.name.endsWith("-auth-token"))).toBe(true);
      await mirrorBrowserSession(staff, db);
      const staffAgenda = `/agenda?from=${tomorrow}&to=${tomorrow}&reservation=${reservationId}`;
      const document = await staff.goto(staffAgenda);
      expect(document?.status()).toBe(200);
      expect(document?.headers()["cache-control"]).toContain("no-store");
      const flight = await staff.request.get(`${staffAgenda}&_rsc=qa`, { headers: { rsc: "1" } });
      expect(flight.status()).toBe(200);
      expect(flight.headers()["content-type"]).toContain("text/x-component");
      expect(flight.headers()["cache-control"]).toContain("no-store");
      const detail = staff.getByRole("dialog", { name: "Invitado Cross-POV" });
      await detail.getByText("Recuperar acceso de invitado", { exact: true }).click();
      await detail.getByLabel("Referencia interna de la verificación").fill(recovery.evidenceReference);
      await detail.getByLabel("Motivo de la recuperación").fill(recovery.reason);
      await detail.getByLabel("Código que muestra el invitado").fill(intentProofDigest);
      const saved = staff.waitForResponse(response => new URL(response.url()).pathname === `${booking}/recover-access`);
      await detail.getByRole("button", { name: "Emitir nuevo acceso" }).click();
      const issued = await saved;
      expect(issued.status()).toBe(200);
      recovered = await issued.json();
      expect(recovered).not.toHaveProperty("guestToken");
      const referenceField = detail.getByLabel("Referencia para el invitado");
      await expect(referenceField).toBeVisible();
      reference = await referenceField.inputValue();
    } finally {
      await staffContext.close();
    }
    const recoveryId = recovered.operationId;
    expect(recovered).toMatchObject({ status: "COMPLETED", replayed: false });
    expect(reference).toBe(`${businessId}.${recoveryId}`);
    expect(await ok(`${booking}/recover-access`, ownerToken, { ...recovery, intentProofDigest }, recoveryId)).toEqual({ ...recovered, replayed: true });
    expect((await readDelivery(reservation.operationId, originalProof)).status()).toBe(403);
    expect((await readDelivery(recoveryId, originalProof)).status()).toBe(403);
    expect((await readDelivery(recoveryId, intentProofDigest)).status()).toBe(403);
    await page.getByLabel("Referencia de recuperación").fill(reference);
    const delivered = page.waitForResponse(response => new URL(response.url()).pathname === `${root}/booking-operations/${recoveryId}`);
    await page.getByRole("button", { name: "Recuperar acceso" }).click();
    const delivery = await delivered;
    expect(delivery.status()).toBe(200);
    expect(delivery.headers()["cache-control"]).toBe("no-store");
    const receipt = await delivery.json();
    expect(receipt.result).toEqual({ reservationId });
    expect(receipt.guestToken === priorCredential).toBe(false);
    await expect(page.getByText("Recuperaste el acceso.", { exact: false })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Tu reserva", exact: true })).toBeVisible();
    const visible = await page.request.get(`${g01Api}/v1/public/reservations/${reservationId}`, { headers: { "x-guest-token": receipt.guestToken } });
    expect(visible.status()).toBe(200);
    expect(await db`select status::text status,count(*)::int count from booking.guest_credentials where business_id=${businessId} and reservation_id=${reservationId} group by status order by status::text`)
      .toEqual([{ status: "ACTIVE", count: 1 }, { status: "REVOKED", count: 1 }]);
  } finally {
    await Promise.all([owner, barber, reception, other].map((context) => context.db.end()));
  }
});
