"use client";

import { ArrowLeft, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { BookingReview, BookingTicket, Button, ErrorState, Field, LoadingState, RecoveryState, SegmentedControl, UnknownState } from "@youngkingz/ui";
import { QuantityStepper } from "@youngkingz/ui/interaction";
import { useStaffAccess } from "@/components/AppShell";
import { api, ApiError } from "@/lib/api/client";
import { createAgendaReservation, listAgendaProfessionals } from "@/features/agenda/api";
import { getServices } from "@/features/catalog/api";
import { getMyServices } from "@/features/staff-services/api";
import { getClient, searchClients, type ClientProfileSummary } from "@/features/clients/api";
import { loadInventory } from "@/features/inventory/api";
import { publicStore, formatPrice, localClock, type PublicService, type PublicProfessional, type Slot, type BookingWindow } from "@/features/public-store/api";
import { BookingAvailability, BookingChoice } from "./BookingControls";
import "./booking-direct.css";

type Contact = { name: string; phone: string; email: string };
type Draft = { serviceIds: string[]; products: Record<string, number>; professional: string; date: string; slot: Slot | null; timezone: string; contact: Contact; clientProfileId?: string; reason: string };
type Editor = "service" | "products" | "professional" | "time" | "client";
type Attempt = { id: string; draft: Draft };
type BookingProduct = { sku: string; name: string; priceMinor: number };
/** TP20 · Modalidades del ticket compartido: reserva programada vs atención inmediata. */
type BookingMode = "SCHEDULE" | "ATTEND_NOW";

export function BookingDirect({ onCreated, onClose, initialDate = "", initialProfessional = "", initialContact, initialClientId }: {
  onCreated?: (reservationId: string) => void; onClose?: () => void;
  initialDate?: string; initialProfessional?: string; initialContact?: Partial<Contact>; initialClientId?: string;
}) {
  const access = useStaffAccess();
  const router = useRouter();
  const businessId = access?.context.businessId ?? "";
  const role = access?.context.role;
  const capabilities = access?.context.capabilities ?? [];
  const canSchedule = capabilities.includes("bookings.create");
  const canAttend = capabilities.includes("attendance.register");
  const availableModes: BookingMode[] = [...(canSchedule ? ["SCHEDULE" as const] : []), ...(canAttend ? ["ATTEND_NOW" as const] : [])];
  const startWithClient = role === "RECEPTIONIST" && !initialContact?.name;
  const scope = `${businessId}:${access?.context.roleAssignmentId ?? ""}`;
  const storageKey = `ykz-assisted-booking:${scope}:${initialClientId ?? (initialDate || "general")}:${initialProfessional || "ANY"}`;
  const [draft, setDraft] = useState<Draft>(() => ({ serviceIds: [], products: {}, professional: initialProfessional || "ANY", date: initialDate,
    slot: null, timezone: "UTC", contact: { name: "", phone: "", email: "", ...initialContact }, clientProfileId: initialClientId, reason: "" }));
  // TP20 · REV-O08.02/04: modalidad derivada de capabilities reales (nunca del body),
  // con sub-borrador por modo para conservar datos incompatibles al cambiar.
  const [mode, setMode] = useState<BookingMode>(() => canSchedule ? "SCHEDULE" : "ATTEND_NOW");
  const modeDrafts = useRef(new Map<BookingMode, { date: string; slot: Slot | null; timezone: string }>());
  const [catalog, setCatalog] = useState<{ services: PublicService[]; professionals: PublicProfessional[]; window?: BookingWindow | null }>();
  const [products, setProducts] = useState<BookingProduct[]>([]);
  const [productError, setProductError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [retry, setRetry] = useState(0);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [search, setSearch] = useState("");
  const [clients, setClients] = useState<ClientProfileSummary[]>([]);
  const [clientError, setClientError] = useState("");
  const [clientLoading, setClientLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [uncertain, setUncertain] = useState(false);
  const [notReceived, setNotReceived] = useState(false);
  const [restored, setRestored] = useState(false);
  const pending = useRef(false);
  const attempt = useRef<Attempt | null>(null);
  const backup = useRef<Draft | null>(null);
  const returnAfterService = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoadError("");
    const canReadCatalog = capabilities.includes("catalog.read");
    const canReadTeam = capabilities.includes("schedules.read");
    const loadServices = async () => {
      const items = [];
      let cursor: string | null = null;
      do {
        const response = await getServices(`lifecycle=ACTIVE&limit=100${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`, controller.signal);
        items.push(...response.items);
        cursor = response.nextCursor;
      } while (cursor && !controller.signal.aborted);
      return items.filter((item) => item.currentTerms && item.category?.lifecycle === "ACTIVE").map((item) => ({
        id: item.id, name: item.name, priceMinor: item.currentTerms!.money.amountMinor, durationMinutes: item.currentTerms!.durationMinutes, conditions: item.currentTerms!.conditions ?? null,
      }));
    };
    // Staff con catálogo global ve servicios vigentes; el profesional sin
    // catalog.read usa sus propios servicios asignados (REV-B01.04).
    const ownServices = canReadCatalog ? Promise.resolve(null) : (async () => {
      try { return (await getMyServices(controller.signal)).services.filter((service) => service.assigned && service.lifecycle === "ACTIVE"); }
      catch { return null; }
    })();
    void Promise.all([
      canReadCatalog ? loadServices() : Promise.resolve([] as PublicService[]),
      canReadTeam ? listAgendaProfessionals() : Promise.resolve([] as Awaited<ReturnType<typeof listAgendaProfessionals>>),
      publicStore.services(businessId, controller.signal).catch(() => null),
      ownServices,
    ]).then(
      ([staffServices, professionals, published, own]) => {
        if (controller.signal.aborted) return;
        const ownMapped: PublicService[] = (own ?? []).map((service) => {
          const publicEntry = published?.services.find((entry) => entry.id === service.id);
          return { id: service.id, name: service.name, priceMinor: publicEntry?.priceMinor ?? 0, durationMinutes: publicEntry?.durationMinutes ?? 30, conditions: publicEntry?.conditions ?? null };
        });
        const services = [...staffServices, ...ownMapped.filter((entry) => !staffServices.some((staff) => staff.id === entry.id))];
        const team = professionals.length
          ? professionals.map((person) => ({ id: person.staffMemberId, name: person.displayName }))
          : access?.context.staffMemberId ? [{ id: access.context.staffMemberId, name: "Vos" }] : [];
        setCatalog({ services, professionals: team, window: published?.bookingWindow });
      },
      () => { if (!controller.signal.aborted) setLoadError("No pudimos cargar los servicios y profesionales."); },
    );
    return () => controller.abort();
  }, [businessId, retry, capabilities, access?.context.staffMemberId]);

  useEffect(() => {
    if (editor !== "products" || products.length) return;
    let active = true;
    setProductError("");
    void loadInventory().then((snapshot) => {
      if (!active) return;
      setProducts(snapshot.items.filter((item) => item.active && item.use !== "INTERNAL" && item.priceMinor !== null)
        .map((item) => ({ sku: item.sku, name: item.name, priceMinor: item.priceMinor! })));
    }, () => { if (active) setProductError("No pudimos consultar los productos. Podés seguir sin ellos."); });
    return () => { active = false; };
  }, [editor, products.length]);

  useEffect(() => {
    let openClient = startWithClient;
    try {
      const saved = sessionStorage.getItem(storageKey);
      if (saved) {
        const recovered = JSON.parse(saved) as Attempt;
        if (recovered.id && recovered.draft?.contact) {
          // Un intento guardado antes de Productos no trae ese campo. Se
          // normaliza para recuperar la reserva sin cambiar identidad ni payload.
          const normalised = { ...recovered, draft: { ...recovered.draft, products: recovered.draft.products ?? {} } };
          attempt.current = normalised;
          setDraft(normalised.draft);
          setUncertain(true);
          openClient = false;
        }
      } else {
        const draftPayload = sessionStorage.getItem(`${storageKey}:draft`);
        if (draftPayload) {
          const savedDraft = JSON.parse(draftPayload) as Draft;
          if (savedDraft.contact && Array.isArray(savedDraft.serviceIds)) {
            setDraft({ ...savedDraft, products: savedDraft.products ?? {} });
            openClient = openClient && !(savedDraft.contact.name.trim() && savedDraft.contact.phone.trim());
          }
        }
      }
    } catch { setError("No pudimos recuperar el borrador. Verificá la agenda antes de confirmar otro turno."); setUncertain(true); openClient = false; }
    if (openClient) setEditor("client");
    setRestored(true);
  }, [storageKey, startWithClient]);

  useEffect(() => {
    if (!restored) return;
    try { sessionStorage.setItem(`${storageKey}:draft`, JSON.stringify(draft)); }
    catch { /* El borrador permanece en memoria; confirmar exige guardar el intento. */ }
  }, [draft, restored, storageKey]);

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [editor]);

  useEffect(() => {
    if (editor !== "client" || !access?.context.capabilities.includes("clients.read")) return;
    const controller = new AbortController();
    setClientLoading(true);
    setClientError("");
    void searchClients(search, undefined, 20, controller.signal).then(
      (result) => { if (!controller.signal.aborted) { setClients(result.items); setClientLoading(false); } },
      () => { if (!controller.signal.aborted) { setClientError("No pudimos buscar las fichas. Podés ingresar el contacto sin vincular una cuenta."); setClientLoading(false); } },
    );
    return () => controller.abort();
  }, [editor, search, access]);

  const selected = catalog?.services.filter((item) => draft.serviceIds.includes(item.id)) ?? [];
  const professional = catalog?.professionals.find((item) => item.id === draft.professional);
  const eligible = catalog?.professionals.filter((person) => !person.serviceIds || draft.serviceIds.every((id) => person.serviceIds!.includes(id))) ?? [];
  const total = selected.reduce((sum, service) => sum + service.priceMinor, 0);
  // En "Atender ahora" el profesional se resuelve en servidor: el Barbero sólo puede ser él mismo.
  const attendanceProfessional = role === "BARBER" ? access?.context.staffMemberId ?? "" : draft.professional === "ANY" ? "" : draft.professional;
  const contactComplete = Boolean(draft.contact.name.trim() && draft.contact.phone.trim());
  const servicesComplete = selected.length > 0 && selected.length === draft.serviceIds.length;
  const complete = mode === "SCHEDULE"
    ? servicesComplete && Boolean(draft.slot) && contactComplete && (draft.professional === "ANY" || eligible.some((item) => item.id === draft.professional))
    : servicesComplete && contactComplete && Boolean(attendanceProfessional);
  const clock = draft.slot ? localClock(draft.slot.start, draft.timezone) : "Elegir horario";
  const dateLabel = draft.date ? new Intl.DateTimeFormat("es-AR", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${draft.date}T12:00:00Z`)) : "Elegir fecha";

  function changeMode(next: BookingMode) {
    if (next === mode) return;
    // Guardar la rama actual y restaurar la otra: datos comunes (cliente, servicios,
    // productos, nota) se conservan; los incompatibles (fecha/slot) no se pierden.
    modeDrafts.current.set(mode, { date: draft.date, slot: draft.slot, timezone: draft.timezone });
    const restored = modeDrafts.current.get(next);
    setDraft((value) => ({ ...value, date: restored?.date ?? "", slot: restored?.slot ?? null, timezone: restored?.timezone ?? value.timezone }));
    setMode(next);
    setError("");
    setEditor(null);
  }

  /**
   * TP20 · REV-O08.05: Atender ahora abre el editor REAL de walk-in; no crea
   * reserva ni finaliza. El borrador viaja por sessionStorage aislado por
   * contexto (nunca nombre, teléfono o notas en la URL): la URL sólo lleva
   * una clave opaca de un solo uso.
   */
  function startAttendance() {
    if (!complete || pending.current) return;
    const key = `ykz-attendance-intake:${scope}:${crypto.randomUUID()}`;
    try {
      sessionStorage.setItem(key, JSON.stringify({
        name: draft.contact.name.trim(), phone: draft.contact.phone.trim(),
        serviceNames: selected.map((item) => item.name), note: draft.reason.trim(),
        professional: attendanceProfessional,
      }));
    } catch {
      setError("No pudimos preparar la atención en este navegador. Volvé a intentar.");
      return;
    }
    // Los servicios se confirman en el editor de atención (catálogo real por rol).
    router.push(`/attendance?walkIn=1&intake=${encodeURIComponent(key)}`);
  }

  function edit(next: Editor) { backup.current = draft; setEditor(next); setError(""); }
  function returnToReview(cancel = false) {
    if (cancel && backup.current) setDraft(backup.current);
    if (!cancel && returnAfterService.current) { returnAfterService.current = false; setEditor("time"); return; }
    returnAfterService.current = false;
    backup.current = null;
    setEditor(null);
  }
  function persist(value: Attempt | null) {
    if (value) sessionStorage.setItem(storageKey, JSON.stringify(value));
    else sessionStorage.removeItem(storageKey);
  }
  function finish(reservationId: string) {
    persist(null);
    try { sessionStorage.removeItem(`${storageKey}:draft`); } catch { /* No reenviar: la confirmación ya es conocida. */ }
    // Intención de productos del turno: NO es venta ni compromiso de stock.
    // La Caja la ofrece como borrador al preparar la venta de esa atención.
    try {
      const intent = Object.entries(draft.products).filter(([, quantity]) => quantity > 0).map(([sku, quantity]) => {
        const product = products.find((item) => item.sku === sku);
        return { sku, name: product?.name ?? sku, quantity, unitPriceMinor: product?.priceMinor ?? 0 };
      });
      if (intent.length) sessionStorage.setItem(`ykz-booking-products:${businessId}:${reservationId}`, JSON.stringify(intent));
    } catch { /* La reserva ya fue confirmada; el borrador es complementario. */ }
    attempt.current = null;
    setUncertain(false);
    onCreated?.(reservationId);
  }
  function requestBody(value: Draft) {
    return { serviceIds: value.serviceIds, localDate: value.date, visibleStart: value.slot ? localClock(value.slot.start, value.timezone) : "",
      professionalPreference: value.professional === "ANY" ? { type: "ANY" as const } : { type: "SPECIFIC" as const, staffMemberId: value.professional },
      contact: { name: value.contact.name.trim(), phone: value.contact.phone.trim(), email: value.contact.email.trim() || undefined },
      clientProfileId: value.clientProfileId, reason: value.reason.trim() || undefined };
  }
  async function confirm() {
    if (!complete || pending.current || uncertain) return;
    pending.current = true;
    setBusy(true); setError("");
    const current = attempt.current = { id: crypto.randomUUID(), draft };
    try {
      // Si no podemos conservar el intento, no enviar una operación irrecuperable.
      persist(current);
      const result = await createAgendaReservation(requestBody(draft), current.id);
      finish(result.reservationId);
    } catch (cause) {
      const definitive = cause instanceof ApiError && cause.status < 500;
      if (definitive) { persist(null); attempt.current = null; }
      else setUncertain(true);
      setError(definitive ? (cause.code === "SLOT_CONFLICT" ? "Ese horario acaba de ocuparse. Cambialo sin perder el resto del turno." : cause.message)
        : "No pudimos comprobar la confirmación. Consultá el resultado antes de reservar nuevamente.");
    } finally { pending.current = false; setBusy(false); }
  }
  async function recover() {
    if (!attempt.current || pending.current) return;
    pending.current = true; setBusy(true); setError("");
    try {
      const result = await api<{ status: string; responseBody?: { reservationId?: string } }>(`/v1/operations/${attempt.current.id}`);
      if (result.status === "SUCCEEDED" && result.responseBody?.reservationId) finish(result.responseBody.reservationId);
      else if (result.status === "FAILED") { persist(null); attempt.current = null; setUncertain(false); setError("El intento no se completó. Revisá el turno antes de confirmar de nuevo."); }
      else setError("El intento sigue pendiente. No se envió una segunda reserva.");
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 404) { setNotReceived(true); setError("El servidor no encuentra el intento. Podés reenviar exactamente el mismo intento, sin crear una segunda identidad."); }
      else setError("Todavía no pudimos comprobar el intento. Verificá la agenda antes de reservar de nuevo.");
    }
    finally { pending.current = false; setBusy(false); }
  }
  async function replayOriginal() {
    const original = attempt.current;
    if (!notReceived || !original || pending.current) return;
    pending.current = true; setBusy(true); setError("");
    try {
      const result = await createAgendaReservation(requestBody(original.draft), original.id);
      finish(result.reservationId);
    } catch (cause) {
      if (cause instanceof ApiError && cause.status < 500) { persist(null); attempt.current = null; setUncertain(false); setNotReceived(false); setError(cause.message); }
      else setError("El resultado sigue sin comprobarse. Conservamos el intento original.");
    } finally { pending.current = false; setBusy(false); }
  }

  return <section className="booking-direct" aria-label="Nuevo turno">
    <header className="booking-direct-header">
      {editor && backup.current ? <button type="button" className="store-icon" aria-label="Cancelar edición" onClick={() => returnToReview(true)}><ArrowLeft size={20} /></button> : null}
      <h2 ref={heading} tabIndex={-1}>{editor ? ({ service: "Servicios", products: "Productos", professional: "Profesional", time: "Fecha y horario", client: "Cliente" })[editor] : "Nuevo turno"}</h2>
      {(!editor || !backup.current) && onClose && <button type="button" className="store-icon" aria-label="Cerrar nuevo turno" disabled={busy} onClick={onClose}><X size={20} /></button>}
    </header>
    {
      loadError
        ? <ErrorState title="No se pudieron cargar los servicios" message={loadError} onRetry={() => setRetry((value) => value + 1)} />
        : !catalog
          ? <LoadingState label="Cargando servicios y profesionales…" />
          : editor === "service"
            ? (
              <div className="booking-choices">
                {catalog.services.length === 0 && <p>No hay servicios publicados.</p>}
                {catalog.services.map((item) => <BookingChoice key={item.id} label={item.name} detail={`${item.durationMinutes} min`} end={formatPrice(item.priceMinor)}
                  selected={draft.serviceIds.includes(item.id)} onSelect={() => setDraft((value) => ({ ...value, slot: null,
                    serviceIds: value.serviceIds.includes(item.id) ? value.serviceIds.filter((id) => id !== item.id) : [...value.serviceIds, item.id] }))} />)}
              </div>
            )
            : editor === "products"
              ? (
                <div className="booking-direct-products">
                  {productError && <ErrorState title="No se pudieron cargar los productos" message={productError} />}
                  {!products.length && !productError && <LoadingState label="Consultando productos…" />}
                  {products.map((item) => <div className="booking-product-row" key={item.sku}>
                    <span><strong>{item.name}</strong><small>{formatPrice(item.priceMinor)}</small></span>
                    <QuantityStepper label={item.name} value={draft.products[item.sku] ?? 0} onChange={(value) => setDraft((current) => ({ ...current, products: { ...current.products, [item.sku]: value } }))} />
                  </div>)}
                  <p className="muted">Es una intención para la visita. No crea venta, cobro ni reserva de stock. En esta sesión, la Caja la propone como borrador; al cerrar la pestaña debés revisarla igualmente.</p>
                </div>
              )
              : editor === "professional"
                ? role === "BARBER" && mode === "ATTEND_NOW"
                  ? <p className="muted">La atención se registra a tu nombre; no podés elegir otro profesional.</p>
                  : (
                  <div className="booking-choices">
                    {mode === "SCHEDULE" && <BookingChoice label="Cualquier profesional" detail="Se asigna al confirmar" selected={draft.professional === "ANY"} onSelect={() => setDraft((value) => ({ ...value, professional: "ANY", slot: null }))} />}
                    {eligible.map((item) => <BookingChoice key={item.id} label={item.name} selected={draft.professional === item.id} onSelect={() => setDraft((value) => ({ ...value, professional: item.id, slot: null }))} />)}
                  </div>
                )
                : editor === "time"
                  ? draft.serviceIds.length
                    ? <BookingAvailability authority="staff" businessId={businessId} draft={draft} bookingWindow={catalog.window ?? undefined}
                      onDate={(date) => setDraft((value) => ({ ...value, date, slot: null }))} onSlot={(slot, timezone) => setDraft((value) => ({ ...value, slot, timezone }))} />
                    : <div><p>Elegí un servicio para consultar horarios.</p><Button onClick={() => { returnAfterService.current = true; setEditor("service"); }}>Elegir servicio</Button></div>
                  : editor === "client"
                    ? (
                      <div className="booking-direct-client">
                        {access?.context.capabilities.includes("clients.read") && <><Field label="Buscar cliente" type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
                          {clientLoading && <LoadingState label="Buscando clientes…" />}{clientError && <ErrorState title="No se pudieron buscar las fichas" message={clientError} />}
                          {clients.map((item) => <BookingChoice key={item.id} label={item.name} detail={item.primaryContact?.value} selected={item.id === draft.clientProfileId} disabled={clientLoading} onSelect={() => {
                            setClientLoading(true); setClientError("");
                            void getClient(item.id).then((profile) => {
                              const phone = profile.contacts.find((contact) => ["telefono", "whatsapp"].includes(contact.type));
                              const email = profile.contacts.find((contact) => contact.type === "email");
                              setDraft((value) => ({ ...value, clientProfileId: profile.id, contact: { name: profile.name, phone: phone?.value ?? "", email: email?.value ?? "" } }));
                            }, () => setClientError("No pudimos recuperar la ficha. Podés ingresar los datos de contacto.")).finally(() => setClientLoading(false));
                          }} />)}</>}
                        {draft.clientProfileId && <Button type="button" variant="ghost" onClick={() => setDraft((value) => ({ ...value, clientProfileId: undefined }))}>Desvincular ficha</Button>}
                        <Field label="Nombre y apellido" value={draft.contact.name} onChange={(event) => setDraft((value) => ({ ...value, clientProfileId: undefined, contact: { ...value.contact, name: event.target.value } }))} />
                        <Field label="Celular" type="tel" value={draft.contact.phone} onChange={(event) => setDraft((value) => ({ ...value, contact: { ...value.contact, phone: event.target.value } }))} />
                        <details><summary>Más detalles</summary><Field label="Correo electrónico" type="email" value={draft.contact.email} onChange={(event) => setDraft((value) => ({ ...value, contact: { ...value.contact, email: event.target.value } }))} />
                          <Field label="Nota del turno" value={draft.reason} onChange={(event) => setDraft((value) => ({ ...value, reason: event.target.value }))} /></details>
                      </div>
                    )
                    : (
                      <div>
                        {availableModes.length > 1 && <SegmentedControl mode="tabs" label="Modalidad del turno" value={mode}
                          onValueChange={(value) => changeMode(value as BookingMode)}
                          options={[{ value: "SCHEDULE", label: "Programar", panelId: "booking-mode-schedule" }, { value: "ATTEND_NOW", label: "Atender ahora", panelId: "booking-mode-now" }]} />}
                        <BookingTicket customer={draft.contact.name || "Cliente"} service={selected.map((item) => item.name).join(" · ") || "Elegir servicio"}
                          professional={mode === "ATTEND_NOW" ? (role === "BARBER" ? "Vos" : professional?.name ?? "Elegir profesional") : professional?.name ?? "Cualquier profesional"}
                          date={mode === "SCHEDULE" ? dateLabel : "Ahora"} time={mode === "SCHEDULE" ? clock : "Atención inmediata"}
                          status={draft.serviceIds.length > 0 ? "Borrador" : "Sin servicios"} amount={selected.length ? formatPrice(total) : undefined} />
                        <BookingReview items={[
                          { label: "Servicios", value: selected.map((item) => item.name).join(" · ") || "Elegir servicio" },
                          { label: "Profesional", value: mode === "ATTEND_NOW" ? (role === "BARBER" ? "Vos" : professional?.name ?? "Elegir profesional") : professional?.name ?? "Cualquier profesional" },
                          ...(mode === "SCHEDULE" ? [{ label: "Fecha y horario", value: `${dateLabel} ${clock}` }] : []),
                          { label: "Productos (intención)", value: Object.entries(draft.products).filter(([, quantity]) => quantity > 0).map(([sku, quantity]) => `${quantity} × ${products.find((item) => item.sku === sku)?.name ?? sku}`).join(" · ") || "Sin productos" },
                          { label: "Cliente", value: draft.contact.name ? `${draft.contact.name}${draft.contact.phone ? ` · ${draft.contact.phone}` : ""}` : "Elegir cliente o ingresar contacto" },
                        ]} onEdit={(label) => {
                          if (label === "Servicios") edit("service");
                          else if (label === "Profesional") edit("professional");
                          else if (label === "Fecha y horario") edit("time");
                          else if (label === "Cliente") edit("client");
                          else if (label === "Productos (intención)") edit("products");
                        }} />
                        <p className="muted">{mode === "SCHEDULE"
                          ? "Se paga en el local. El precio y la disponibilidad se verifican al confirmar."
                          : "Se abre el editor de atención real. La finalización es un paso explícito y separado; no se crea una reserva."}</p>
                      </div>
                    )
    }
    {error && <ErrorState title="Error de reserva" message={error} />}
    <footer className="booking-direct-footer">
      {editor ? <Button disabled={editor === "client" && (clientLoading || !draft.contact.name.trim() || !draft.contact.phone.trim())} onClick={() => returnToReview()}>{editor === "client" && !backup.current ? "Revisar turno" : "Aplicar cambios"}</Button>
        : (uncertain ? (
          <div>
            <UnknownState title="Resultado de reserva incierto" message="Consultá el intento antes de reservar nuevamente para evitar duplicados." onCheck={() => void recover()} />
            {notReceived && <RecoveryState title="Intento no encontrado en el servidor" message="Podés reenviar exactamente el mismo intento, sin crear una segunda identidad." onRecover={() => void replayOriginal()} />}
          </div>
        ) : mode === "ATTEND_NOW"
          ? <Button disabled={!complete || !catalog} onClick={startAttendance}>Atender ahora</Button>
          : <Button disabled={!complete || !catalog} loading={busy} onClick={() => void confirm()}>Confirmar turno</Button>)}
    </footer>
  </section>;
}
