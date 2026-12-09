"use client";

import { Check, ChevronRight, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button, ErrorState, Field, LoadingState, PendingState, RecoveryState, SuccessState, Timeline, UnknownState } from "@youngkingz/ui";
import { ModalSurface } from "@youngkingz/ui/interaction";
import { useStaffAccess } from "@/components/AppShell";
import { api, ApiError } from "@/lib/api/client";
import { financeApi, stableOperationId, storedOperationId, releaseOperationId } from "@/features/finance/api";
import type { AgendaDetail } from "./api";

type Task = "arrival" | "attendance" | "cancel" | "reschedule" | "no-show" | null;

export function ReceptionReservationDetail({ detail, onClose, onChanged }: {
  detail: AgendaDetail; onClose: () => void; onChanged: () => Promise<void>;
}) {
  const access = useStaffAccess();
  const reservation = detail.reservation;
  const attendance = reservation.attendanceId ? { id: reservation.attendanceId, status: reservation.attendanceStatus } : null;
  const can = (capability: string) => Boolean(access?.context.capabilities.includes(capability));
  const [task, setTask] = useState<Task>(null);
  const [reason, setReason] = useState("");
  const [date, setDate] = useState(reservation.localDate);
  const [time, setTime] = useState("");
  const [performed, setPerformed] = useState(() => detail.items.map((item) => item.serviceId));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [unknown, setUnknown] = useState<string | null>(null);
  const submitting = useRef(false);
  const operationKey = `${access?.context.businessId}:${access?.context.roleAssignmentId}:reception-reservation:${reservation.id}`;
  const clock = (value: string) => new Intl.DateTimeFormat("es-AR", { timeZone: reservation.businessTimezone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(value));
  const active = reservation.status === "CONFIRMED";

  useEffect(() => { setUnknown(storedOperationId(operationKey)); }, [operationKey]);

  async function confirmed() {
    releaseOperationId(operationKey); setUnknown(null); setTask(null); setReason("");
    setMessage("Operación registrada.");
    await onChanged();
  }
  async function command(path: string, body: unknown) {
    if (submitting.current || unknown) return;
    submitting.current = true; setBusy(true); setError(""); setMessage("");
    let operationId: string | undefined;
    try {
      operationId = stableOperationId(operationKey);
      await api(path, { method: "POST", operationId, body: JSON.stringify(body) });
      await confirmed();
    } catch (cause) {
      if (cause instanceof ApiError && cause.status < 500) {
        releaseOperationId(operationKey);
        setError(cause.code === "STALE_REVISION" ? "El turno cambió en otra sesión. Cerrá y abrí el detalle para actualizarlo." : cause.message);
      } else {
        setUnknown(operationId ?? null);
        setError("No pudimos comprobar el resultado. Consultá el intento antes de repetir la operación.");
      }
    } finally { submitting.current = false; setBusy(false); }
  }
  async function reconcile() {
    if (!unknown || submitting.current) return;
    submitting.current = true; setBusy(true); setError("");
    try {
      const result = await financeApi.operationStatus(unknown);
      if (result.status === "SUCCEEDED") await confirmed();
      else if (result.status === "FAILED") { releaseOperationId(operationKey); setUnknown(null); setError("La operación no se completó. Revisá el turno antes de volver a confirmar."); }
      else setError("La operación sigue pendiente. No se envió otra operación.");
    } catch { setError("Todavía no pudimos verificar el resultado. No repitas la operación."); }
    finally { submitting.current = false; setBusy(false); }
  }
  const status = reservation.status === "CANCELLED" ? "Cancelado" : reservation.status === "NO_SHOW" ? "Ausente"
    : attendance?.status === "COMPLETED" ? "Atención realizada" : attendance ? "Atención registrada" : reservation.arrivedAt ? "Presente" : "Confirmado";

  return <ModalSurface labelId="reception-reservation-title" initialFocus="#reception-reservation-title" className="reception-reservation-detail yk-sheet" onDismiss={() => { if (!busy) onClose(); }}>
    <header><div><span className="muted">{clock(reservation.startsAt)}–{clock(reservation.endsAt)}</span><h2 id="reception-reservation-title" tabIndex={-1}>{reservation.customerName ?? "Invitado"}</h2></div>
      <button className="store-icon" type="button" aria-label="Cerrar detalle del turno" disabled={busy} onClick={onClose}><X size={20} /></button></header>
    <p className="reception-detail-state">{status}</p>
    <dl className="reception-detail-summary"><div><dt>Servicios</dt><dd>{detail.items.map((item) => item.serviceName).join(" · ")}</dd></div><div><dt>Contacto</dt><dd>{reservation.contact.phone ?? "Sin teléfono"}</dd></div></dl>
    {message && <SuccessState title="Operación registrada." />}
    {error && <ErrorState title="No se pudo completar la operación" message={error} />}

    {unknown ? <UnknownState title="Resultado de operación incierto" message="Consultá el intento antes de repetir la operación para evitar duplicados." onCheck={() => void reconcile()} /> : (
      <div>
        {active && !attendance && <div className="reception-detail-primary">
          {!reservation.arrivedAt && (can("bookings.arrival") || can("bookings.self.arrival")) && <Button loading={busy} onClick={() => void command(`/v1/staff/bookings/${reservation.id}/arrival`, { expectedRevision: reservation.revision })}>Registrar llegada</Button>}
          {can("attendance.register") && <Button disabled={busy} variant={reservation.arrivedAt ? "primary" : "secondary"} onClick={() => setTask("attendance")}>Registrar atención realizada</Button>}
        </div>}
        {attendance && <Link className="button secondary" href={`/attendance?atencion=${attendance.id}`}>Ver atención<ChevronRight size={16} /></Link>}
        {task === "attendance" && <section className="reception-detail-task" aria-label="Revisión de atención"><h3>Trabajo realizado</h3>
          <p className="muted">Confirmá los servicios que se realizaron. Esto registra la atención; no cobra ni descuenta insumos.</p>
          {detail.items.map((item) => <label className="reception-performed" key={item.serviceId}><input type="checkbox" checked={performed.includes(item.serviceId)} onChange={(event) => setPerformed((value) => event.target.checked ? [...value, item.serviceId] : value.filter((id) => id !== item.serviceId))} /><span>{item.serviceName}<small>{item.durationMinutes} min</small></span></label>)}
          <details><summary>Más detalles</summary><Field label="Nota de atención" value={reason} onChange={(event) => setReason(event.target.value)} /></details>
          <Button disabled={!performed.length} loading={busy} onClick={() => void command("/v1/attendance", {
            reservationId: reservation.id, walkIn: false, status: performed.length === detail.items.length ? "COMPLETED" : "PARTIAL",
            servicesPerformedSnapshot: detail.items.filter((item) => performed.includes(item.serviceId)).map((item) => ({ serviceId: item.serviceId, name: item.serviceName, durationMinutes: item.durationMinutes, priceMinor: item.priceMinor, currency: item.currency })), notes: reason.trim() || undefined,
          })}><Check size={17} />Confirmar atención</Button>
        </section>}
        {active && !attendance && <div className="reception-detail-actions">
          {can("bookings.override.reschedule") && <Button variant="ghost" disabled={busy} onClick={() => setTask("reschedule")}>Reprogramar</Button>}
          {(can("bookings.no_show") || can("bookings.self.no_show")) && <Button variant="ghost" disabled={busy} onClick={() => setTask("no-show")}>No se presentó</Button>}
          {can("bookings.override.cancel") && <Button variant="ghost" disabled={busy} onClick={() => setTask("cancel")}>Cancelar turno</Button>}
        </div>}
        {task && task !== "attendance" && <section className="reception-detail-task">
          <h3>{task === "reschedule" ? "Reprogramar turno" : task === "cancel" ? "Cancelar turno" : "Registrar inasistencia"}</h3>
          {task === "reschedule" && (<><Field label="Nueva fecha" type="date" value={date} onChange={(event) => setDate(event.target.value)} /><Field label="Nueva hora" type="time" value={time} onChange={(event) => setTime(event.target.value)} /></>)}
          <Field label={task === "no-show" ? "Motivo (opcional)" : "Motivo"} value={reason} onChange={(event) => setReason(event.target.value)} />
          <p className="muted">{task === "cancel" ? "El turno dejará de ocupar la agenda. No se anulan ventas ni cobros." : task === "reschedule" ? "Se verificará la disponibilidad antes de cambiar el turno." : "Registrá la inasistencia solamente si ya corresponde."}</p>
          <Button variant={task === "cancel" ? "danger" : "primary"} loading={busy} disabled={task !== "no-show" && (reason.trim().length < 3 || (task === "reschedule" && (!date || !time)))} onClick={() => void command(`/v1/staff/bookings/${reservation.id}/${task === "cancel" ? "override-cancel" : task === "reschedule" ? "override-reschedule" : "no-show"}`, {
            expectedRevision: reservation.revision, reason: reason.trim() || undefined, ...(task === "reschedule" ? { localDate: date, visibleStart: time } : {}),
          })}>Confirmar</Button>
        </section>}
        {task && <Button variant="ghost" disabled={busy} onClick={() => { setTask(null); setReason(""); }}>Cancelar operación</Button>}
      </div>
    )}
    <Timeline events={detail.events.map((event) => ({ time: clock(event.occurredAt), label: ({ RESERVATION_CONFIRMED: "Turno confirmado", ARRIVAL_REGISTERED: "Llegada registrada", RESERVATION_CANCELLED: "Cancelado", RESERVATION_RESCHEDULED: "Reprogramado", NO_SHOW_CONFIRMED: "Inasistencia" } as Record<string, string>)[event.eventType] ?? "Actualización" }))} />
  </ModalSurface>;
}
