"use client";

import Link from "next/link";
import { ArrowLeft, Check, ChevronLeft, ChevronRight, Clock3, CalendarCheck, Scissors, UserRound } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Button, EmptyState, Field } from "@youngkingz/ui";
import { QuantityStepper } from "@youngkingz/ui/interaction";
import { ApiError } from "@/lib/api/client";
import { createClient } from "@/lib/supabase/client";
import { clientApi } from "@/features/client-auth/api";
import { ordersApi, type PublicProduct } from "@/features/orders/api";
import "./client-store.css";
import {
  businessHref, formatPrice, localClock, publicStore, type BookingWindow, type GuestOperation, type Preference,
  type PublicProfessional, type PublicService, type Quote, type Slot,
} from "./api";

type Step = "service" | "professional" | "time" | "products" | "review" | "result";
const steps = ["service", "professional", "time", "products", "review", "result"] as const;
const bookingStepCount = steps.length - 1;
const titles: Record<Step, string> = {
  service: "Elegí los servicios",
  professional: "Elegí un profesional",
  time: "Fecha y horario",
  products: "Productos para tu visita",
  review: "Revisá tu reserva",
  result: "Reserva confirmada",
};
type Draft = {
  serviceIds: string[];
  professional: string;
  date: string;
  slot: Slot | null;
  timezone: string;
  quantities: Record<string, number>;
};
type Identity = "loading" | "guest" | "client" | "client-mfa" | "restricted" | "error";
type Result = { reservationId: string; guest: boolean; token?: string };
type BookingData = { services: PublicService[]; professionals: PublicProfessional[] };
type Recovery = { draft: Draft; expires: number } & (
  { guest: GuestOperation; reservationId?: string } |
  { client: string; userId: string; quote: Quote }
);

const preference = (professional: string): Preference =>
  professional === "ANY" ? { type: "ANY" } : { type: "SPECIFIC", staffMemberId: professional };
const errorMessage = (error: unknown, fallback: string) => error instanceof Error ? error.message : fallback;

