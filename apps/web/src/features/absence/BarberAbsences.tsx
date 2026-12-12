"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import { ChevronRight, X } from "lucide-react";
import { Button, DatePicker, EmptyState, ErrorState, LoadingState, StatusPill, Timeline } from "@youngkingz/ui";
import { ModalSurface } from "@youngkingz/ui/interaction";
import { useStaffAccess } from "@/components/AppShell";
import { PersonalWorkspaceHeader } from "@/features/account/PersonalWorkspaceHeader";
import { useDurableOperation } from "@/features/finance/useDurableOperation";
import { getAbsence, listAbsences, type AbsenceDetail, type AbsenceStatus, type AbsenceSummary } from "./api";
import "./barber-absences.css";

const initialDraft = { date: "", from: "09:00", to: "13:00", reason: "" };
const labels: Record<AbsenceStatus, string> = {
  PENDING: "Pendiente", APPROVED: "Aprobada", APPLIED: "Aplicada", REJECTED: "Rechazada", WITHDRAWN: "Retirada",
};
const eventNames: Record<string, string> = {
  ABSENCE_REQUESTED: "Solicitud enviada", ABSENCE_APPROVED: "Ausencia aprobada", ABSENCE_APPLIED: "Ausencia aplicada",
  ABSENCE_REJECTED: "Solicitud rechazada", ABSENCE_WITHDRAWN: "Solicitud retirada",
};
const formatDate = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const civilDate = (value: string) => formatDate.format(new Date(`${value}T12:00:00Z`));
const clock = (minute: number) => `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
const interval = (absence: AbsenceSummary) => `${clock(absence.startMinute)}–${clock(absence.endMinute)}`;
function minutes(value: string) {
  const [hour, minute] = value.split(":").map(Number);
  return (hour ?? 0) * 60 + (minute ?? 0);
}

function AbsenceStatusPill({ status }: { status: AbsenceStatus }) {
  const tone = status === "APPLIED" ? "positive" : status === "APPROVED" ? "warning" : status === "REJECTED" ? "danger" : "neutral";
  return <StatusPill tone={tone}>{labels[status]}</StatusPill>;
}

export function BarberAbsences() {
  const context = useStaffAccess()?.context;
  const canRequest = context?.capabilities.includes("absence.request");
  const canWithdraw = context?.capabilities.includes("absence.withdraw");
  const operation = useDurableOperation<{ absenceId: string; status: AbsenceStatus }>(`${context?.businessId}:${context?.roleAssignmentId}:absence`);
  const [items, setItems] = useState<AbsenceSummary[]>();
  const [readError, setReadError] = useState(false);
  const [revision, setRevision] = useState(0);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState(initialDraft);
  const [openId, setOpenId] = useState("");
  const [detail, setDetail] = useState<AbsenceDetail>();
  const [detailError, setDetailError] = useState(false);
  const [confirmWithdraw, setConfirmWithdraw] = useState(false);
  const [message, setMessage] = useState("");
  const [fromSchedule, setFromSchedule] = useState(false);
  const titleId = useId();

  useEffect(() => {
    setFromSchedule(new URLSearchParams(window.location.search).get("origen") === "horario");
    const controller = new AbortController();
    listAbsences({ limit: 100 }, controller.signal).then(({ items: entries }) => {
      if (!controller.signal.aborted) { setItems(entries); setReadError(false); }
    }).catch(() => { if (!controller.signal.aborted) setReadError(true); });
    return () => controller.abort();
  }, [revision]);

  useEffect(() => {
    if (!openId) return;
    const controller = new AbortController();
    getAbsence(openId, controller.signal).then((data) => {
      if (!controller.signal.aborted) { setDetail(data); setDetailError(false); }
    }).catch(() => { if (!controller.signal.aborted) setDetailError(true); });
    return () => controller.abort();
  }, [openId, revision]);

  function showDetail(id: string) {
    setDetail(undefined);
    setDetailError(false);
    setConfirmWithdraw(false);
    setOpenId(id);
  }

  function confirmResult(result?: { absenceId: string; status: AbsenceStatus }) {
    if (!result) return;
    setCreating(false);
    setDraft(initialDraft);
    showDetail(result.absenceId);
    setMessage(result.status === "WITHDRAWN" ? "Solicitud retirada." : "Solicitud enviada.");
    setRevision((value) => value + 1);
  }

  const validRange = Boolean(draft.from && draft.to && minutes(draft.to) > minutes(draft.from));
  const hasDraft = draft.date !== "" || draft.reason !== "" || draft.from !== initialDraft.from || draft.to !== initialDraft.to;

  function submit(event: FormEvent) {
    event.preventDefault();
    const reason = draft.reason.trim();
    if (!context || !canRequest || !draft.date || !validRange || reason.length < 3) return;
    void operation.run({ path: "/v1/absences", method: "POST", body: {
      staffMemberId: context.staffMemberId, localDate: draft.date, startMinute: minutes(draft.from), endMinute: minutes(draft.to), reason,
    } }).then(confirmResult);
  }

  function close() {
    if (operation.request || operation.busy) return;
    setCreating(false);
    setOpenId("");
    setConfirmWithdraw(false);
  }

  const retryReads = () => { setReadError(false); setDetailError(false); setRevision((value) => value + 1); };
  const operationFeedback = <>
    {operation.error && <ErrorState title="No pudimos confirmar la solicitud" message={operation.error} />}
    {operation.request && <div className="stack">
      <Button type="button" loading={operation.busy} onClick={() => void operation.recover().then(confirmResult)}>Comprobar solicitud original</Button>
      {operation.state === "not-received" && <Button type="button" variant="secondary" onClick={() => void operation.replay().then(confirmResult)}>Reenviar solicitud original</Button>}
    </div>}
  </>;

  return <section className="content personal-workspace barber-absences">
    <PersonalWorkspaceHeader title="Ausencias y cambios" backHref={fromSchedule ? "/account/schedule" : "/mas"} backLabel={fromSchedule ? "Mi horario" : "Más"} />
    {message && <p className="notice success" role="status">{message}</p>}
    {!creating && !openId && operationFeedback}
    <section className="personal-workspace-section" aria-label="Solicitudes">
      <h2>Solicitudes</h2>
      {readError ? <ErrorState title="Solicitudes no disponibles" message="No pudimos cargar tus ausencias." onRetry={retryReads} /> : !items ? <LoadingState label="Cargando solicitudes…" />
        : items.length === 0 ? <EmptyState title="Sin solicitudes" detail={canRequest ? "Podés enviar una solicitud de ausencia." : "Tus solicitudes aparecerán acá."} /> : <ul className="personal-workspace-stack">{items.map((item) =>
          <li key={item.id}><button className="personal-workspace-row barber-absence-action" type="button" aria-haspopup="dialog" onClick={() => { setMessage(""); showDetail(item.id); }}>
            <span><strong>{civilDate(item.localDate)}</strong><small>{interval(item)}{item.reason && ` · ${item.reason}`}</small></span>
            <AbsenceStatusPill status={item.status} /><ChevronRight size={17} aria-hidden="true" />
          </button></li>)}</ul>}
    </section>
    {canRequest && <Button type="button" disabled={operation.locked} onClick={() => { setMessage(""); setCreating(true); }}>{hasDraft ? "Continuar solicitud" : "Nueva solicitud"}</Button>}
    {(creating || openId) && <ModalSurface className="yk-sheet barber-absence-dialog" labelId={titleId} initialFocus="h2" onDismiss={close}>
      <header><h2 id={titleId} tabIndex={-1}>{creating ? "Nueva solicitud" : "Detalle de la solicitud"}</h2>
        <Button type="button" variant="ghost" aria-label="Cerrar solicitud" onClick={close} disabled={Boolean(operation.request) || operation.busy}><X size={20} aria-hidden="true" /></Button>
      </header>
      {operationFeedback}
      {creating && !operation.request && <form className="stack" onSubmit={submit}>
        <DatePicker label="Fecha" value={draft.date} onChange={(date) => setDraft((value) => ({ ...value, date }))} />
        <div className="barber-absence-time">
          <label className="yk-field">Desde<input type="time" required value={draft.from} onChange={(event) => setDraft((value) => ({ ...value, from: event.target.value }))} /></label>
          <label className="yk-field">Hasta<input type="time" required value={draft.to} onChange={(event) => setDraft((value) => ({ ...value, to: event.target.value }))} /></label>
        </div>
        <div className="yk-field"><label htmlFor={`${titleId}-reason`}>Motivo</label><textarea id={`${titleId}-reason`} rows={3} required maxLength={500}
          value={draft.reason} onChange={(event) => setDraft((value) => ({ ...value, reason: event.target.value }))} /></div>
        <p className="muted">Tu disponibilidad cambia cuando el negocio aplica la ausencia.</p>
        <div className="inline">
          <Button disabled={operation.locked || !draft.date || !validRange || draft.reason.trim().length < 3}>Enviar solicitud</Button>
          {hasDraft && <Button type="button" variant="ghost" onClick={() => { setDraft(initialDraft); close(); }}>Descartar borrador</Button>}
        </div>
      </form>}
      {openId && (detailError ? <ErrorState title="Detalle no disponible" message="No pudimos cargar la solicitud." onRetry={retryReads} /> : !detail ? <LoadingState label="Consultando solicitud…" /> : <>
        <div className="personal-workspace-row">
          <span><strong>{civilDate(detail.absence.localDate)}</strong><small>{interval(detail.absence)}</small></span>
          <AbsenceStatusPill status={detail.absence.status} />
        </div>
        {detail.absence.reason && <p>{detail.absence.reason}</p>}
        {detail.absence.rejectReason && <p>Motivo del rechazo · {detail.absence.rejectReason}</p>}
        {detail.events.length > 0 && <section aria-label="Historial de solicitud">
          <h3>Historial</h3>
          <Timeline events={detail.events.map((event) => ({ time: formatDate.format(new Date(event.occurredAt)), label: eventNames[event.eventType] ?? "Solicitud actualizada", status: "neutral" }))} />
        </section>}
        {canWithdraw && ["PENDING", "APPROVED"].includes(detail.absence.status) && !operation.request && (confirmWithdraw ? <div className="stack">
          <p>¿Retirar la solicitud de ausencia?</p>
          <div className="inline">
            <Button type="button" variant="secondary" onClick={() => setConfirmWithdraw(false)}>Conservar solicitud</Button>
            <Button type="button" disabled={operation.locked} onClick={() => void operation.run({
              path: `/v1/absences/${detail.absence.id}/withdraw`, method: "POST", body: { expectedRevision: detail.absence.revision },
            }).then(confirmResult)}>Confirmar retiro</Button>
          </div>
        </div> : <Button type="button" variant="secondary" disabled={operation.locked} onClick={() => setConfirmWithdraw(true)}>Retirar solicitud</Button>)}
      </>)}
    </ModalSurface>}
  </section>;
}
