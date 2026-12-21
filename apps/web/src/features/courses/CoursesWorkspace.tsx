"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useState } from "react";
import { GraduationCap, Plus, X } from "lucide-react";
import { Button, EmptyState, ErrorState, Field, LoadingState, StatusPill, SuccessState } from "@youngkingz/ui";
import { ModalSurface } from "@youngkingz/ui/interaction";
import { useStaffAccess } from "@/components/AppShell";
import { ApiError } from "@/lib/api/client";
import { coursesApi, type Course } from "./api";
import "./courses.css";

const statusTone = (status: string): "neutral" | "positive" | "warning" | "danger" =>
  status === "PUBLISHED" ? "positive" : status === "DRAFT" ? "warning" : status === "CANCELLED" ? "danger" : "neutral";
const statusLabel: Record<string, string> = {
  DRAFT: "Borrador", PUBLISHED: "Publicado", UNPUBLISHED: "Sin publicar", CANCELLED: "Cancelado",
};
type Draft = { course?: Course; title: string; summary: string; contactChannel: string; contactValue: string };

export function CoursesWorkspace() {
  const capabilities = useStaffAccess()?.context.capabilities;
  const canManage = capabilities?.includes("courses.manage") ?? false;
  const canPublish = capabilities?.includes("courses.publish") ?? false;
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState<Draft>();
  const [cancelTarget, setCancelTarget] = useState<Course>();
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const dialogId = useId();

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try { setCourses(await coursesApi.list()); }
    catch (cause) { setError(cause instanceof ApiError ? cause.message : "No se pudieron cargar los cursos."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const dirty = Boolean(draft && (draft.title !== (draft.course?.title ?? "") || draft.summary !== (draft.course?.summary ?? "")
    || draft.contactChannel !== (draft.course?.contactChannel ?? "NONE") || draft.contactValue !== (draft.course?.contactValue ?? "")));
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function edit(course?: Course) {
    setError("");
    setDraft({ course, title: course?.title ?? "", summary: course?.summary ?? "", contactChannel: course?.contactChannel ?? "NONE", contactValue: course?.contactValue ?? "" });
  }
  function closeEditor() {
    if (busy) return;
    if (dirty) setConfirmDiscard(true);
    else setDraft(undefined);
  }
  async function run(key: string, action: () => Promise<unknown>, message: string) {
    if (busy) return;
    setBusy(key);
    setError("");
    setNotice("");
    try { await action(); setNotice(message); await load(); }
    catch (cause) { setError(cause instanceof ApiError ? cause.message : "La operación no pudo completarse."); }
    finally { setBusy(null); }
  }

  const normalized = query.trim().toLocaleLowerCase("es-AR");
  const visible = courses.filter((course) => course.title.toLocaleLowerCase("es-AR").includes(normalized));
  const current = visible.filter((course) => course.status !== "CANCELLED");
  const historical = visible.filter((course) => course.status === "CANCELLED");

  function row(course: Course) {
    const cancelled = course.status === "CANCELLED";
    return <li key={course.id} className="record-row">
      <div><GraduationCap size={19} aria-hidden="true" /><strong>{course.title}</strong><StatusPill tone={statusTone(course.status)}>{statusLabel[course.status] ?? course.status}</StatusPill></div>
      {course.summary && <p>{course.summary}</p>}
      <div className="row-actions">
        <Link className="button secondary" href={`/cursos/${course.id}/sesiones`}>Sesiones</Link>
        {!cancelled && canManage && <Button variant="secondary" disabled={busy !== null} onClick={() => edit(course)}>Editar</Button>}
        {!cancelled && canPublish && (course.status === "PUBLISHED"
          ? <Button variant="secondary" disabled={busy !== null} onClick={() => void run(course.id, () => coursesApi.unpublish(course.id), "Curso despublicado.")}>Despublicar</Button>
          : <Button disabled={busy !== null} onClick={() => void run(course.id, () => coursesApi.publish(course.id), "Curso publicado.")}>Publicar</Button>)}
        {!cancelled && canManage && <Button variant="ghost" disabled={busy !== null} onClick={() => { setError(""); setCancelTarget(course); }}>Cancelar curso</Button>}
      </div>
    </li>;
  }

  return <section className="content courses-workspace">
    <header className="page-header">
      <h1 className="page-title">Cursos</h1>
      {canManage && <Button disabled={busy !== null} onClick={() => edit()}><Plus size={17} aria-hidden="true" />Crear curso</Button>}
    </header>
    <Field label="Buscar cursos" type="search" value={query} onChange={(event) => setQuery(event.target.value)} />
    {/* TP36 · REV-O10.05: la visibilidad pública está apagada; publicar es administrativo. */}
    <p className="notice" role="note">La visibilidad pública de cursos está deshabilitada en esta versión. Publicar cambia el estado administrativo y las sesiones siguen ocupando agenda.</p>
    {!draft && !cancelTarget && error && <ErrorState title="Error de cursos" message={error} onRetry={() => void load()} />}
    {notice && <SuccessState title={notice} />}
    {loading ? <LoadingState label="Cargando cursos…" /> : !error || courses.length > 0 ? (
      <>
        {current.length > 0 && <ul className="record-list">{current.map(row)}</ul>}
        {visible.length === 0 && <EmptyState title={normalized ? "Sin resultados" : "Todavía no hay cursos"} detail={normalized ? "Probá con otro título." : "Los borradores y cursos publicados aparecen acá."} />}
        {historical.length > 0 && <details open={Boolean(normalized) || undefined}><summary>Cursos históricos</summary><ul className="record-list">{historical.map(row)}</ul></details>}
      </>
    ) : null}
    {draft && <ModalSurface className="yk-sheet course-editor" labelId={dialogId} initialFocus={`#${CSS.escape(dialogId)}`} onDismiss={closeEditor}>
      <header><h2 id={dialogId} tabIndex={-1}>{draft.course ? "Editar curso" : "Crear curso"}</h2><button className="store-icon" type="button" aria-label="Cerrar editor" disabled={busy !== null} onClick={closeEditor}><X size={20} aria-hidden="true" /></button></header>
      {confirmDiscard ? <div className="stack">
        <p>¿Descartar los cambios del curso?</p>
        <Button onClick={() => setConfirmDiscard(false)}>Seguir editando</Button>
        <Button variant="ghost" onClick={() => { setConfirmDiscard(false); setDraft(undefined); }}>Descartar cambios</Button>
      </div> : <form className="stack" onSubmit={(event) => {
        event.preventDefault();
        void run("save", async () => {
          const contactValue = draft.contactChannel === "NONE" ? null : draft.contactValue.trim() || null;
          const fields = { title: draft.title.trim(), summary: draft.summary.trim() || null, contactChannel: draft.contactChannel };
          if (draft.course) await coursesApi.update(draft.course.id, { ...fields, contactValue, revision: draft.course.revision });
          else await coursesApi.create({ ...fields, summary: fields.summary ?? undefined, contactValue: contactValue ?? undefined });
          setDraft(undefined);
        }, draft.course ? "Curso actualizado." : "Borrador creado.");
      }}>
        {error && <ErrorState title="No se pudo guardar el curso" message={error} />}
        <Field label="Título del curso" value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} maxLength={200} required />
        <Field label="Resumen público"><textarea value={draft.summary} onChange={(event) => setDraft({ ...draft, summary: event.target.value })} maxLength={500} rows={3} /></Field>
        <Field label="Medio de contacto"><select value={draft.contactChannel} onChange={(event) => setDraft({ ...draft, contactChannel: event.target.value })}>
          <option value="NONE">Sin contacto público</option><option value="PHONE">Teléfono</option><option value="EMAIL">Correo electrónico</option><option value="WHATSAPP">WhatsApp</option>
        </select></Field>
        {draft.contactChannel !== "NONE" && <Field label="Dato de contacto público" value={draft.contactValue} onChange={(event) => setDraft({ ...draft, contactValue: event.target.value })} maxLength={200} required />}
        <Button type="submit" disabled={busy !== null || !draft.title.trim()}>{busy === "save" ? "Guardando…" : draft.course ? "Guardar cambios" : "Guardar borrador"}</Button>
      </form>}
    </ModalSurface>}
    {cancelTarget && <ModalSurface className="yk-sheet course-editor" labelId={dialogId} onDismiss={() => { if (!busy) setCancelTarget(undefined); }}>
      <h2 id={dialogId}>¿Cancelar {cancelTarget.title}?</h2>
      <p>El curso dejará de estar disponible y se cancelarán sus sesiones programadas.</p>
      {error && <ErrorState title="No se pudo cancelar el curso" message={error} />}
      <div className="row-actions">
        <Button variant="secondary" disabled={busy !== null} onClick={() => setCancelTarget(undefined)}>Volver</Button>
        <Button variant="danger" disabled={busy !== null} onClick={() => void run("cancel", async () => {
          await coursesApi.cancel(cancelTarget.id);
          setCancelTarget(undefined);
        }, "Curso cancelado.")}>Confirmar cancelación</Button>
      </div>
    </ModalSurface>}
  </section>;
}
