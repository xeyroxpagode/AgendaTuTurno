"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button, EmptyState, EntityRow, ErrorState, LoadingState, StatusPill, SuccessState, Timeline } from "@youngkingz/ui";
import { ModalSurface } from "@youngkingz/ui/interaction";
import { ChevronLeft } from "lucide-react";
import { ApiError } from "@/lib/api/client";
import { useStaffAccess } from "@/components/AppShell";
import { getAgendaReservation, type AgendaDetail } from "@/features/agenda/api";
import { financeApi, releaseOperationId, stableOperationId } from "@/features/finance/api";
import { useDurableOperation } from "@/features/finance/useDurableOperation";
import { getMyServices, type StaffServiceOption } from "@/features/staff-services/api";
import { BarberAttendanceSupplies } from "./BarberAttendanceSupplies";
import { WalkInServices, type WalkInServiceDraft } from "./WalkInServices";
import {
  correctAttendance, getAttendance, listAttendanceProfessionals, listAttendances,
  setAttendanceState,
  type AttendanceDetail, type AttendanceStatus, type StaffOption,
} from "./api";
import "../agenda/agenda.css";

/**
 * H03.U06 · CAP-03-08 · Prestación real (Attendance).
 *
 * Superficie única para Dueño, Recepción y Barbero. El alcance (propio vs.
 * Business) lo decide el servidor; aquí se refleja.
 *
 * Dos recorridos:
 *  · atención desde el detalle de una reserva en la Agenda;
 *  · walk-in: atención SIN reserva, con contacto mínimo y sin cuenta CLIENT.
 */

const statusTone = (status: AttendanceStatus): "neutral" | "positive" | "warning" | "danger" => {
  if (status === "COMPLETED") return "positive";
  if (status === "PARTIAL") return "warning";
  if (status === "INTERRUPTED") return "danger";
  return "neutral";
};

const statusLabel = (status: AttendanceStatus): string => ({
  IN_PROGRESS: "En curso",
  COMPLETED: "Completada",
  PARTIAL: "Parcial",
  INTERRUPTED: "Interrumpida"
}[status]);

const timeOf = (iso: string) => new Date(iso).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" });
const dayOf = (iso: string) => new Date(iso).toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric" });
const eventLabel: Record<string, string> = {
  ATTENDANCE_REGISTERED: "Atención registrada",
  ATTENDANCE_WALKIN_REGISTERED: "Atención sin turno registrada",
  ATTENDANCE_COMPLETED: "Atención completada",
  ATTENDANCE_PARTIAL: "Atención parcial",
  ATTENDANCE_INTERRUPTED: "Atención interrumpida",
  ATTENDANCE_CORRECTED: "Atención corregida",
};

