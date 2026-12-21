"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Button, EmptyState, ErrorState, Field, IconButton, LoadingState, SearchField, SegmentedControl, StatusPill, Summary, SuccessState } from "@youngkingz/ui";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ModalSurface } from "@youngkingz/ui/interaction";
import { useStaffAccess } from "@/components/AppShell";
import { BookingDirect } from "@/features/booking/BookingDirect";
import { listAgenda, type AgendaItem } from "@/features/agenda/api";
import { reservationState } from "@/features/agenda/reservation-state";
import "./clients.css";
import {
  searchClients,
  getClient,
  createClient,
  updateClient,
  addClientContact,
  createClientNote,
  listClientAccountLinks,
  clientContactLabel,
  clientProfileDisplayName,
  type ClientProfileSummary,
  type CreateClientProfileInput,
  type UpdateClientProfileInput,
  type AddClientContactInput,
  type CreateClientNoteInput
} from "./api";

type ContactForm = { type: "telefono" | "email" | "whatsapp"; value: string; label: string; isPrimary: boolean };
type Profile = Awaited<ReturnType<typeof getClient>>;
const profilePattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function ClientsWorkspace() {
  const access = useStaffAccess();
  const router = useRouter();
  const params = useSearchParams();
  const selected = params.get("ficha");
  const [editing, setEditing] = useState(false);
  const view = !selected ? "list" : editing ? "edit" : "detail";
  const can = (capability: string) => Boolean(access?.context.capabilities.includes(capability));
  const [bookingOpen, setBookingOpen] = useState(false);
  const [activityVersion, setActivityVersion] = useState(0);
  const [profileVersion, setProfileVersion] = useState(0);
  const [profile, setProfile] = useState<Profile>();
  const [profileError, setProfileError] = useState("");
  const [query, setQuery] = useState("");
  const [profiles, setProfiles] = useState<ClientProfileSummary[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [moreLoading, setMoreLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [createForm, setCreateForm] = useState<CreateClientProfileInput | null>(null);
  const [editForm, setEditForm] = useState<UpdateClientProfileInput>({ expectedRevision: 0, name: "", firstName: undefined, lastName: undefined });
  const [contactForm, setContactForm] = useState<ContactForm>({ type: "telefono", value: "", label: "", isPrimary: false });
  const [noteText, setNoteText] = useState("");
  const pageRequest = useRef(0);
  const tabsId = useId();
  const showActivity = can("bookings.read") && params.get("vista") === "turnos";
  const profileHref = selected ? `/clients?ficha=${selected}` : "/clients";
  const refreshProfile = () => setProfileVersion((version) => version + 1);

  useEffect(() => {
    if (!selected) return;
    if (!profilePattern.test(selected)) { setProfileError("La ficha de cliente no existe."); return; }
    const request = new AbortController();
    setProfileError("");
    getClient(selected, request.signal).then(setProfile, () => {
      if (!request.signal.aborted) setProfileError("No se pudo consultar la ficha.");
    });
    return () => request.abort();
  }, [selected, profileVersion]);

  const load = useCallback(async () => {
    const request = ++pageRequest.current;
    setLoading(true);
    setError("");
    try {
      const result = await searchClients(query.trim() || undefined, undefined, 20);
      if (request !== pageRequest.current) return;
      setProfiles(result.items);
      setNextCursor(result.nextCursor);
      setTotal(result.total);
    } catch (err) {
      if (request === pageRequest.current) setError(err instanceof Error ? err.message : "No se pudieron cargar los clientes.");
    } finally {
      if (request === pageRequest.current) setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    if (selected) return;
    const timer = window.setTimeout(load, 250);
    return () => window.clearTimeout(timer);
  }, [load, selected]);

  const loadMore = useCallback(async () => {
    if (!nextCursor || moreLoading) return;
    const request = pageRequest.current;
    setMoreLoading(true);
    try {
      const result = await searchClients(query.trim() || undefined, nextCursor, 20);
      if (request !== pageRequest.current) return;
      setProfiles((prev) => [...prev, ...result.items]);
      setNextCursor(result.nextCursor);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudieron cargar más resultados.");
    } finally {
      setMoreLoading(false);
    }
  }, [nextCursor, moreLoading, query]);

  const openCreate = () => {
    setCreateForm({ name: "", firstName: "", lastName: "", contacts: [] });
  };

  const saveCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!createForm) return;
    setBusy(true);
    setError("");
    try {
      const result = await createClient({ ...createForm, contacts: createForm.contacts?.filter((contact) => contact.value.trim()) });
      setMessage("Cliente creado.");
      setCreateForm(null);
      router.push(`/clients?ficha=${result.clientProfileId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo crear el cliente.");
    } finally {
      setBusy(false);
    }
  };

  const openEdit = () => {
    if (!profile) return;
    setEditForm({ expectedRevision: profile.revision, name: profile.name, firstName: profile.firstName ?? undefined, lastName: profile.lastName ?? undefined });
    setEditing(true);
  };

  const saveEdit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!profile) return;
    setBusy(true);
    setError("");
    try {
      await updateClient(profile.id, editForm);
      setMessage("Ficha actualizada.");
      refreshProfile();
      setEditing(false);
    } catch (err) {
      setError(err instanceof Error && (err as { code?: string }).code === "STALE_REVISION" ? "La ficha cambió en otra sesión. Actualizá antes de guardar." : err instanceof Error ? err.message : "No se pudo guardar la ficha.");
    } finally {
      setBusy(false);
    }
  };

  const addContact = async () => {
    if (!profile) return;
    const input: AddClientContactInput = { type: contactForm.type, value: contactForm.value.trim(), label: contactForm.label.trim() || undefined, isPrimary: contactForm.isPrimary };
    if (!input.value) return;
    setBusy(true);
    setError("");
    try {
      await addClientContact(profile.id, input);
      setMessage("Contacto agregado.");
      setContactForm({ type: "telefono", value: "", label: "", isPrimary: false });
      refreshProfile();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo agregar el contacto.");
    } finally {
      setBusy(false);
    }
  };

  const saveNote = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!profile) return;
    const input: CreateClientNoteInput = { text: noteText.trim() };
    if (!input.text) return;
    setBusy(true);
    setError("");
    try {
      await createClientNote(profile.id, input);
      setNoteText("");
      setMessage("Nota registrada.");
      refreshProfile();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo registrar la nota.");
    } finally {
      setBusy(false);
    }
  };

  if (view === "list") {
    return (
      <div className="content clients-content">
        <header className="page-header">
          <div>
            <Link href="/mas" className="button ghost" aria-label="Volver a Más"><ChevronLeft size={18} /></Link>
            <h1 className="page-title">Clientes</h1>
          </div>
          <div className="inline">
            {can("clients.manage") && <Button onClick={openCreate} disabled={busy}><Plus size={17} />Nuevo cliente</Button>}
          </div>
        </header>
        {error && <ErrorState title="Error de clientes" message={error} />}
        {message && <SuccessState title="Operación registrada" message={message} />}
        {createForm && (
          <section className="stack" style={{ marginTop: "1rem" }}>
            <h3>Nuevo cliente</h3>
            <form className="stack" onSubmit={saveCreate}>
              <Field label="Nombre y apellido" value={createForm.name} onChange={(event) => setCreateForm({ ...createForm, name: event.currentTarget.value })} required />
              <Field label="Contacto principal" value={createForm.contacts?.[0]?.value ?? ""} onChange={(event) => {
                const contacts = createForm.contacts ?? [];
                if (contacts.length === 0) contacts.push({ type: "telefono", value: "", label: "", isPrimary: true });
                contacts[0].value = event.currentTarget.value;
                setCreateForm({ ...createForm, contacts });
              }} />
              <details><summary>Más detalles</summary><Field label="Nombre" value={createForm.firstName ?? ""} onChange={(event) => setCreateForm({ ...createForm, firstName: event.currentTarget.value || undefined })} /><Field label="Apellido" value={createForm.lastName ?? ""} onChange={(event) => setCreateForm({ ...createForm, lastName: event.currentTarget.value || undefined })} /></details>
              <div className="modal-actions">
                <Button type="button" onClick={() => setCreateForm(null)}>Cancelar</Button>
                <Button type="submit" disabled={busy || !createForm.name.trim()}>Crear cliente</Button>
              </div>
            </form>
          </section>
        )}
        <section className="split">
          <div className="directory">
            <div className="directory-tools">
              {/* REV-S03.01 · búsqueda de una línea con lupa y limpieza visible (deuda 250ms + descarte de respuesta vieja en load). */}
              <SearchField label="Buscar cliente" value={query} onChange={setQuery} onClear={() => setQuery("")} placeholder="Nombre o contacto" />
            </div>
            {loading ? <LoadingState label="Cargando clientes…" /> : profiles.length ? (
              <>
                <div className="directory-list">
                  {profiles.map((item) => (
                    <Link
                      key={item.id}
                      className="staff-row"
                      href={`/clients?ficha=${item.id}`}
                      onClick={() => {
                        setError("");
                        setMessage("");
                        setEditing(false);
                      }}
                    >
                      <div>
                        <div className="staff-name">{item.name}</div>
                        <div className="staff-meta">{item.primaryContact ? `${clientContactLabel(item.primaryContact.type as "telefono" | "email" | "whatsapp")}: ${item.primaryContact.value}` : "Sin contacto"}</div>
                      </div>
                      <ChevronRight size={17} aria-hidden="true" />
                    </Link>
                  ))}
                </div>
                {nextCursor && <Button onClick={loadMore} disabled={moreLoading}>Cargar más</Button>}
                <p className="muted">{total} ficha{total !== 1 ? "s" : ""} en este negocio.</p>
              </>
            ) : (
              <EmptyState title="Sin clientes" detail="No hay fichas que coincidan con la búsqueda." action={<Button onClick={openCreate}>Crear el primero</Button>} />
            )}
          </div>
        </section>
      </div>
    );
  }

  if (!profile || profile.id !== selected || profileError) return <div className="content clients-content">
    <Link href="/clients" className="button ghost"><ChevronLeft size={18} aria-hidden="true" />Clientes</Link>
    {profileError ? <ErrorState title="Ficha no disponible" message={profileError} onRetry={refreshProfile} /> : <LoadingState label="Consultando ficha…" />}
  </div>;

  if (view === "detail") {
    return (
      <div className="content clients-content">
        <header className="page-header">
          <div>
            <Link href="/clients" className="button ghost" aria-label="Volver al listado"><ChevronLeft size={18} aria-hidden="true" /></Link>
            <h1 className="page-title">{profile.name}</h1>
          </div>
        </header>
        {error && <ErrorState title="Error de clientes" message={error} />}
        {message && <SuccessState title="Operación registrada" message={message} />}
        <div className="client-context-actions">{can("bookings.create") && <Button onClick={() => setBookingOpen(true)}>Nuevo turno</Button>}{can("clients.manage") && <Button variant="secondary" onClick={openEdit} disabled={busy}>Editar datos</Button>}</div>
        <p>{profile.primaryContact?.value ?? "Sin contacto principal"}</p>
        {bookingOpen && <ModalSurface labelId="client-booking-title" className="reception-booking-dialog yk-sheet" onDismiss={() => setBookingOpen(false)}><span className="sr-only" id="client-booking-title">Nuevo turno para {profile.name}</span><BookingDirect initialClientId={profile.id} initialContact={{ name: profile.name, phone: profile.contacts.find((contact) => ["telefono", "whatsapp"].includes(contact.type))?.value ?? "", email: profile.contacts.find((contact) => contact.type === "email")?.value ?? "" }} onClose={() => setBookingOpen(false)} onCreated={() => { setBookingOpen(false); setMessage("Turno confirmado."); setActivityVersion((version) => version + 1); }} /></ModalSurface>}
        {can("bookings.read") && <SegmentedControl mode="tabs" label="Ficha de cliente" value={showActivity ? "turnos" : "ficha"} options={[
          {value: "ficha", label: "Ficha", panelId: `${tabsId}-ficha`}, {value: "turnos", label: "Turnos", panelId: `${tabsId}-turnos`},
        ]} onValueChange={(value) => router.replace(value === "turnos" ? `${profileHref}&vista=turnos` : profileHref, { scroll: false })} />}
        {can("bookings.read") && <section id={`${tabsId}-turnos`} aria-labelledby={`${tabsId}-turnos-tab`} role="tabpanel" hidden={!showActivity}>
          {showActivity && <ClientAppointments key={`${profile.id}:${activityVersion}`} profileId={profile.id} />}
        </section>}
        <section className="stack" id={`${tabsId}-ficha`} aria-labelledby={can("bookings.read") ? `${tabsId}-ficha-tab` : undefined} role={can("bookings.read") ? "tabpanel" : undefined} hidden={showActivity}>
          <details><summary>Más información de la ficha</summary>
          <Summary items={[{ label: "Nombre comercial", value: profile.name }, { label: "Nombre y apellido", value: clientProfileDisplayName(profile) || "—" }, { label: "Estado", value: profile.lifecycleState === "active" ? "Activo" : "Archivado" }, { label: "Revisión", value: profile.revision }, { label: "Contacto principal", value: profile.primaryContact ? `${clientContactLabel(profile.primaryContact.type as "telefono" | "email" | "whatsapp")}: ${profile.primaryContact.value}` : "Sin contacto" }, { label: "Creada", value: new Date(profile.createdAt).toLocaleDateString() }, { label: "Modificada", value: new Date(profile.updatedAt).toLocaleDateString() }]} />
          </details>
          {can("clients.manage") && <details><summary>Agregar contacto</summary><form className="stack" onSubmit={(event) => { event.preventDefault(); void addContact(); }}><Field label="Tipo"><select value={contactForm.type} onChange={(event) => setContactForm({ ...contactForm, type: event.target.value as ContactForm["type"] })}><option value="telefono">Teléfono</option><option value="whatsapp">WhatsApp</option><option value="email">Correo</option></select></Field><Field label="Contacto" value={contactForm.value} onChange={(event) => setContactForm({ ...contactForm, value: event.target.value })} /><label><input type="checkbox" checked={contactForm.isPrimary} onChange={(event) => setContactForm({ ...contactForm, isPrimary: event.target.checked })} />Contacto principal</label><Button disabled={busy || !contactForm.value.trim()}>Agregar contacto</Button></form></details>}
          {can("clients.notes.manage") && <details><summary>Nota interna</summary><p className="muted">Solo visible para el negocio.</p><form className="stack" onSubmit={saveNote}><Field label="Nota" value={noteText} onChange={(event) => setNoteText(event.target.value)} /><Button disabled={busy || !noteText.trim()}>Guardar nota</Button></form></details>}
          {can("clients.links.read") && <details><summary>Vínculos de cuenta</summary><p className="muted">El contacto comercial no acredita la titularidad de una cuenta.</p><Button variant="ghost" onClick={() => void listClientAccountLinks(profile.id).then((links) => setMessage(links.length ? `${links.length} vínculos registrados.` : "Sin vínculos."), () => setError("No pudimos consultar los vínculos."))}>Consultar vínculos</Button></details>}
        </section>
      </div>
    );
  }

  if (view === "edit" && profile) {
    return (
      <div className="content clients-content">
        <header className="page-header">
          <div>
            <IconButton label="Volver al detalle" onClick={() => setEditing(false)}><ChevronLeft size={18} /></IconButton>
            <h1 className="page-title">Editar cliente</h1>
          </div>
        </header>
        {error && <div className="notice error" role="alert">{error}</div>}
        <form className="stack" onSubmit={saveEdit}>
          <Field label="Nombre comercial" value={editForm.name ?? ""} onChange={(event) => setEditForm({ ...editForm, name: event.currentTarget.value })} required />
          <Field label="Nombre" value={editForm.firstName ?? ""} onChange={(event) => setEditForm({ ...editForm, firstName: event.currentTarget.value || undefined })} />
          <Field label="Apellido" value={editForm.lastName ?? ""} onChange={(event) => setEditForm({ ...editForm, lastName: event.currentTarget.value || undefined })} />
          <p className="muted">Los contactos se editan desde el detalle de la ficha.</p>
          <div className="modal-actions">
            <Button type="button" onClick={() => setEditing(false)} className="ghost">Cancelar</Button>
            <Button type="submit" disabled={busy || !(editForm.name ?? "").trim()}>Guardar cambios</Button>
          </div>
        </form>
      </div>
    );
  }

  return <div className="content"><EmptyState title="Sin acceso" detail="No se pudo cargar la sección de Clientes." /></div>;
}

function ClientAppointments({profileId}: {profileId: string}) {
  const [items, setItems] = useState<AgendaItem[]>();
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async (next?: string, signal?: AbortSignal) => {
    setLoading(true);
    setError("");
    try {
      const result = await listAgenda({ clientProfileId: profileId, cursor: next, limit: 30 }, signal);
      if (signal?.aborted) return;
      setItems((current) => next ? [...(current ?? []), ...result.items] : result.items);
      setCursor(result.nextCursor);
    } catch {
      if (!signal?.aborted) setError("No se pudieron consultar los turnos de esta ficha.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [profileId]);

  useEffect(() => {
    const request = new AbortController();
    void load(undefined, request.signal);
    return () => request.abort();
  }, [load]);

  return <div className="client-appointments">
    {error && <ErrorState title="Turnos sin cargar" message={error} onRetry={() => void load(cursor ?? undefined)} />}
    {!items && !error && <LoadingState label="Cargando turnos…" />}
    {items?.length === 0 && <EmptyState title="Sin turnos en esta ficha" detail="Los turnos vinculados a esta ficha aparecerán acá." />}
    {Boolean(items?.length) && <ul className="client-appointments-list">{items?.map((item) => {
      const state = reservationState(item);
      const stamp = new Intl.DateTimeFormat("es-AR", { dateStyle: "medium", timeStyle: "short", timeZone: item.businessTimezone });
      const query = new URLSearchParams({ from: item.localDate, to: item.localDate, reservation: item.id, returnTo: `/clients?ficha=${profileId}&vista=turnos` });
      return <li key={item.id}><Link href={`/agenda?${query}`}>
        <span><strong>{item.serviceNames.join(" · ") || "Turno"}</strong><time dateTime={item.startsAt}>{stamp.format(new Date(item.startsAt))}</time></span>
        <StatusPill tone={state.tone}>{state.label}</StatusPill><ChevronRight size={16} aria-hidden="true" />
      </Link></li>;
    })}</ul>}
    {cursor && <Button type="button" variant="ghost" loading={loading} onClick={() => void load(cursor)}>Ver más turnos</Button>}
  </div>;
}
