"use client";

import Link from "next/link";
import { ChevronRight, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button, EmptyState, ErrorState, Field, LoadingState, StatusPill, Summary } from "@youngkingz/ui";
import { ModalSurface } from "@youngkingz/ui/interaction";
import { updateStaffSchema } from "@youngkingz/contracts";
import { listAttendances, type AttendanceSummary } from "@/features/attendance/api";
import { economyApi } from "@/features/economy/api";
import { api, ApiError } from "@/lib/api/client";

const attendanceStates = {
  IN_PROGRESS: "En atención", COMPLETED: "Completada", PARTIAL: "Parcial", INTERRUPTED: "Interrumpida",
};
const agreementModes: Record<string, string> = {
  COMMISSION: "Comisión", FIXED: "Monto fijo", CHAIR_RENT: "Alquiler de silla", MIXED: "Mixto",
};
const dateTime = new Intl.DateTimeFormat("es-AR", { dateStyle: "medium", timeStyle: "short" });

export function MemberActivity({ id }: { id: string }) {
  const [items, setItems] = useState<AttendanceSummary[]>();
  const [retry, setRetry] = useState(0);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<AttendanceSummary>();

  useEffect(() => {
    let live = true;
    setError("");
    void listAttendances({ staffMemberId: id, limit: 20 }).then(
      (response) => { if (live) setItems(response.items); },
      () => { if (live) setError("Volvé a intentar para consultar las atenciones de este integrante."); },
    );
    return () => { live = false; };
  }, [id, retry]);

  if (error) return <ErrorState title="No pudimos consultar la actividad" message={error} onRetry={() => setRetry((value) => value + 1)} />;
  if (!items) return <LoadingState label="Cargando actividad…" />;
  if (!items.length) return <EmptyState title="Sin atenciones registradas" detail="Las atenciones de este integrante aparecerán acá." />;

  return <section className="team-profile-group" aria-label="Atenciones recientes">
    <h3>Atenciones recientes</h3>
    <ul className="team-directory-list">
      {items.map((item) => <li key={item.id}><button className="team-profile-row" type="button" onClick={() => setSelected(item)}>
        <span><strong>{item.servicesPerformed.map(({ name }) => name).join(" · ") || "Atención"}</strong>
          <small>{dateTime.format(new Date(item.startedAt))}</small></span>
        <StatusPill tone={item.status === "COMPLETED" ? "positive" : "neutral"}>{attendanceStates[item.status]}</StatusPill>
        <ChevronRight size={16} aria-hidden="true" />
      </button></li>)}
    </ul>
    {selected && <ModalSurface className="yk-sheet team-member-dialog stack" labelId="team-attendance-title" onDismiss={() => setSelected(undefined)}>
      <header className="team-sheet-header"><h2 id="team-attendance-title" tabIndex={-1}>Detalle de atención</h2>
        <Button type="button" variant="ghost" aria-label="Cerrar detalle" onClick={() => setSelected(undefined)}><X size={18} aria-hidden="true" /></Button>
      </header>
      <Summary items={[
        { label: "Inicio", value: dateTime.format(new Date(selected.startedAt)) },
        { label: "Estado", value: attendanceStates[selected.status] },
        { label: "Cliente", value: selected.contact.name ?? "Sin nombre registrado" },
        { label: "Servicios", value: selected.servicesPerformed.map(({ name }) => name).join(" · ") || "Sin servicios registrados" },
      ]} />
      <Link href={`/attendance?atencion=${encodeURIComponent(selected.id)}`} className="button secondary">Ver ficha de atención</Link>
    </ModalSurface>}
  </section>;
}

export function MemberEconomy({ id }: { id: string }) {
  const [data, setData] = useState<{ agreements: Awaited<ReturnType<typeof economyApi.agreements>>; history: Awaited<ReturnType<typeof economyApi.history>> }>();
  const [retry, setRetry] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    setFailed(false);
    void Promise.all([economyApi.agreements(id), economyApi.history(id)]).then(
      ([agreements, history]) => { if (live) setData({ agreements, history }); },
      () => { if (live) setFailed(true); },
    );
    return () => { live = false; };
  }, [id, retry]);

  if (failed) return <ErrorState title="No pudimos consultar la economía" message="Volvé a intentar para consultar el acuerdo y las liquidaciones."
    onRetry={() => setRetry((value) => value + 1)} />;
  if (!data) return <LoadingState label="Consultando acuerdos y liquidaciones…" />;
  const now = Date.now();
  const current = data.agreements.find((record) => record.status === "ACTIVE" && Date.parse(record.validFrom) <= now && now < Date.parse(record.validTo));

  return <section className="team-profile-group" aria-label="Economía del integrante">
    <h3>Economía del integrante</h3>
    <ul className="team-directory-list"><li>
      <Link href={`/team/${id}/economia`} className="team-profile-row"><span><strong>Acuerdos y liquidaciones</strong>
        <small>{current ? agreementModes[current.modality] ?? "Acuerdo vigente" : data.agreements.length ? "Sin acuerdo vigente" : "Sin acuerdo configurado"}</small></span>
        <span>{data.history.settlements.length} {data.history.settlements.length === 1 ? "liquidación" : "liquidaciones"}</span><ChevronRight size={16} aria-hidden="true" /></Link>
    </li></ul>
  </section>;
}