export function BookingFlow({ businessId, serviceId, professionalId, resume, services, professionals, bookingWindow }: {
  businessId: string; serviceId?: string; professionalId?: string; resume?: boolean; bookingWindow?: BookingWindow | null;
} & BookingData) {
  const [step, setStep] = useState<Step>("service");
  const [direction, setDirection] = useState("forward");
  const [mounted, setMounted] = useState(false);
  const [draft, setDraft] = useState<Draft>(() => ({
    serviceIds: services.some((service) => service.id === serviceId) ? [serviceId!] : [],
    professional: professionals.some((item) => item.id === professionalId) ? professionalId! : "ANY",
    date: "", slot: null, timezone: bookingWindow?.timezone ?? "UTC", quantities: {},
  }));
  const original = useRef<Draft | null>(null);
  const [editing, setEditing] = useState(false);
  const [identity, setIdentity] = useState<Identity>("loading");
  const [products, setProducts] = useState<PublicProduct[] | null>(null);
  const [productError, setProductError] = useState(false);
  const [contact, setContact] = useState({ name: "", phone: "", email: "" });
  const [quote, setQuote] = useState<Quote>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result>();
  const [unknown, setUnknown] = useState(false);
  const [assisted, setAssisted] = useState(false);
  const [showToken, setShowToken] = useState(false);
  const [status, setStatus] = useState("");
  const pending = useRef(false);
  const guestOperation = useRef<GuestOperation | null>(null);
  const clientOperation = useRef<string | null>(null);
  const actorId = useRef<string | null>(null);
  const header = useRef<HTMLHeadingElement>(null);
  const stage = useRef<HTMLElement>(null);
  const didNavigate = useRef(false);
  const reviewReturn = useRef<{ row: Step; scroll: number } | null>(null);
  const resumeKey = `ykz-c02-booking-resume:${businessId}`;
  const recoveryKey = `ykz-c02-booking-pending:${businessId}`;

  function saveRecovery(recovery: Recovery | null) {
    try {
      if (recovery) sessionStorage.setItem(recoveryKey, JSON.stringify(recovery));
      else sessionStorage.removeItem(recoveryKey);
    } catch {
      // The current tab can still reconcile through the live operation.
    }
  }

  useEffect(() => {
    if (identity !== "guest" && identity !== "client") return;
    try {
      const payload = sessionStorage.getItem(recoveryKey);
      if (!payload) return;
      const recovery = JSON.parse(payload) as Recovery;
      if (recovery.expires < Date.now()) {
        sessionStorage.removeItem(recoveryKey);
        return;
      }
      if (identity === "guest" && "guest" in recovery) {
        guestOperation.current = recovery.guest;
        if (recovery.reservationId) {
          setResult({ reservationId: recovery.reservationId, guest: true });
          setDraft(recovery.draft);
          setStep("result");
          return;
        }
      } else if (identity === "client" && "client" in recovery && recovery.userId === actorId.current) {
        clientOperation.current = recovery.client;
        setQuote(recovery.quote);
      } else return;
      setDraft(recovery.draft);
      setUnknown(true);
      setError("Hay una confirmación pendiente. Comprobá su resultado antes de hacer otra reserva.");
      setStep("review");
    } catch {
      // Invalid saved operations cannot be used for reconciliation.
    }
  }, [identity, recoveryKey]);

  useEffect(() => {
    if (!resume) return;
    try {
      const payload = sessionStorage.getItem(resumeKey);
      if (!payload) return;
      sessionStorage.removeItem(resumeKey);
      const { saved, expires } = JSON.parse(payload) as { saved: Draft; expires: number };
      if (expires < Date.now() || !saved.slot ||
        !saved.serviceIds.length || !saved.serviceIds.every((id) => services.some((service) => service.id === id))) return;
      setDraft(saved);
      setStep("review");
    } catch {
      // The booking flow can start fresh when browser storage is unavailable.
    }
  }, [resume, resumeKey, services]);

  useEffect(() => {
    setMounted(true);
    let active = true;
    async function identify() {
      try {
        const { data, error } = await createClient().auth.getSession();
        if (error || !data.session) return error ? "error" : "guest";
        actorId.current = data.session.user.id;
        const info = await clientApi.status();
        if (info.status === "ACTIVE") return info.aal === "aal2" ? "client" : "client-mfa";
        if (info.status === "RESTRICTED") return "restricted";
        return "guest";
      } catch (error) {
        return error instanceof ApiError && error.status === 401 ? "guest" : "error";
      }
    }
    void identify().then((result) => { if (active) setIdentity(result); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if ((step !== "products" && !(step === "review" && (resume || unknown))) || products || productError) return;
    let active = true;
    void ordersApi.publicCatalog(businessId).then(
      (response) => { if (active) setProducts(response.data.items); },
      () => { if (active) setProductError(true); },
    );
    return () => { active = false; };
  }, [businessId, step, products, productError, resume, unknown]);

  useLayoutEffect(() => {
    if (!didNavigate.current) return;
    didNavigate.current = false;
    const previous = step === "review" ? reviewReturn.current : null;
    if (step === "review") reviewReturn.current = null;
    const focus = previous && stage.current?.querySelector<HTMLButtonElement>(`[data-review-step="${previous.row}"]`);
    window.scrollTo({ top: previous?.scroll ?? 0, behavior: "instant" });
    (focus || header.current)?.focus({ preventScroll: true });
  }, [step]);

  const selected = services.filter((service) => draft.serviceIds.includes(service.id));
  const eligible = professionals.filter((person) => !person.serviceIds || draft.serviceIds.every((id) => person.serviceIds!.includes(id)));
  const validProfessional = draft.professional === "ANY" || eligible.some((person) => person.id === draft.professional);
  const selectedProducts = products?.filter((product) => (draft.quantities[product.sku] ?? 0) > 0) ?? [];
  const professional = professionals.find((item) => item.id === draft.professional);
  const slotLabel = draft.slot ? localClock(draft.slot.start, draft.timezone) : "";
  const visitDate = draft.date && new Intl.DateTimeFormat("es-AR", {
    dateStyle: "long", timeZone: "UTC",
  }).format(new Date(`${draft.date}T12:00:00Z`));

  function go(next: Step) {
    didNavigate.current = true;
    setDirection(steps.indexOf(next) < steps.indexOf(step) ? "back" : "forward");
    setError("");
    setStep(next);
  }

  function cancelEdit() {
    if (original.current) setDraft(original.current);
    original.current = null;
    setEditing(false);
    go("review");
  }

  function back() {
    if (editing) return cancelEdit();
    const previous = steps[steps.indexOf(step) - 1];
    if (previous) go(previous);
  }

  function edit(next: Step) {
    original.current = draft;
    reviewReturn.current = { row: next, scroll: window.scrollY };
    setEditing(true);
    go(next);
  }

  function advance() {
    if (editing) {
      if (!validProfessional) return go("professional");
      if (!draft.slot && step !== "time") return go("time");
      if (!draft.slot) return;
      original.current = null;
      setEditing(false);
      go("review");
      return;
    }
    const next = steps[steps.indexOf(step) + 1];
    if (next && next !== "result") go(next);
  }

  function updateDraft(next: Draft, invalidateQuote = true) {
    setDraft(next);
    if (invalidateQuote && !editing) setQuote(undefined);
  }

  function applyEdit() {
    if (draft.slot && original.current && (
      draft.slot.start !== original.current.slot?.start ||
      draft.professional !== original.current.professional ||
      draft.serviceIds !== original.current.serviceIds
    )) setQuote(undefined);
    advance();
  }

  function begin() {
    if (pending.current) return false;
    pending.current = true;
    setBusy(true);
    setError("");
    return true;
  }

  function release() {
    pending.current = false;
    setBusy(false);
  }

  async function confirm(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.slot || unknown || (identity !== "guest" && identity !== "client") || !begin()) return;
    try {
      if (!quote) {
        const terms = await publicStore.quote(businessId, draft.serviceIds, preference(draft.professional), draft.date, slotLabel);
        setQuote(terms);
        return;
      }
      if (identity === "client") {
        const operationId = clientOperation.current ??= crypto.randomUUID();
        if (actorId.current) saveRecovery({ client: operationId, userId: actorId.current, quote, draft, expires: Date.now() + 15 * 60_000 });
        const confirmed = await clientApi.confirmReservation(quote.quote, operationId);
        setResult({ ...confirmed, guest: false });
        saveRecovery(null);
      } else {
        const operation = guestOperation.current ??= {
          id: crypto.randomUUID(), intentId: crypto.randomUUID(),
          proof: btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))),
        };
        const recovery = { guest: operation, draft, expires: Date.now() + 15 * 60_000 };
        saveRecovery(recovery);
        const confirmed = await publicStore.confirmGuest(businessId, quote.quote, operation, contact);
        saveRecovery({ ...recovery, reservationId: confirmed.reservationId });
        const envelope = await publicStore.recoverGuest(businessId, operation).catch(() => undefined);
        setResult({ ...confirmed, guest: true, token: envelope?.guestToken });
        if (envelope?.guestToken) saveRecovery(null);
      }
      go("result");
    } catch (cause) {
      if (quote && (!(cause instanceof ApiError) || cause.status >= 500)) {
        setUnknown(true);
        setError("No pudimos verificar el resultado de la confirmación.");
      } else {
        setError(errorMessage(cause, "No se pudo confirmar el turno."));
        setQuote(undefined);
        saveRecovery(null);
        guestOperation.current = null;
        clientOperation.current = null;
      }
    } finally {
      release();
    }
  }

  async function recover() {
    if (!begin()) return;
    try {
      if (identity === "client" && quote && clientOperation.current) {
        const confirmed = await clientApi.confirmReservation(quote.quote, clientOperation.current);
        setResult({ ...confirmed, guest: false });
      } else if (guestOperation.current) {
        const recovered = await publicStore.recoverGuest(businessId, guestOperation.current);
        const reservationId = recovered.result?.reservationId ?? result?.reservationId;
        if (!reservationId || !recovered.guestToken) throw new Error("Todavía no pudimos recuperar el acceso privado.");
        setResult({ reservationId, guest: true, token: recovered.guestToken });
      } else return;
      saveRecovery(null);
      setUnknown(false);
      go("result");
    } catch (cause) {
      if (cause instanceof ApiError && (cause.code === "BOOKING_OPERATION_NOT_RECOVERABLE" || cause.status === 410)) {
        setAssisted(true);
        setError("La recuperación automática ya no está disponible. Contactá a la barbería para verificar tu turno.");
      } else if (cause instanceof ApiError && cause.code === "BOOKING_NOT_FOUND") {
        setError("Todavía no aparece una confirmación. Podés volver a consultarla o pedirle a la barbería que la verifique antes de reservar otra vez.");
      } else {
        setError("Todavía no pudimos recuperar el resultado. Podés comprobarlo de nuevo.");
      }
    } finally {
      release();
    }
  }

  async function copyToken() {
    if (!result?.token) return;
    try {
      await navigator.clipboard.writeText(result.token);
      setStatus("Token copiado.");
    } catch {
      setStatus("No pudimos copiar el token. Podés mostrarlo para copiarlo manualmente.");
    }
  }

  const canAdvance = step === "service"
    ? mounted && bookingWindow !== null && draft.serviceIds.length > 0
    : step === "time" ? Boolean(draft.slot) : step === "professional" ? validProfessional : true;
  return <main className="booking-screen">
    <header className="booking-top" data-editing={editing}>
      {step === "service" && !editing
        ? <Link className="store-icon" href={businessHref("/", businessId, { tienda: "1" })} aria-label="Volver al inicio"><ArrowLeft size={20} /></Link>
        : step !== "result" && !unknown && <button className="store-icon" aria-label={editing ? "Volver a la revisión" : "Volver"} type="button" disabled={busy} onClick={back}>
          <ArrowLeft size={20} aria-hidden="true" />
        </button>}
      <span>{step === "result" ? "Tu turno" : editing ? "Editar reserva" : "Reserva"}</span>
      {step !== "result" && <span className="booking-progress" role="progressbar" aria-valuemin={0}
        aria-valuemax={bookingStepCount} aria-valuenow={steps.indexOf(step) + 1}
        aria-label={`Paso ${steps.indexOf(step) + 1} de ${bookingStepCount}`}>{steps.indexOf(step) + 1} / {bookingStepCount}</span>}
    </header>
    {step !== "result" && <div className="booking-progress-track" aria-hidden="true">
      {steps.slice(0, bookingStepCount).map((stage, index) => <span key={stage} data-current={index <= steps.indexOf(step)} />)}
    </div>}

    <section key={step} ref={stage} data-direction={direction} className="booking-stage" aria-labelledby="booking-heading">
      <h1 ref={header} tabIndex={-1} id="booking-heading">{titles[step]}</h1>
      {step === "service" && <div className="booking-choices">
        {bookingWindow === null && <p className="notice">La barbería tiene cerradas las reservas en línea.</p>}
        {services.map((service) => <Choice key={service.id} label={service.name} detail={`${service.durationMinutes} min`}
          end={formatPrice(service.priceMinor)} disabled={!mounted || bookingWindow === null} selected={draft.serviceIds.includes(service.id)} onSelect={() => {
            const serviceIds = draft.serviceIds.includes(service.id)
              ? draft.serviceIds.filter((id) => id !== service.id)
              : [...draft.serviceIds, service.id];
            updateDraft({ ...draft, serviceIds, slot: null });
          }} />)}
        {!services.length && <EmptyState title="Sin servicios publicados" detail="Volvé al inicio para consultar otra barbería." />}
      </div>}

      {step === "professional" && <div className="booking-choices">
        <Choice label="Cualquier profesional" detail="Se asigna al confirmar" selected={draft.professional === "ANY"}
          onSelect={() => { if (draft.professional !== "ANY") updateDraft({ ...draft, professional: "ANY", slot: null }); }} />
        {eligible.map((item) => <Choice key={item.id} label={item.name} selected={draft.professional === item.id}
          onSelect={() => { if (draft.professional !== item.id) updateDraft({ ...draft, professional: item.id, slot: null }); }} />)}
      </div>}

      {step === "time" && <Availability businessId={businessId} draft={draft} bookingWindow={bookingWindow ?? undefined} onDate={(date) => updateDraft({ ...draft, date, slot: null })}
        onSlot={(slot, timezone) => updateDraft({ ...draft, slot, timezone })} />}

      {step === "products" && <div className="booking-choices">
        <p className="muted">La lista queda en este borrador. Podés continuar sin elegir productos.</p>
        {!products && !productError && <p role="status">Cargando productos…</p>}
        {productError && <div role="alert" className="notice error">No pudimos cargar los productos. <button className="button ghost" onClick={() => setProductError(false)}>Reintentar</button></div>}
        {products?.length === 0 && <p className="muted">Esta barbería no tiene productos publicados.</p>}
        {products?.map((product) => <article key={product.sku} className="booking-product">
          {product.imageUrl && <img src={product.imageUrl} alt="" width={56} height={56} loading="lazy" />}
          <div><strong>{product.name}</strong><span>{formatPrice(product.priceMinor, product.currency)}</span></div>
          <QuantityStepper label={product.name} value={draft.quantities[product.sku] ?? 0} onChange={(value) => {
            updateDraft({ ...draft, quantities: { ...draft.quantities, [product.sku]: value } }, false);
          }} />
        </article>)}
      </div>}

      {step === "review" && <form className="booking-review" onSubmit={confirm}>
        <ReviewRow step="service" label="Servicios" value={selected.map((service) => service.name).join(", ")} disabled={busy || unknown} onEdit={edit} />
        <ReviewRow step="professional" label="Profesional" value={professional?.name ?? "Cualquier profesional"} disabled={busy || unknown} onEdit={edit} />
        <ReviewRow step="time" label="Fecha y horario" value={`${visitDate} · ${slotLabel}`} disabled={busy || unknown} onEdit={edit} />
        <ReviewRow step="products" label="Productos para tu visita" value={selectedProducts.map((product) => `${draft.quantities[product.sku]} × ${product.name}`).join(", ") || "Sin productos"} disabled={busy || unknown} onEdit={edit} />
        {quote && <div className="booking-terms">
          <p>Precio del turno <strong>{formatPrice(quote.summary.commercialTotalMinor, quote.summary.currency)}</strong></p>
          <p className="muted">El turno se paga en el local.</p>
          {selected.filter((service) => service.conditions).map((service) => <p className="muted" key={service.id}>{service.conditions}</p>)}
          <p className="muted">Cotización vigente por cinco minutos.</p>
        </div>}
        {identity === "loading" && <p role="status">Verificando acceso…</p>}
        {identity === "error" && <p className="notice error" role="alert">No pudimos verificar tu sesión. Volvé a cargar la reserva.</p>}
        {identity === "client-mfa" && <p className="notice"><Link
          href={businessHref("/cliente/seguridad/verificar", businessId)} onClick={() => {
            try {
              sessionStorage.setItem(resumeKey, JSON.stringify({ saved: draft, expires: Date.now() + 15 * 60_000 }));
            } catch {
              // Auth still works when session storage is blocked.
            }
          }}>Verificá tu identidad para confirmar.</Link></p>}
        {identity === "restricted" && <p className="notice error">Tu cuenta está restringida. Contactá al soporte para continuar.</p>}
        {identity === "guest" && <fieldset className="booking-contact" disabled={busy || unknown}>
          <legend>Tus datos</legend>
          <Field label="Nombre" autoComplete="name" required value={contact.name} onChange={(event) => setContact({ ...contact, name: event.target.value })} />
          <Field label="Teléfono" type="tel" autoComplete="tel" required value={contact.phone} onChange={(event) => setContact({ ...contact, phone: event.target.value })} />
          <Field label="Correo electrónico (opcional)" type="email" autoComplete="email" value={contact.email} onChange={(event) => setContact({ ...contact, email: event.target.value })} />
        </fieldset>}
        {error && <p className="notice error" role="alert">{error}</p>}
        <div className="booking-footer">
          {unknown
            ? <div className="stack">
                {!assisted && <Button type="button" loading={busy} onClick={() => void recover()}>Comprobar resultado</Button>}
                <Link className="button secondary" href={businessHref(identity === "client" ? "/cliente/mis-reservas" : "/mis-reservas", businessId)}>Ver mis turnos</Link>
              </div>
            : <Button loading={busy} disabled={identity !== "guest" && identity !== "client"}>{quote ? "Confirmar reserva" : "Cotizar turno"}</Button>}
        </div>
      </form>}

      {step === "result" && result && <div className="booking-result">
        <CalendarCheck size={34} aria-hidden="true" />
        <p>{visitDate} · {slotLabel}</p>
        <p>{selected.map((service) => service.name).join(", ")}</p>
        <div className="booking-reference"><span>ID de la reserva</span><code>{result.reservationId}</code></div>
        {result.guest && <div className="booking-reference">
          <span>Token privado de acceso</span>
          {result.token
            ? <><code>{showToken ? result.token : "••••••••••••••••••••••••"}</code><div className="inline">
                <Button variant="secondary" onClick={() => setShowToken(!showToken)}>{showToken ? "Ocultar" : "Mostrar"}</Button>
                <Button variant="secondary" onClick={() => void copyToken()}>Copiar</Button>
              </div><small>Guardá el token. Permite consultar, reprogramar o cancelar tu reserva.</small></>
            : !assisted && <Button variant="secondary" loading={busy} onClick={() => void recover()}>Recuperar token privado</Button>}
        </div>}
        {error && <p className="notice error" role="alert">{error}</p>}
        {status && <p role="status">{status}</p>}
        <Link className="button primary" href={businessHref(result.guest ? "/mis-reservas" : "/cliente/mis-cosas", businessId)}>Ver mis turnos</Link>
      </div>}
    </section>

    {step !== "review" && step !== "result" && <div className="booking-footer">
      <Button type="button" disabled={!canAdvance} onClick={editing ? applyEdit : advance}>
        {editing && (draft.slot || step === "time") ? "Aplicar cambios" : "Continuar"} <ChevronRight size={18} aria-hidden="true" />
      </Button>
    </div>}
  </main>;
}

