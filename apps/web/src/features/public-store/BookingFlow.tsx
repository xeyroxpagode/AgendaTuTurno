"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ChevronRight, CalendarCheck } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Button, EmptyState, Field } from "@youngkingz/ui";
import { QuantityStepper } from "@youngkingz/ui/interaction";
import { ApiError } from "@/lib/api/client";
import { createClient } from "@/lib/supabase/client";
import { clientApi } from "@/features/client-auth/api";
import { ordersApi, type PublicProduct } from "@/features/orders/api";
import { accountPrincipal, guestPrincipal, maxLines, maxQuantity, prepareVisitOrder } from "@/features/orders/order-draft";
import { BookingChoice as Choice, BookingReviewRow as ReviewRow, BookingAvailability as Availability } from "@/features/booking/BookingControls";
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
  const router = useRouter();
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
  const [productCursor, setProductCursor] = useState<string | null>(null);
  const [loadingProducts, setLoadingProducts] = useState(false);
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
    const selectedSkus = Object.keys(draft.quantities).slice(0, maxLines);
    if ((step !== "products" && !((step === "result" || step === "review") && selectedSkus.length)) || products || productError) return;
    let active = true;
    void (async () => {
      try {
        const { data } = await ordersApi.publicCatalog(businessId);
        const onPage = new Set(data.items.map((item) => item.sku));
        const selection = selectedSkus.filter((sku) => !onPage.has(sku));
        const details = await Promise.allSettled(selection.map((sku) => ordersApi.publicProduct(businessId, sku)));
        if (!active) return;
        setProducts([...data.items, ...details.flatMap((detail) => detail.status === "fulfilled" ? [detail.value.data] : [])]);
        setProductCursor(data.nextCursor);
      } catch { if (active) setProductError(true); }
    })();
    return () => { active = false; };
  }, [businessId, step, products, productError, draft.quantities]);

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

  /**
   * TP42 · Transfiere la intención de productos de la reserva CONFIRMADA al
   * borrador separado de la cesta, con principal correcto y una sola vez por
   * reservationId. No crea pedido, venta ni movimiento de stock.
   */
  function handoffProducts(reservationId: string, guest: boolean) {
    const selections = selectedProducts
      .map(({ sku, name, priceMinor }) => ({ sku, name, priceMinor, quantity: draft.quantities[sku]! }))
      .filter((line) => line.quantity > 0);
    if (!selections.length) return;
    try {
      prepareVisitOrder(businessId, guest ? guestPrincipal() : accountPrincipal(actorId.current), selections, reservationId);
    } catch { /* la reserva ya está confirmada; el borrador es complementario y recuperable */ }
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
        // TP42 · handoff explícito, una sola vez, con el ID REAL de la reserva confirmada.
        handoffProducts(confirmed.reservationId, false);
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
        handoffProducts(confirmed.reservationId, true);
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

  function rememberForSignIn() {
    try {
      sessionStorage.setItem(resumeKey, JSON.stringify({ saved: draft, expires: Date.now() + 15 * 60_000 }));
    } catch {
      // Auth still works when session storage is blocked.
    }
  }

  async function loadMoreProducts() {
    if (!productCursor || loadingProducts) return;
    setLoadingProducts(true);
    setError("");
    try {
      const { data } = await ordersApi.publicCatalog(businessId, productCursor);
      setProducts((previous) => [...new Map([...(previous ?? []), ...data.items].map((item) => [item.sku, item])).values()]);
      setProductCursor(data.nextCursor);
    } catch {
      setError("No pudimos cargar más productos. Volvé a intentarlo.");
    } finally { setLoadingProducts(false); }
  }

  function prepareProducts() {
    try {
      // Cesta separada y aislada por principal de esta pestaña (TP29).
      prepareVisitOrder(businessId, guestPrincipal(), selectedProducts.map(({ sku, name, priceMinor }) => ({ sku, name, priceMinor, quantity: draft.quantities[sku]! })));
      router.push(businessHref("/productos", businessId) + "#mi-solicitud");
    } catch (cause) {
      setError(cause instanceof DOMException ? "No pudimos guardar la lista en esta pestaña. Podés consultar el catálogo desde Productos."
        : errorMessage(cause, "No se pudo preparar la solicitud de productos."));
    }
  }

  const canAdvance = step === "service"
    ? mounted && bookingWindow !== null && draft.serviceIds.length > 0
    : step === "time" ? Boolean(draft.slot) : step === "professional" ? validProfessional : true;
  const stepIndex = steps.indexOf(step);
  return <main className="booking-screen">
    <header className="booking-top" data-editing={editing}>
      {step === "service" && !editing
        ? <Link className="store-icon" href={businessHref("/", businessId, { tienda: "1" })} aria-label="Volver al inicio"><ArrowLeft size={20} /></Link>
        : step !== "result" && !unknown && <button className="store-icon" aria-label={editing ? "Volver a la revisión" : "Volver"} type="button" disabled={busy} onClick={back}>
          <ArrowLeft size={20} aria-hidden="true" />
        </button>}
      <span>{step === "result" ? "Tu turno" : editing ? "Editar reserva" : "Reserva"}</span>
      {step !== "result" && <span className="booking-progress" role="progressbar" aria-valuemin={0}
        aria-valuemax={bookingStepCount} aria-valuenow={stepIndex + 1}
        aria-label={`Paso ${stepIndex + 1} de ${bookingStepCount}`}>{stepIndex + 1} / {bookingStepCount}</span>}
    </header>
    {step !== "result" && <div className="booking-progress-track" aria-hidden="true">
      {steps.slice(0, bookingStepCount).map((stage, index) => (
        <span key={stage} data-current={index <= stepIndex} />
      ))}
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
        {eligible.map((item) => <Choice key={item.id} label={item.name} detail={item.publicTitle ?? undefined} selected={draft.professional === item.id}
          onSelect={() => { if (draft.professional !== item.id) updateDraft({ ...draft, professional: item.id, slot: null }); }} />)}
      </div>}

      {step === "time" && <Availability businessId={businessId} draft={draft} bookingWindow={bookingWindow ?? undefined} onDate={(date) => updateDraft({ ...draft, date, slot: null })}
        onSlot={(slot, timezone, date) => updateDraft({ ...draft, date: date ?? draft.date, slot, timezone })} />}

      {step === "products" && <div className="booking-choices">
        <p className="muted">Podés preparar una solicitud de productos después de reservar.</p>
        {!products && !productError && <p role="status">Cargando productos…</p>}
        {productError && <div role="alert" className="notice error">No pudimos cargar los productos. <button className="button ghost" onClick={() => setProductError(false)}>Reintentar</button></div>}
        {products?.length === 0 && <p className="muted">Esta barbería no tiene productos publicados.</p>}
        {products?.map((product) => <article key={product.sku} className="booking-product">
          {product.imageUrl && <img src={product.imageUrl} alt="" width={56} height={56} loading="lazy" />}
          <div><strong>{product.name}</strong><span>{formatPrice(product.priceMinor, product.currency)}</span></div>
          <QuantityStepper label={product.name} max={maxQuantity} value={draft.quantities[product.sku] ?? 0} onChange={(value) => {
            const quantities = { ...draft.quantities };
            if (!value) delete quantities[product.sku];
            else if (quantities[product.sku] || Object.keys(quantities).length < maxLines) quantities[product.sku] = value;
            else { setError("La solicitud admite hasta 50 productos distintos."); return; }
            setError("");
            updateDraft({ ...draft, quantities }, false);
          }} />
        </article>)}
        {error && <p className="notice error" role="alert">{error}</p>}
        {productCursor && <Button variant="ghost" type="button" loading={loadingProducts} onClick={() => void loadMoreProducts()}>Ver más productos</Button>}
      </div>}

      {step === "review" && <form className="booking-review" onSubmit={confirm}>
        <ReviewRow step="service" label="Servicios" value={selected.map((service) => service.name).join(", ")} disabled={busy || unknown} onEdit={edit} />
        <ReviewRow step="professional" label="Profesional" value={professional?.name ?? "Cualquier profesional"} disabled={busy || unknown} onEdit={edit} />
        <ReviewRow step="time" label="Fecha y horario" value={`${visitDate} · ${slotLabel}`} disabled={busy || unknown} onEdit={edit} />
        <ReviewRow step="products" label="Productos para tu visita" value={selectedProducts.map((product) => `${draft.quantities[product.sku]} × ${product.name}`).join(", ") || "Sin productos"} disabled={busy || unknown} onEdit={edit} />
        {selectedProducts.length > 0 && <p className="muted">Productos aparte: {formatPrice(selectedProducts.reduce((total, product) => total + product.priceMinor * draft.quantities[product.sku]!, 0), selectedProducts[0]?.currency)} estimados.</p>}
        {products && Object.keys(draft.quantities).length > selectedProducts.length && <p className="notice">Algunos productos elegidos dejaron de estar disponibles en el catálogo.</p>}
        {quote && <div className="booking-terms">
          <p>Precio del turno <strong>{formatPrice(quote.summary.commercialTotalMinor, quote.summary.currency)}</strong></p>
          <p className="muted">El turno se paga en el local.</p>
          {selected.filter((service) => service.conditions).map((service) => <p className="muted" key={service.id}>{service.conditions}</p>)}
          <p className="muted">Cotización vigente por cinco minutos.</p>
        </div>}
        {identity === "loading" && <p role="status">Verificando acceso…</p>}
        {identity === "error" && <p className="notice error" role="alert">No pudimos verificar tu sesión. Volvé a cargar la reserva.</p>}
        {identity === "client-mfa" && <p className="notice"><Link
          href={businessHref("/cliente/seguridad/verificar", businessId, { resume: "1" })} onClick={rememberForSignIn}>Verificá tu identidad para confirmar.</Link></p>}
        {identity === "restricted" && <p className="notice error">Tu cuenta está restringida. Contactá al soporte para continuar.</p>}
        {identity === "guest" && <fieldset className="booking-contact" disabled={busy || unknown}>
          <legend>Tus datos</legend>
          {!unknown && <Link href={businessHref("/cliente/ingresar", businessId, { resume: "1" })} onClick={rememberForSignIn}>Ingresar con mi cuenta</Link>}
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
        <Link className="button primary" href={businessHref(result.guest ? "/mis-reservas" : "/cliente/mis-reservas", businessId, result.guest ? undefined : { turno: result.reservationId })}>Ver mis turnos</Link>
        {selectedProducts.length > 0 && <Button variant="secondary" onClick={prepareProducts}>Revisar solicitud de productos</Button>}
      </div>}
    </section>

    {step !== "review" && step !== "result" && <aside className="booking-overview" aria-labelledby="booking-overview-title">
      <h2 id="booking-overview-title">Tu turno</h2>
      {selected.length
        ? <ul>{selected.map((service) => <li key={service.id}><span>{service.name}</span><span>{service.durationMinutes} min</span></li>)}</ul>
        : <p>Elegí los servicios para empezar.</p>}
      {step !== "service" && <p>{professional?.name ?? "Cualquier profesional"}</p>}
      {draft.slot && <p>{visitDate} · {slotLabel}</p>}
      {selectedProducts.length > 0 && <p>{selectedProducts.reduce((quantity, item) => quantity + draft.quantities[item.sku]!, 0)} unidades para la solicitud de productos</p>}
    </aside>}

    {step !== "review" && step !== "result" && <div className="booking-footer">
      <Button type="button" disabled={!canAdvance} onClick={editing ? applyEdit : advance}>
        {editing && (draft.slot || step === "time") ? "Aplicar cambios" : "Continuar"} <ChevronRight size={18} aria-hidden="true" />
      </Button>
    </div>}
  </main>;
}