export function AttendanceWorkspace() {
  const context = useStaffAccess()?.context;
  const { role, capabilities, staffMemberId } = context ?? {};
  const params = useSearchParams();
  const entryReservation = params.get("reservation");
  const entryAttendance = params.get("atencion");
  const entryWalkIn = params.get("walkIn") === "1";
  const returnParam = params.get("returnTo");
  const returnLink = returnParam && /^\/(agenda|resumen|historial)(?:\?|$)/.test(returnParam) ? returnParam : "/agenda";
  const from = params.get("from") ?? undefined;
  const to = params.get("to") ?? from;
  const [items, setItems] = useState<Awaited<ReturnType<typeof listAttendances>>["items"]>([]);
  const [professionals, setProfessionals] = useState<StaffOption[]>([]);
  const [statusFilter, setStatusFilter] = useState<"ALL" | AttendanceStatus>(() => {
    const requested = params.get("status");
    return requested === "IN_PROGRESS" || requested === "COMPLETED" || requested === "PARTIAL" || requested === "INTERRUPTED" ? requested : "ALL";
  });
  const [walkInFilter, setWalkInFilter] = useState<"ALL" | "ONLY" | "EXCLUDE">("ALL");
  const [detail, setDetail] = useState<AttendanceDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [creating, setCreating] = useState(false);
  const [review, setReview] = useState(false);
  const [linkedReservation, setLinkedReservation] = useState<AgendaDetail | null>(null);
  const [performedPositions, setPerformedPositions] = useState<number[]>([]);
  const [walkInServices, setWalkInServices] = useState<WalkInServiceDraft[]>([]);
  const walkInLineKey = useRef(0);
  const [serviceCatalog, setServiceCatalog] = useState<StaffServiceOption[]>([]);
  const [catalogStatus, setCatalogStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [catalogAttempt, setCatalogAttempt] = useState(0);
  const listRevision = useRef(0);
  type AttendanceTerminalStatus = "COMPLETED" | "PARTIAL" | "INTERRUPTED";
  const [form, setForm] = useState({
    reservationId: "", staffMemberId: "", name: "", phone: "", service: "", minutes: "30", notes: "",
    status: "COMPLETED" as AttendanceTerminalStatus,
  });
  // TP20 · el ticket compartido transfiere el borrador por sessionStorage
  // (clave opaca de un solo uso en la URL), nunca datos personales en la URL.
  const intakeKey = params.get("intake");
  useEffect(() => {
    if (!intakeKey || !intakeKey.startsWith("ykz-attendance-intake:")) return;
    try {
      const raw = sessionStorage.getItem(intakeKey);
      sessionStorage.removeItem(intakeKey); // un solo uso
      if (!raw) return;
      const value = JSON.parse(raw) as { name?: unknown; phone?: unknown; serviceNames?: unknown; note?: unknown; professional?: unknown };
      const text = (input: unknown, max: number) => typeof input === "string" ? input.slice(0, max) : "";
      const services = Array.isArray(value.serviceNames) ? value.serviceNames.filter((name): name is string => typeof name === "string").join(", ") : "";
      setForm((current) => ({
        ...current,
        name: text(value.name, 120), phone: text(value.phone, 40),
        service: services.slice(0, 300), notes: text(value.note, 1000),
        staffMemberId: text(value.professional, 36),
      }));
    } catch { /* borrador ilegible: el editor queda vacío, sin exponer nada */ }
  }, [intakeKey]);
  const [correction, setCorrection] = useState({ reason: "", service: "", minutes: "", notes: "", status: "COMPLETED" as AttendanceTerminalStatus });
  // TP19 · finalización de una atención EN CURSO: servicios reales, duración y resultado.
  const [finish, setFinish] = useState<{ names: string[]; minutes: string; status: AttendanceTerminalStatus }>({ names: [], minutes: "", status: "COMPLETED" });
  const registration = useDurableOperation<{ attendanceId: string }>(`${context?.businessId}:${context?.roleAssignmentId}:attendance:${entryReservation ?? "walk-in"}`);
  const can = useCallback((capability: string) => capabilities?.includes(capability) ?? false, [capabilities]);
  const canRegister = can("attendance.register");
  const canCorrect = can("attendance.correct");
  const sharedScope = role !== "BARBER";
  const personalWalkIn = role === "BARBER" && !entryReservation;
  const readServiceCatalog = personalWalkIn && creating && can("staff-services.self.read");
  const reservedItems = linkedReservation?.items ?? [];
  const hasReservedServices = reservedItems.length > 0;
  const writtenDuration = Number(form.minutes);

  const load = useCallback(async () => {
    const revision = ++listRevision.current;
    setLoading(true);
    setError("");
    try {
      const attendances = await listAttendances({ status: statusFilter, walkIn: walkInFilter, fromDate: from, toDate: to });
      if (listRevision.current === revision) setItems(attendances.items);
    } catch (cause) {
      if (listRevision.current === revision) setError(cause instanceof Error ? cause.message : "No se pudo cargar el historial de atenciones.");
    } finally {
      if (listRevision.current === revision) setLoading(false);
    }
  }, [from, to, statusFilter, walkInFilter]);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    setLinkedReservation(null);
    setPerformedPositions([]);
    setForm((value) => ({ ...value, reservationId: "", staffMemberId: "" }));
    setReview(false);
    if (!entryReservation) {
      setCreating(entryWalkIn);
      return;
    }
    setCreating(false);
    let current = true;
    void getAgendaReservation(entryReservation).then((booking) => {
      if (!current) return;
      setLinkedReservation(booking);
      setPerformedPositions(booking.items.map((item) => item.position));
      setForm((value) => ({ ...value, reservationId: entryReservation, staffMemberId: booking.reservation.staffMemberId }));
      setCreating(true);
    }).catch((cause: unknown) => { if (current) setError(cause instanceof Error ? cause.message : "No se pudo abrir el turno"); });
    return () => { current = false; };
  }, [entryReservation, entryWalkIn]);

  useEffect(() => {
    if (sharedScope) listAttendanceProfessionals().then(setProfessionals).catch(() => undefined);
  }, [sharedScope]);

  useEffect(() => {
    if (!readServiceCatalog) return;
    const controller = new AbortController();
    getMyServices(controller.signal).then(({ services }) => {
      if (controller.signal.aborted) return;
      setServiceCatalog(services.filter((service) => service.assigned && service.lifecycle === "ACTIVE"));
      setCatalogStatus("ready");
    }).catch(() => { if (!controller.signal.aborted) setCatalogStatus("failed"); });
    return () => controller.abort();
  }, [readServiceCatalog, catalogAttempt]);

  const open = useCallback(async (id: string) => {
    setDetailLoading(true);
    setError("");
    try {
      const result = await getAttendance(id);
      setDetail(result);
      setCorrection({ reason: "", service: "", minutes: "", notes: "", status: result.attendance.status === "IN_PROGRESS" ? "COMPLETED" : result.attendance.status });
      setFinish({
        names: result.reservedServices.map((service) => service.name),
        minutes: String(result.reservedServices.reduce((sum, service) => sum + service.durationMinutes, 0) || ""),
        status: "COMPLETED",
      });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo abrir la atención.");
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    if (entryAttendance) void open(entryAttendance);
  }, [entryAttendance, open]);

  function closeDetail() {
    if (busy) return;
    const url = new URL(window.location.href);
    if (url.searchParams.has("atencion")) {
      url.searchParams.delete("atencion");
      window.history.replaceState(null, "", `${url.pathname}${url.search}`);
    }
    setDetail(null);
  }

  async function run(action: () => Promise<unknown>, success: string) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await action();
      setMessage(success);
      await load();
      if (detail) await open(detail.attendance.id);
    } catch (cause) {
      const code = cause instanceof ApiError ? cause.code : "";
      if (code === "CONFLICT") setError("Esa atención ya tiene un estado terminal o la reserva ya fue atendida.");
      else if (code === "STALE_REVISION") setError("La atención cambió en otra sesión. Recargá el detalle.");
      else if (code === "VALIDATION_ERROR") setError(cause instanceof Error ? cause.message : "Revisá los datos del formulario.");
      else if (code === "FORBIDDEN") setError("No tenés autoridad sobre esta atención.");
      else if (code === "BOOKING_NOT_FOUND") setError("La reserva no existe en este negocio.");
      else setError(cause instanceof Error ? cause.message : "No se pudo completar la operación.");
    } finally {
      setBusy(false);
    }
  }

  const responsible = sharedScope ? form.staffMemberId : staffMemberId;
  const validDuration = (minutes: string) => minutes !== "" && Number.isInteger(Number(minutes)) && Number(minutes) >= 0 && Number(minutes) <= 1440;
  const validServices = hasReservedServices ? performedPositions.length > 0 : personalWalkIn
    ? walkInServices.length > 0 && walkInServices.every((line) => Boolean(line.service || line.name.trim()) && validDuration(line.minutes))
    : Boolean(form.service.trim()) && validDuration(form.minutes);
  const validContact = Boolean(linkedReservation || (form.name.trim() && form.phone.trim().length >= 6));
  const captureSupplies = role === "BARBER" && detail && detail.attendance.status !== "IN_PROGRESS"
    && detail.attendance.attendedByStaffMemberId === staffMemberId && can("inventory.read") && can("inventory.consume");

  async function finishRegistration(result: { attendanceId: string } | undefined) {
    if (!result?.attendanceId) return;
    setReview(false);
    setCreating(false);
    setLinkedReservation(null);
    setMessage("Atención registrada.");
    setWalkInServices([]);
    setForm({ reservationId: "", staffMemberId: "", name: "", phone: "", service: "", minutes: "30", notes: "", status: "COMPLETED" });
    await Promise.all([load(), open(result.attendanceId)]);
  }

  async function confirmRegistration() {
    if (!responsible || !validServices || !validContact) return;
    const services = hasReservedServices
      ? reservedItems.filter((item) => performedPositions.includes(item.position)).map((item) => ({
        serviceId: item.serviceId, name: item.serviceName, durationMinutes: item.durationMinutes, priceMinor: item.priceMinor, currency: item.currency,
      }))
      : personalWalkIn ? walkInServices.map((line) => ({
        ...(line.service ? { serviceId: line.service.id } : {}), name: line.service?.name ?? line.name.trim(), durationMinutes: Number(line.minutes),
      })) : [{ name: form.service.trim(), durationMinutes: writtenDuration }];
    const result = await registration.run({ path: "/v1/attendance", method: "POST", body: {
      attendedByStaffMemberId: responsible,
      ...(form.reservationId ? { reservationId: form.reservationId, walkIn: false } : {
        walkIn: true, contactSnapshot: { name: form.name.trim(), phone: form.phone.trim() },
      }),
      servicesPerformedSnapshot: services, status: form.status,
      ...(form.notes.trim() ? { notes: form.notes.trim() } : {}),
    } });
    await finishRegistration(result);
  }

  if ((creating || registration.request) && canRegister) return (
    <section className="content attendance-intake" aria-labelledby="attendance-intake-title">
      <header>
        {review && !registration.request ? <Button variant="ghost" onClick={() => setReview(false)}><ChevronLeft size={16} aria-hidden="true" />Volver a los datos</Button>
          : entryWalkIn || entryReservation ? <Link className="button ghost" href={returnLink}><ChevronLeft size={16} aria-hidden="true" />Volver a Agenda</Link>
          : <Button variant="ghost" onClick={() => setCreating(false)}><ChevronLeft size={16} aria-hidden="true" />Volver a atenciones</Button>}
        <h1 id="attendance-intake-title" className="page-title">{review ? "Revisar atención" : linkedReservation ? "Atender turno" : "Atender sin turno"}</h1>
      </header>
      {(registration.error || error) && <ErrorState title="No se pudo confirmar la atención" message={registration.error || error} />}
      {registration.request ? <div className="stack">
        <Button loading={registration.busy} onClick={() => void registration.recover().then(finishRegistration)}>Comprobar atención original</Button>
        {registration.state === "not-received" && <Button variant="secondary" onClick={() => void registration.replay().then(finishRegistration)}>Reenviar atención original</Button>}
      </div> : review ? <>
        <dl className="review-list">
          <div><dt>Cliente</dt><dd>{linkedReservation?.reservation.customerName ?? form.name.trim()}</dd></div>
          <div><dt>Servicios realizados</dt><dd>{hasReservedServices ? reservedItems.filter((item) => performedPositions.includes(item.position)).map((item) => item.serviceName).join(" · ")
            : personalWalkIn ? <ul>{walkInServices.map((line) => <li key={line.key}>{line.service?.name ?? line.name.trim()} · {line.minutes} min</li>)}</ul>
              : `${form.service.trim()} · ${writtenDuration} min`}</dd></div>
          <div><dt>Estado</dt><dd>{statusLabel(form.status)}</dd></div>
          {form.notes.trim() && <div><dt>Nota</dt><dd>{form.notes}</dd></div>}
        </dl>
        <Button loading={registration.busy} disabled={!responsible || !validServices || !validContact} onClick={() => void confirmRegistration()}>Confirmar atención</Button>
      </> : <>
        <div className="stack">
          {linkedReservation ? <div className="attendance-intake-contact"><span>Cliente</span><strong>{linkedReservation.reservation.customerName ?? "Cliente"}</strong></div> : <>
            <label className="yk-field">Nombre del cliente<input autoComplete="name" maxLength={120} value={form.name} onChange={(event) => setForm((value) => ({ ...value, name: event.target.value }))} /></label>
            <label className="yk-field">Teléfono<input type="tel" autoComplete="tel" maxLength={40} value={form.phone} onChange={(event) => setForm((value) => ({ ...value, phone: event.target.value }))} /></label>
          </>}
          {sharedScope && <label className="yk-field">Profesional responsable
            <select value={form.staffMemberId} onChange={(event) => setForm((value) => ({ ...value, staffMemberId: event.target.value }))}>
              <option value="">Elegí un profesional</option>
              {professionals.map((professional) => <option key={professional.staffMemberId} value={professional.staffMemberId}>{professional.displayName}</option>)}
            </select>
          </label>}
          {hasReservedServices ? <fieldset className="attendance-intake-services">
            <legend>Servicios realizados</legend>
            {reservedItems.map((item) => <label className="check-row" key={item.position}>
              <input type="checkbox" checked={performedPositions.includes(item.position)} onChange={(event) => {
                const checked = event.target.checked;
                setPerformedPositions((positions) => checked ? [...positions, item.position] : positions.filter((position) => position !== item.position));
              }} /><span>{item.serviceName} <small>{item.durationMinutes} min</small></span>
            </label>)}
          </fieldset> : personalWalkIn ? <WalkInServices catalog={serviceCatalog} busy={readServiceCatalog && catalogStatus === "loading"}
            failed={catalogStatus === "failed"} onRetry={() => { setCatalogStatus("loading"); setCatalogAttempt((value) => value + 1); }} lines={walkInServices}
            onAdd={(service) => {
              const key = walkInLineKey.current++;
              setWalkInServices((lines) => lines.length >= 20 ? lines : [...lines, { key, service, name: "", minutes: "30" }]);
            }} onRemove={(key) => setWalkInServices((lines) => lines.filter((line) => line.key !== key))}
            onUpdate={(key, patch) => setWalkInServices((lines) => lines.map((line) => line.key === key ? { ...line, ...patch } : line))} /> : <>
            <label className="yk-field">Servicio realizado<input value={form.service} onChange={(event) => setForm((value) => ({ ...value, service: event.target.value }))} /></label>
            <label className="yk-field">Duración total (min)<input type="number" min="0" max="1440" value={form.minutes} onChange={(event) => setForm((value) => ({ ...value, minutes: event.target.value }))} /></label>
          </>}
          <label className="yk-field">Estado de la atención
            <select value={form.status} onChange={(event) => setForm((value) => ({ ...value, status: event.target.value as AttendanceTerminalStatus }))}>
              <option value="COMPLETED">Completada</option><option value="PARTIAL">Parcial</option><option value="INTERRUPTED">Interrumpida</option>
            </select>
          </label>
          <details><summary>Agregar nota</summary><label className="yk-field">Nota de atención<textarea value={form.notes} onChange={(event) => setForm((value) => ({ ...value, notes: event.target.value }))} /></label></details>
        </div>
        <Button disabled={!responsible || !validServices || !validContact || registration.busy} onClick={() => setReview(true)}>Revisar atención</Button>
      </>}
    </section>
  );

  return (
    <div className="content attendance-content">
      <header className="page-header">
        <div>
          {(entryWalkIn || entryReservation || returnParam) && <Link className="button ghost" href={returnLink}><ChevronLeft size={16} aria-hidden="true" />Volver al origen</Link>}
          <h1 className="page-title">{sharedScope ? "Atenciones" : "Mis atenciones"}</h1>
        </div>
        {canRegister && (
          <Button onClick={() => { setCreating((value) => !value); setMessage(""); setError(""); }} disabled={busy}>
            {creating ? "Cerrar" : "Registrar atención"}
          </Button>
        )}
      </header>

      {!detail && error && <ErrorState title="Error de atenciones" message={error} onRetry={() => void load()} />}
      {!detail && message && <SuccessState title="Operación registrada" message={message} />}

      <div className="agenda-toolbar" role="group" aria-label="Filtros de atenciones">
        <label className="agenda-date">Estado
          <select aria-label="Filtro de estado de atención" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}>
            <option value="ALL">Todas</option>
            <option value="IN_PROGRESS">En curso</option>
            <option value="COMPLETED">Completadas</option>
            <option value="PARTIAL">Parciales</option>
            <option value="INTERRUPTED">Interrumpidas</option>
          </select>
        </label>
        <label className="agenda-date">Origen
          <select aria-label="Filtro de origen" value={walkInFilter} onChange={(event) => setWalkInFilter(event.target.value as typeof walkInFilter)}>
            <option value="ALL">Todas</option>
            <option value="ONLY">Sin turno (walk-in)</option>
            <option value="EXCLUDE">Con turno</option>
          </select>
        </label>
      </div>

      {loading ? <LoadingState label="Cargando atenciones…" /> : items.length === 0 ? (
        <EmptyState
          title="Sin atenciones registradas"
          detail="Todavía no hay atenciones para los filtros seleccionados."
          action={canRegister ? <Button onClick={() => setCreating(true)}>Registrar atención</Button> : undefined}
        />
      ) : (
        <div className="reservation-list">
          {items.map((item) => (
            <EntityRow key={item.id} label={item.contact.name ?? "Cliente"} subtitle={dayOf(item.startedAt) + " " + timeOf(item.startedAt) + " · " + (item.servicesPerformed.map((service) => service.name).join(" · ") || "Sin servicios")} onSelect={() => void open(item.id)} trailing={<><StatusPill tone={statusTone(item.status)}>{statusLabel(item.status)}</StatusPill>{item.walkIn && <StatusPill tone="warning">Sin turno</StatusPill>}</>} />
          ))}
        </div>
      )}

      {detailLoading && <LoadingState label="Cargando detalle de atención…" />}

      {detail && (
        <ModalSurface className="agenda-detail attendance-detail yk-sheet" labelId="attendance-detail-title" initialFocus="#attendance-detail-title" onDismiss={closeDetail}>
          <header className="agenda-detail-head">
            <div>
              <span className="eyebrow">Atención</span>
              <h2 tabIndex={-1} id="attendance-detail-title">{detail.attendance.contact.name ?? "Cliente"}</h2>
              <p className="muted">{dayOf(detail.attendance.startedAt)} · {timeOf(detail.attendance.startedAt)}</p>
            </div>
            <div className="inline">
              {detail.attendance.walkIn && <StatusPill tone="warning">Sin turno</StatusPill>}
              <StatusPill tone={statusTone(detail.attendance.status)}>{statusLabel(detail.attendance.status)}</StatusPill>
              {can("inventory.consume") && detail.attendance.status !== "IN_PROGRESS" && !captureSupplies && <Link className="button" href={`${role === "BARBER" ? "/insumos" : "/inventario"}?attendance=${detail.attendance.id}&professional=${detail.attendance.attendedByStaffMemberId}`}>Registrar consumo real</Link>}
              <Button className="ghost" disabled={busy} onClick={closeDetail} aria-label="Cerrar detalle">Cerrar</Button>
            </div>
          </header>
          {error && <ErrorState title="Error de detalle" message={error} />}
          {message && <SuccessState title="Operación registrada" message={message} />}
          {captureSupplies && <section className="attendance-supplies-section" aria-label="Insumos utilizados">
            <h3>Insumos utilizados</h3>
            <BarberAttendanceSupplies key={detail.attendance.id} attendance={detail.attendance} scope={`${context?.businessId}:${context?.roleAssignmentId}`} />
          </section>}

          <div className="agenda-detail-grid">
            <div>
              <h3>Servicios realizados</h3>
              {detail.attendance.servicesPerformed.length === 0 ? (
                <p className="muted">Todavía no se registraron servicios.</p>
              ) : (
                <ul className="agenda-services">
                  {detail.attendance.servicesPerformed.map((service, index) => (
                    <li key={`${service.name}-${index}`}><span>{service.name}</span><span className="muted">{service.durationMinutes} min</span></li>
                  ))}
                </ul>
              )}
              {detail.reservedServices.length > 0 && (
                <>
                  <h3>Servicios reservados</h3>
                  <ul className="agenda-services">
                    {detail.reservedServices.map((service) => (
                      <li key={service.name}><span>{service.name}</span><span className="muted">{service.durationMinutes} min</span></li>
                    ))}
                  </ul>
                </>
              )}
              <h3>Profesional responsable</h3>
              <p className="muted">{detail.attendance.attendedByStaffMemberName ?? "Profesional"}</p>
              {detail.attendance.notes && <p className="muted">Notas: {detail.attendance.notes}</p>}
            </div>
            <div>
              <h3>Historial</h3>
              <Timeline events={detail.events.map((event) => ({ time: dayOf(event.occurredAt) + " · " + timeOf(event.occurredAt), label: eventLabel[event.eventType] ?? "Atención actualizada", status: "neutral" }))} />
              {detail.corrections.length > 0 && (
                <>
                  <h3>Correcciones</h3>
                  <Timeline events={detail.corrections.map((item) => ({ time: dayOf(item.changedAt) + " · " + timeOf(item.changedAt), label: item.reason, status: "neutral" }))} />
                </>
              )}
            </div>
          </div>
          {message && (entryWalkIn || entryReservation) && <Link className="button secondary" href={returnLink}>Volver a Agenda</Link>}

          {detail.attendance.status === "IN_PROGRESS" && canRegister && (
            <div className="agenda-actions">
              {/* REV-B02.04 · servicios REALMENTE realizados: reservados editables o texto libre. */}
              {detail.reservedServices.length > 0 ? (
                <fieldset className="attendance-intake-services">
                  <legend>Servicios realizados</legend>
                  {detail.reservedServices.map((service) => (
                    <label className="check-row" key={service.name}>
                      <input type="checkbox" checked={finish.names.includes(service.name)} onChange={(event) => {
                        const checked = event.target.checked;
                        setFinish((value) => ({ ...value, names: checked ? [...value.names, service.name] : value.names.filter((name) => name !== service.name) }));
                      }} />
                      <span>{service.name} <small>{service.durationMinutes} min</small></span>
                    </label>
                  ))}
                </fieldset>
              ) : (
                <label className="agenda-reason">Servicios realizados
                  <input value={correction.service} onChange={(event) => setCorrection((value) => ({ ...value, service: event.target.value }))} placeholder="Ej: Corte, Barba" />
                </label>
              )}
              <label className="agenda-reason">Duración total (min)
                <input type="number" min="1" max="1440" value={finish.minutes} onChange={(event) => setFinish((value) => ({ ...value, minutes: event.target.value }))} />
              </label>
              <label className="agenda-reason">Resultado
                <select value={finish.status} onChange={(event) => setFinish((value) => ({ ...value, status: event.target.value as AttendanceTerminalStatus }))}>
                  <option value="COMPLETED">Completada</option>
                  <option value="PARTIAL">Parcial</option>
                  <option value="INTERRUPTED">Interrumpida</option>
                </select>
              </label>
              <Button disabled={busy || !(detail.reservedServices.length > 0 ? finish.names.length > 0 : correction.service.trim())} onClick={() => run(async () => {
                const names = detail.reservedServices.length > 0
                  ? finish.names
                  : correction.service.split(",").map((name) => name.trim()).filter(Boolean);
                const totalMinutes = Number(finish.minutes) || 0;
                const perService = Math.max(0, Math.round(totalMinutes / Math.max(names.length, 1)));
                await setAttendanceState(detail.attendance.id, {
                  status: finish.status,
                  servicesPerformedSnapshot: names.map((name) => ({ name, durationMinutes: perService })),
                  expectedRevision: detail.attendance.revision
                });
                setCorrection((value) => ({ ...value, service: "" }));
              }, finish.status === "COMPLETED" ? "Atención completada." : finish.status === "PARTIAL" ? "Atención marcada como parcial." : "Atención marcada como interrumpida.")}>
                {finish.status === "COMPLETED" ? "Marcar como completada" : finish.status === "PARTIAL" ? "Marcar como parcial" : "Marcar como interrumpida"}
              </Button>
            </div>
          )}

          {can("sales.create") && detail.attendance.status !== "IN_PROGRESS" && detail.attendance.servicesPerformed.length > 0 && (
            <Button disabled={busy} onClick={() => run(async () => {
              const id = detail.attendance.id;
              const operation = stableOperationId(`attendance-sale-${id}`);
              const result = await financeApi.createSale({ attendanceId: id }, operation);
              releaseOperationId(operation);
              window.location.assign(`/ventas?sale=${result.data.id}`);
            }, "Venta creada.")}>Crear venta de la atención</Button>
          )}

          {canCorrect && detail.attendance.status !== "IN_PROGRESS" && (
            <div className="agenda-actions">
              <label className="agenda-reason">Motivo de la corrección
                <input value={correction.reason} onChange={(event) => setCorrection((value) => ({ ...value, reason: event.target.value }))} placeholder="Obligatorio" />
              </label>
              <label className="agenda-reason">Servicio corregido
                <input value={correction.service} onChange={(event) => setCorrection((value) => ({ ...value, service: event.target.value }))} placeholder="Ej: Corte 20 min" />
              </label>
              {correction.service.trim() && <label className="agenda-reason">Duración corregida (min)
                <input type="number" min="0" max="1440" value={correction.minutes} onChange={(event) => setCorrection((value) => ({ ...value, minutes: event.target.value }))} />
              </label>}
              <label className="agenda-reason">Estado corregido
                <select value={correction.status} onChange={(event) => setCorrection((value) => ({ ...value, status: event.target.value as AttendanceTerminalStatus }))}>
                  <option value="COMPLETED">Completada</option>
                  <option value="PARTIAL">Parcial</option>
                  <option value="INTERRUPTED">Interrumpida</option>
                </select>
              </label>
              <Button disabled={busy || correction.reason.trim().length < 3 || Boolean(correction.service.trim() && !correction.minutes)} onClick={() => run(async () => {
                await correctAttendance(detail.attendance.id, {
                  reason: correction.reason.trim(),
                  ...(correction.status !== detail.attendance.status ? { status: correction.status } : {}),
                  ...(correction.service.trim() ? {
                    servicesPerformedSnapshot: [{ name: correction.service.trim(), durationMinutes: Number(correction.minutes) || 0 }]
                  } : {}),
                  ...(correction.notes.trim() ? { notes: correction.notes.trim() } : {}),
                  expectedRevision: detail.attendance.revision
                });
                setCorrection({ reason: "", service: "", minutes: "", notes: "", status: "COMPLETED" });
              }, "Atención corregida.")}>
                Corregir atención
              </Button>
            </div>
          )}
        </ModalSurface>
      )}
    </div>
  );
}
