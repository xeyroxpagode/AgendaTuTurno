import { expect, test } from "@playwright/test";
import { createOwnerContext } from "../../h01/e2e/helpers";
import postgres from "postgres";

test.setTimeout(120_000);

let ctx: Awaited<ReturnType<typeof createOwnerContext>>;
let db: ReturnType<typeof postgres>;

/**
 * Fecha futura dentro del horizonte: el miércoles próximo según la zona del
 * Business (weekday = 3). La fecha fija anterior (2026-11-11) quedó en el
 * pasado con el paso del tiempo y hacía fallar el flujo públicamente.
 */
const BOOKING_DATE = nextWednesday(new Date());
const VISIBLE_START = "13:30";
const MOVE_DATE = nextWednesday(new Date(Date.now() + 7 * 86_400_000));
const OCCUPIED_START = "12:00";
const FREE_START = "14:00";

function nextWednesday(from: Date): string {
  const date = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate()));
  const weekday = date.getUTCDay();
  const daysAhead = weekday <= 3 ? 3 - weekday : 10 - weekday;
  const next = new Date(date.getTime() + (daysAhead === 0 ? 7 : daysAhead) * 86_400_000);
  return next.toISOString().slice(0, 10);
}

async function seedPublicBusiness(businessId: string, staffId: string, accountId: string) {
  const category = (await db`insert into catalog.service_categories(id,business_id,name) values (${crypto.randomUUID()},${businessId},'Servicios E2E') returning id`)[0]!.id;
  const service = (await db`insert into catalog.services(id,business_id,name,category_id,publication,lifecycle) values (${crypto.randomUUID()},${businessId},'Corte E2E',${category},'PUBLISHED','ACTIVE') returning id`)[0]!.id;
  const terms = (await db`insert into catalog.service_terms_versions(id,business_id,service_id,version_number,price_minor,currency,duration_minutes,pre_buffer_minutes,post_buffer_minutes,conditions,effective_from) values (${crypto.randomUUID()},${businessId},${service},1,10000,'ARS',30,5,5,'Sin reembolso tras confirmar',now()) returning id`)[0]!.id;
  await db`update catalog.services set current_terms_version_id=${terms} where id=${service}`;
  const setId = (await db`insert into team.staff_service_sets(business_id,staff_member_id) values (${businessId},${staffId}) returning id`)[0]!.id;
  await db`insert into team.staff_service_assignments(business_id,staff_service_set_id,service_id) values (${businessId},${setId},${service})`;
  const sched = (await db`insert into team.staff_weekly_schedules(business_id,staff_member_id) values (${businessId},${staffId}) returning id`)[0]!.id;
  await db`insert into team.staff_schedule_intervals(business_id,weekly_schedule_id,weekday,start_minute,end_minute) values (${businessId},${sched},3,540,1080)`;
  const hours = (await db`insert into business.business_hours_configs(business_id) values (${businessId}) returning id`)[0]!.id;
  await db`insert into business.business_hours_intervals(business_id,config_id,weekday,start_minute,end_minute) values (${businessId},${hours},3,600,1200)`;
  const version = (await db`insert into business.booking_policy_versions(business_id,version_number,public_booking_enabled,horizon_calendar_dates,min_lead_minutes,start_step_minutes,cancel_cutoff_minutes,reschedule_cutoff_minutes,created_by) values (${businessId},1,true,30,0,30,120,120,${accountId}) returning id`)[0]!.id;
  await db`insert into business.booking_policy_states(business_id,current_version_id) values (${businessId},${version})`;
  return { serviceId: service, serviceName: "Corte E2E" };
}

async function occupyRescheduleSlot(businessId: string, serviceId: string) {
  const root = `http://127.0.0.1:${process.env.E2E_API_PORT ?? "4100"}/v1/public/businesses/${businessId}`;
  const request = async (path: string, body: unknown) => {
    const response = await fetch(`${root}/${path}`, {
      method: "POST", headers: { "content-type": "application/json", "x-operation-id": crypto.randomUUID() },
      body: JSON.stringify(body),
    });
    expect(response.status, path).toBe(200);
    return await response.json();
  };
  const { quote } = await request("booking-quotes", {
    serviceIds: [serviceId], professionalPreference: { type: "ANY" }, localDate: MOVE_DATE, visibleStart: OCCUPIED_START,
  });
  const occupied = await request("reservations", {
    quote, intentId: crypto.randomUUID(), intentProof: `${crypto.randomUUID()}${crypto.randomUUID()}`,
    contact: { name: "Invitado QA con horario ocupado", phone: "1155554321" }, acceptTerms: true,
  });
  expect(occupied.status).toBe("CONFIRMED");
}