type Identity = { id: string; firstName: string; lastName?: string | null; phone?: string | null; revision: number };

export function EditMemberIdentity({ member, onDismiss, onSaved }: { member: Identity; onDismiss: () => void; onSaved: () => Promise<void> }) {
  const [draft, setDraft] = useState({ firstName: member.firstName, lastName: member.lastName ?? "", phone: member.phone ?? "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [saved, setSaved] = useState(false);
  const sending = useRef(false);
  const attempt = useRef<{ id: string; body: string } | undefined>(undefined);
  const dirty = draft.firstName.trim() !== member.firstName || draft.lastName.trim() !== (member.lastName ?? "") || draft.phone.trim() !== (member.phone ?? "");

  function dismiss() {
    if (sending.current) return;
    if (!saved && (pending || dirty) && !window.confirm(pending ? "El resultado sigue pendiente. ¿Querés cerrar y revisar el perfil?" : "¿Descartar los cambios?")) return;
    onDismiss();
  }

  async function finish() {
    setPending(false);
    setSaved(true);
    try { await onSaved(); onDismiss(); }
    catch { setError("Se guardaron los datos. No pudimos actualizar el perfil."); }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (sending.current || pending || saved || !dirty) return;
    const data = updateStaffSchema.safeParse({ revision: member.revision, firstName: draft.firstName, lastName: draft.lastName.trim() || null, phone: draft.phone.trim() || null });
    if (!data.success) { setError("Revisá el nombre, el apellido y el teléfono."); return; }
    const body = JSON.stringify(data.data);
    if (!attempt.current || attempt.current.body !== body) attempt.current = { body, id: crypto.randomUUID() };
    sending.current = true;
    setBusy(true);
    setError("");
    try {
      await api(`/v1/staff/${member.id}`, { method: "PATCH", body, operationId: attempt.current.id });
      await finish();
    } catch (cause) {
      if (!(cause instanceof ApiError) || cause.status >= 500) {
        setPending(true);
        setError("No pudimos confirmar el cambio. Consultá el estado antes de volver a enviar.");
      } else {
        attempt.current = undefined;
        setError(cause.code === "STALE_REVISION" ? "Otra persona actualizó el perfil. Cerrá este formulario y volvé a cargar el equipo." : "No pudimos guardar estos datos. Revisalos y volvé a intentar.");
      }
    } finally { sending.current = false; setBusy(false); }
  }

  async function consult() {
    if (sending.current || !attempt.current) return;
    sending.current = true;
    setBusy(true);
    setError("");
    try {
      const result = await api<{ status: string }>(`/v1/operations/${attempt.current.id}`);
      if (result.status === "SUCCEEDED") await finish();
      else if (result.status === "FAILED") {
        attempt.current = undefined;
        setPending(false);
        setError("El cambio no se aplicó. Revisá los datos antes de volver a guardar.");
      } else setError("El cambio sigue pendiente. Volvé a consultar en unos instantes.");
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 404) {
        setPending(false);
        setError("El servidor todavía no registra ese intento. Podés reenviar los mismos datos.");
      } else setError("No pudimos consultar el intento. Volvé a intentar la consulta.");
    } finally { sending.current = false; setBusy(false); }
  }

  return <ModalSurface labelId="edit-team-identity-title" className="yk-sheet team-member-dialog stack" onDismiss={dismiss}>
    <h2 id="edit-team-identity-title" tabIndex={-1}>Editar integrante</h2>
    <form className="stack" onSubmit={submit}>
      <Field label="Nombre" required value={draft.firstName} maxLength={100} disabled={busy || pending || saved} onChange={(event) => setDraft({ ...draft, firstName: event.target.value })} />
      <Field label="Apellido" value={draft.lastName} maxLength={100} disabled={busy || pending || saved} onChange={(event) => setDraft({ ...draft, lastName: event.target.value })} />
      <Field label="Teléfono" type="tel" value={draft.phone} maxLength={40} disabled={busy || pending || saved} onChange={(event) => setDraft({ ...draft, phone: event.target.value })} />
      {error && <p className="notice error" role="alert">{error}</p>}
      <div className="form-actions">
        <Button type="button" variant="secondary" disabled={busy} onClick={dismiss}>{saved ? "Cerrar" : "Cancelar"}</Button>
        {pending ? <Button type="button" loading={busy} onClick={consult}>Consultar estado</Button>
          : !saved && <Button type="submit" loading={busy} disabled={!dirty}>Guardar cambios</Button>}
      </div>
    </form>
  </ModalSurface>;
}