function Choice({ label, detail, end, selected, onSelect, disabled }: {
  label: string; detail?: string; end?: string; selected: boolean; onSelect: () => void; disabled?: boolean;
}) {
  const Icon = end ? Scissors : UserRound;
  return <button className="booking-choice" type="button" aria-pressed={selected} disabled={disabled} onClick={onSelect}>
    <Icon size={20} aria-hidden="true" />
    <span><strong>{label}</strong>{detail && <small>{detail}</small>}</span>
    {end && <span className="booking-choice-price">{end}</span>}
    <span className="booking-check" aria-hidden="true">{selected && <Check size={14} />}</span>
  </button>;
}

function ReviewRow({ step, label, value, disabled, onEdit }: { step: Step; label: string; value: string; disabled: boolean; onEdit: (step: Step) => void }) {
  return <div className="booking-review-row">
    <div><span>{label}</span><strong>{value}</strong></div>
    <Button type="button" variant="ghost" disabled={disabled} onClick={() => onEdit(step)} data-review-step={step} aria-label={`Editar ${label.toLowerCase()}`}>Editar</Button>
  </div>;
}

function Availability({ businessId, draft, bookingWindow, onDate, onSlot }: {
  businessId: string; draft: Draft; bookingWindow?: BookingWindow;
  onDate: (date: string) => void; onSlot: (slot: Slot, timezone: string) => void;
}) {
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [timezone, setTimezone] = useState(draft.timezone);
  const [error, setError] = useState("");
  const [invalidDate, setInvalidDate] = useState(false);
  const [bounds, setBounds] = useState({ firstDate: bookingWindow?.firstDate, lastDate: bookingWindow?.lastDate });
  const [retry, setRetry] = useState(0);
  const { date, professional, serviceIds } = draft;
  const now = new Date();
  const today = bounds.firstDate ?? `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  useEffect(() => {
    setSlots(null);
    setError("");
    setInvalidDate(false);
    if (!date || !serviceIds.length) return;
    const controller = new AbortController();
    void publicStore.availability(businessId, serviceIds, preference(professional), date, controller.signal).then(
      (response) => {
        if (controller.signal.aborted) return;
        setTimezone(response.business.timezone);
        setSlots(response.days.find((day) => day.date === date)?.slots ?? []);
      },
      (error: unknown) => {
        if (controller.signal.aborted) return;
        if (error instanceof ApiError && error.code === "OUTSIDE_BOOKING_HORIZON") {
          const details = error.details as { firstDate?: string; lastDate?: string } | undefined;
          if (details?.firstDate && details.lastDate) setBounds({ firstDate: details.firstDate, lastDate: details.lastDate });
          setInvalidDate(true);
          setError("Elegí una fecha dentro del período de reservas de la barbería.");
        } else {
          setError(errorMessage(error, "No pudimos cargar los horarios."));
        }
      },
    );
    return () => controller.abort();
  }, [businessId, date, serviceIds, professional, retry]);

  return <div className="booking-availability">
    <BookingCalendar today={today} lastDate={bounds.lastDate} date={date} onDate={onDate} />
    {!date && <p className="muted">Elegí una fecha para consultar los horarios.</p>}
    {date && !slots && !error && <p role="status">Buscando horarios…</p>}
    {error && <div className="notice error" role="alert">{error} {!invalidDate && <Button type="button" variant="ghost" onClick={() => setRetry((count) => count + 1)}>Reintentar</Button>}</div>}
    {slots?.length === 0 && <EmptyState title="Sin horarios disponibles" detail="Elegí otra fecha o probá con otro profesional." />}
    {Boolean(slots?.length) && <div className="booking-slots" role="group" aria-label="Horarios disponibles">
      {slots?.map((slot) => <button key={slot.start} type="button" aria-pressed={draft.slot?.start === slot.start} onClick={() => onSlot(slot, timezone)}>
        <Clock3 size={15} aria-hidden="true" />{localClock(slot.start, timezone)}
      </button>)}
    </div>}
  </div>;
}

function BookingCalendar({ today, lastDate, date, onDate }: { today: string; lastDate?: string; date: string; onDate: (date: string) => void }) {
  const [month, setMonth] = useState((date || today).slice(0, 7));
  const [year, monthNumber] = month.split("-").map(Number);
  const start = new Date(Date.UTC(year!, monthNumber! - 1, 1));
  const padding = (start.getUTCDay() + 6) % 7;
  const dayCount = new Date(Date.UTC(year!, monthNumber!, 0)).getUTCDate();
  const monthLabel = new Intl.DateTimeFormat("es-AR", { month: "long", year: "numeric", timeZone: "UTC" }).format(start);
  const dayLabel = new Intl.DateTimeFormat("es-AR", { dateStyle: "full", timeZone: "UTC" });
  function shift(amount: number) {
    setMonth(new Date(Date.UTC(year!, monthNumber! - 1 + amount, 1)).toISOString().slice(0, 7));
  }
  return <div className="booking-calendar">
    <div className="booking-calendar-header">
      <button className="store-icon" type="button" aria-label="Mes anterior" disabled={month <= today.slice(0, 7)} onClick={() => shift(-1)}><ChevronLeft size={18} /></button>
      <strong aria-live="polite">{monthLabel}</strong>
      <button className="store-icon" type="button" aria-label="Mes siguiente" disabled={Boolean(lastDate && month >= lastDate.slice(0, 7))} onClick={() => shift(1)}><ChevronRight size={18} /></button>
    </div>
    <div className="booking-calendar-days" role="group" aria-label={`Fechas de ${monthLabel}`}>
      {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((day) => <span key={day} aria-hidden="true">{day}</span>)}
      {Array.from({ length: padding }, (_, index) => <i key={`pad-${index}`} aria-hidden="true" />)}
      {Array.from({ length: dayCount }, (_, index) => {
        const day = index + 1;
        const value = `${month}-${String(day).padStart(2, "0")}`;
        return <button key={value} type="button" aria-label={dayLabel.format(new Date(`${value}T12:00:00Z`))}
          aria-pressed={date === value} disabled={value < today || Boolean(lastDate && value > lastDate)} onClick={() => onDate(value)}>{day}</button>;
      })}
    </div>
    <details className="booking-calendar-jump">
      <summary>Ir a una fecha</summary>
      <Field label="Fecha" type="date" min={today} max={lastDate} value={date} onChange={(event) => {
        const value = event.target.value;
        if (value) setMonth(value.slice(0, 7));
        onDate(value);
      }} />
    </details>
  </div>;
}