test.describe("H03.U04 F02/F03 — Booking público utilizable (sin UUIDs manuales)", () => {
  test.beforeAll(async () => {
    const target = new URL(process.env.DATABASE_URL ?? "");
    if (target.hostname !== "127.0.0.1" || !/^\/youngkingz_h\d{2}_qa_/.test(target.pathname)) {
      throw new Error("La reserva pública requiere una base QA local aislada");
    }
    ctx = await createOwnerContext();
    db = ctx.db;
    const { serviceId } = await seedPublicBusiness(ctx.businessId, ctx.staffId, ctx.accountId);
    await occupyRescheduleSlot(ctx.businessId, serviceId);
  });

  test.afterAll(async () => {
    if (ctx) {
      await ctx.admin.auth.admin.deleteUser(ctx.authUserId);
      await db.end();
    }
  });

  test("flujo completo: reservar, consultar, reprogramar y cancelar desde el navegador", async ({ page }) => {
    await page.goto(`/reservar?businessId=${ctx.businessId}`);

    // 1. Elegir servicio real por nombre.
    await expect(page.getByRole("heading", { name: "Elegí los servicios" })).toBeVisible();
    await page.getByRole("button", { name: /^Corte E2E/ }).click();
    await page.getByRole("button", { name: "Continuar" }).click();

    // 2. Profesional: ANY es la opción por defecto.
    await expect(page.getByRole("button", { name: /Cualquier profesional/ })).toBeVisible();
    await page.getByRole("button", { name: "Continuar" }).click();

    // 3. Fecha en calendario civil y horario real ofrecido por la API.
    await page.getByText("Ir a una fecha", { exact: true }).click();
    await page.getByLabel("Fecha", { exact: true }).fill(BOOKING_DATE);
    const slot = page.getByRole("button", { name: VISIBLE_START, exact: true });
    await expect(slot).toBeVisible({ timeout: 10_000 });
    await slot.click();
    await page.getByRole("button", { name: "Continuar" }).click();

    // 4. Productos: sin productos seleccionados.
    await page.getByRole("button", { name: "Continuar" }).click();

    // 5. Revisión, datos de contacto y cotización vigente.
    await expect(page.getByRole("heading", { name: /Revisá tu reserva/ })).toBeVisible();
    await page.getByLabel("Nombre").fill("Invitado E2E");
    await page.getByLabel("Teléfono").fill("1155551234");
    await page.getByLabel(/Correo electrónico/).fill("e2e@test.local");
    await page.getByRole("button", { name: "Cotizar turno" }).click();
    await expect(page.getByText(/Sin reembolso tras confirmar/)).toBeVisible({ timeout: 15_000 });
    await page.getByRole("button", { name: "Confirmar reserva" }).click();

    // 6. Confirmación: ID y token privado reales.
    await expect(page.getByText(/Reserva confirmada/)).toBeVisible({ timeout: 15_000 });
    const reservationId = await page.locator(".booking-reference", { hasText: "ID de la reserva" }).locator("code").innerText();
    expect(reservationId).toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/);
    await page.getByRole("button", { name: "Mostrar" }).click();
    const guestToken = await page.locator(".booking-reference", { hasText: "Token privado" }).locator("code").innerText();
    expect(guestToken).toMatch(/[A-Za-z0-9_-]{20,}/);

    // 7. Consultar la reserva desde Mis turnos.
    await page.getByRole("link", { name: "Ver mis turnos" }).click();
    await expect(page.getByRole("heading", { name: "Mis turnos y solicitudes" })).toBeVisible();
    await page.getByLabel("ID de la reserva").fill(reservationId);
    await page.getByLabel("Token de invitado").fill(guestToken);
    await page.getByRole("button", { name: "Consultar reserva" }).click();
    await expect(page.getByText("Confirmada", { exact: true })).toBeVisible({ timeout: 10_000 });

    const readReservation = async () => (await db`select status, revision::int, starts_at, current_allocation_id, owner_type, client_profile_id
      from booking.reservations where id=${reservationId} and business_id=${ctx.businessId}`)[0]!;
    const before = await readReservation();
    expect(before).toMatchObject({ status: "CONFIRMED", revision: 1, owner_type: "GUEST", client_profile_id: null });
    expect(before.starts_at.toISOString()).toBe(new Date(`${BOOKING_DATE}T${VISIBLE_START}:00-03:00`).toISOString());

    await page.getByText("Reprogramar", { exact: true }).click();
    await page.getByLabel("Nueva fecha", { exact: true }).fill(MOVE_DATE);
    const time = page.getByLabel("Nuevo horario", { exact: true });
    const reschedule = page.getByRole("button", { name: "Reprogramar reserva", exact: true });
    const operation = `**/v1/public/reservations/${reservationId}/reschedule`;
    await time.fill(OCCUPIED_START);
    const rejectedResponse = page.waitForResponse(operation);
    await reschedule.click();
    const rejected = await rejectedResponse;
    expect(rejected.status()).toBe(409);
    expect((await rejected.json()).error.code).toBe("SLOT_CONFLICT");
    const unavailable = "El profesional de tu reserva no está disponible en ese horario. Elegí otro.";
    await expect(page.getByRole("alert").filter({ hasText: unavailable })).toHaveText(unavailable);
    expect(await readReservation()).toEqual(before);

    await time.fill(FREE_START);
    const acceptedResponse = page.waitForResponse(operation);
    await reschedule.click();
    expect((await acceptedResponse).status()).toBe(200);
    await expect(page.getByText("Reserva reprogramada.", { exact: true })).toBeVisible();
    const moved = await readReservation();
    expect(moved).toMatchObject({ status: "CONFIRMED", revision: 2, owner_type: "GUEST", client_profile_id: null });
    expect(moved.starts_at.toISOString()).toBe(new Date(`${MOVE_DATE}T${FREE_START}:00-03:00`).toISOString());
    expect(moved.current_allocation_id).not.toBe(before.current_allocation_id);

    await page.getByRole("button", { name: /Cancelar reserva/ }).click();
    await page.getByRole("button", { name: "Confirmar cancelación" }).click();
    await expect(page.getByText("Reserva cancelada.", { exact: true })).toBeVisible({ timeout: 15_000 });
    expect(await readReservation()).toMatchObject({ status: "CANCELLED", revision: 3, client_profile_id: null });
    const [active] = await db`select count(*)::int n from availability.resource_allocations
      where business_id=${ctx.businessId} and source_id=${reservationId} and status='ACTIVE'`;
    expect(active?.n).toBe(0);
    const [crm] = await db`select count(*)::int n from clients.client_profiles where business_id=${ctx.businessId}`;
    expect(crm?.n).toBe(0);
  });
});
