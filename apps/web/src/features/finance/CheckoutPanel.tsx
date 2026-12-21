"use client";

import { internalPath } from "@/lib/commercial-routes";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { createCheckoutSchema, type CheckoutSnapshot, type CreateCheckoutInput } from "@youngkingz/contracts/checkout";
import { sumConfirmedAmounts } from "@youngkingz/contracts/money";
import { Button, DisabledState, ErrorState, Field, LoadingState, PaymentMethodSelector, PaymentSummary, StatusPill, Summary, ValidationState } from "@youngkingz/ui";
import { ModalSurface } from "@youngkingz/ui/interaction";
import { useStaffAccess } from "@/components/AppShell";
import { ApiError } from "@/lib/api/client";
import { financeApi, formatARS, parseARS, readFinancePages, releaseOperationId, stableOperationId, storedOperationId, type CheckoutView, type SaleView } from "./api";
import { useDurableOperation } from "./useDurableOperation";

type CheckoutPanelProps = {
  can: (capability: string) => boolean;
  onChange: (message: string) => void;
  onError: (error: unknown) => void;
  onUnconfirmed: (operationId: string, message: string) => void;
  onConsult: (operationId: string) => void;
  dirty: (value: boolean) => void;
  token: number;
  initialSaleId?: string;
  focused?: boolean;
};

const pendingStatuses: CheckoutView["status"][] = ["PENDING", "MONEY_CONFIRMED", "DELIVERY_PENDING", "UNKNOWN"];
const checkoutLabels: Record<CheckoutView["status"], string> = {
  PENDING: "Pendiente",
  MONEY_CONFIRMED: "Registrado",
  DELIVERED: "Completado",
  DELIVERY_PENDING: "Entrega pendiente",
  RESOLVED: "Resuelto",
  FAILED: "Fallido",
  UNKNOWN: "Resultado incierto",
};
const methodLabels = { CASH: "Efectivo", CARD: "Tarjeta", TRANSFER: "Transferencia" };

function checkoutMessage(checkout: CheckoutSnapshot) {
  if (checkout.status === "DELIVERY_PENDING") return "Cobro confirmado. La entrega quedó pendiente.";
  if (checkout.status === "MONEY_CONFIRMED" && checkout.balance === "PARTIAL") return "Cobro parcial registrado.";
  if (checkout.status === "DELIVERED") return "Cobro completado.";
  return "Cobro confirmado.";
}

function RequiredEvidence({ label, reference, evidence, onReference, onEvidence }: {
  label: string; reference: string; evidence: string;
  onReference: (value: string) => void; onEvidence: (value: string) => void;
}) {
  return <>
    <Field label={`Referencia de ${label}`} value={reference} maxLength={200} onChange={(event) => onReference(event.target.value)} />
    <Field label={`Evidencia de ${label}`} value={evidence} maxLength={200} onChange={(event) => onEvidence(event.target.value)} />
  </>;
}

export function CheckoutPanel({ can, onChange, onError, onUnconfirmed, onConsult, dirty, token, initialSaleId, focused = false }: CheckoutPanelProps) {
  const context = useStaffAccess()?.context;
  const pathname = internalPath(usePathname());
  const searchParams = useSearchParams();
  // Retorno allowlist al origen con el intento preservado en la URL.
  const selfHref = `${pathname}${searchParams.toString() ? `?${searchParams.toString()}` : ""}`;
  const hasCheckout = can("checkout.create");
  const canReadCash = can("cash.open") || can("cash.close");
  const [sales, setSales] = useState<SaleView[]>([]);
  const [checkouts, setCheckouts] = useState<CheckoutView[]>([]);
  const [saleCheckouts, setSaleCheckouts] = useState<CheckoutView[]>([]);
  const [checkoutReadState, setCheckoutReadState] = useState<"loading" | "ready" | "error">("loading");
  const [cashSessions, setCashSessions] = useState<Array<{ cashSessionId: string; cashboxName: string }>>([]);
  const [saleId, setSaleId] = useState("");
  const [cashSessionId, setCashSessionId] = useState("");
  const [cash, setCash] = useState("");
  const [transfer, setTransfer] = useState("");
  const [transferAccredited, setTransferAccredited] = useState(false);
  const [transferReference, setTransferReference] = useState("");
  const [transferEvidence, setTransferEvidence] = useState("");
  const [card, setCard] = useState("");
  const [cardConfirmed, setCardConfirmed] = useState(false);
  const [cardReference, setCardReference] = useState("");
  const [cardEvidence, setCardEvidence] = useState("");
  const [deliver, setDeliver] = useState(true);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">("loading");
  const [cashReadFailed, setCashReadFailed] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [review, setReview] = useState<CreateCheckoutInput | null>(null);
  const [busy, setBusy] = useState(false);
  const [unconfirmed, setUnconfirmed] = useState<string | null>(null);
  const [terminalAttempt, setTerminalAttempt] = useState<string | null>(null);
  const pending = useRef(false);
  const prefilledSale = useRef("");
  const [paymentMethod, setPaymentMethod] = useState("CASH");
  const [hydratedSale, setHydratedSale] = useState("");
  const scope = `${context?.businessId}:${context?.roleAssignmentId}`;
  const durable = useDurableOperation<CheckoutSnapshot>(`${scope}:checkout:${saleId || "none"}`, async (body) => {
    const saved = body as { checkoutId?: string; id?: string };
    const id = saved.checkoutId ?? saved.id;
    if (!id || !/^[\da-f-]{36}$/.test(id)) throw Error("No se encontró el checkout del intento.");
    return financeApi.getCheckout(id);
  });

  useEffect(() => {
    if (!hasCheckout) return;
    let active = true;
    setLoadState("loading");
    setCashReadFailed(false);
    const target = initialSaleId || new URLSearchParams(window.location.search).get("sale");
    const loadSales = target ? financeApi.sale(target).then((item) => [item])
      : Promise.all(["PENDING", "PARTIAL"].map((balance) => readFinancePages((cursor) => financeApi.sales({ balance, ...cursor }), (item) => ({ before: item.createdAt, beforeId: item.id })))).then((pages) => pages.flat());
    void Promise.all([loadSales, focused ? Promise.resolve([]) : financeApi.checkouts()]).then(([allSales, recent]) => {
      if (!active) return;
      // Mantener el objeto contextual aunque el cobro haya saldado la venta:
      // su respuesta puede haberse perdido y aún requerir recuperación.
      const available = allSales.filter((sale) => sale.totalMinor > 0 && (sale.id === target || (sale.status !== "CANCELLED" && sale.balance !== "SETTLED")));
      setSales(available);
      setCheckouts(recent);
      setSaleId((current) => available.some((sale) => sale.id === current) ? current
         : target ? available.find((sale) => sale.id === target)?.id ?? "" : available[0]?.id ?? "");
      setLoadState("ready");
    }, () => { if (active) setLoadState("error"); });

    if (canReadCash) void readFinancePages((cursor) => financeApi.cashSessions({ status: "OPEN", limit: 100, ...cursor }), (item) => ({ before: item.openedAt, beforeId: item.cashSessionId })).then((items) => {
      if (!active) return;
      const open = items.filter((session) => session.status === "OPEN");
      setCashSessions(open);
      setCashSessionId((current) => open.some((session) => session.cashSessionId === current) ? current : open[0]?.cashSessionId ?? "");
    }, () => {
      if (!active) return;
      setCashReadFailed(true);
      setCashSessions([]);
      setCashSessionId("");
    });
    else { setCashSessions([]); setCashSessionId(""); }
    return () => { active = false; };
  }, [canReadCash, hasCheckout, refresh, token, initialSaleId, focused]);

  useEffect(() => {
    if (!hasCheckout || !saleId) return;
    let active = true;
    setCheckoutReadState("loading"); setSaleCheckouts([]);
    void readFinancePages((cursor) => financeApi.checkouts({ saleId, ...cursor }), (item) => ({ before: item.createdAt, beforeId: item.id })).then(
      (items) => { if (active) { setSaleCheckouts(items); setCheckoutReadState("ready"); } },
      () => { if (active) setCheckoutReadState("error"); },
    );
    return () => { active = false; };
  }, [hasCheckout, saleId, refresh, token]);

  const sale = sales.find((item) => item.id === saleId);
  const due = sale ? Math.max(0, sale.totalMinor - sale.settledMinor) : 0;
  useEffect(() => {
    if (!focused || !saleId || prefilledSale.current === saleId) return;
    prefilledSale.current = saleId;
    let draft: { cash?: string; transfer?: string; card?: string; method?: string; deliver?: boolean } | null = null;
    try { draft = JSON.parse(sessionStorage.getItem(`${scope}:checkout-draft:${saleId}`) ?? "null"); } catch { /* Un borrador corrupto no habilita un cobro. */ }
    setCash(typeof draft?.cash === "string" ? draft.cash : String(due / 100));
    setTransfer(typeof draft?.transfer === "string" ? draft.transfer : "");
    setCard(typeof draft?.card === "string" ? draft.card : "");
    setPaymentMethod(draft?.method && ["CASH", "TRANSFER", "CARD", "MIXED"].includes(draft.method) ? draft.method : "CASH");
    setDeliver(draft?.deliver ?? true);
    setHydratedSale(saleId);
  }, [focused, saleId, due, scope]);
  useEffect(() => {
    if (!focused || !saleId || hydratedSale !== saleId) return;
    try { sessionStorage.setItem(`${scope}:checkout-draft:${saleId}`, JSON.stringify({ cash, transfer, card, method: paymentMethod, deliver })); }
    catch { /* El intento durable sigue siendo obligatorio antes de escribir. */ }
  }, [focused, saleId, hydratedSale, scope, cash, transfer, card, paymentMethod, deliver]);
  const cashMinor = cash.trim() ? parseARS(cash) : 0;
  const transferMinor = transfer.trim() ? parseARS(transfer) : 0;
  const cardMinor = card.trim() ? parseARS(card) : 0;
  const proposed = (cashMinor ?? 0) + (transferMinor ?? 0) + (cardMinor ?? 0);
  const hasProduct = sale?.lines.some((line) => line.kind === "PRODUCT") ?? false;
  const existing = saleCheckouts.find((checkout) => pendingStatuses.includes(checkout.status));
  const storedAttempt = durable.request?.id ?? (saleId ? storedOperationId(`${scope}:checkout:${saleId}`) : null);
  const verifiedPartial = !hasProduct && terminalAttempt === existing?.operationId;
  // Una respuesta HTTP aceptada no prueba el resultado monetario. Este
  // bloqueo vive independientemente del DTO durable y del refetch de listas.
  const recoveryId = unconfirmed ?? storedAttempt ?? (verifiedPartial ? undefined : existing?.operationId);

  const existingId = existing?.operationId;
  const canContinuePartial = !hasProduct && existing?.status === "MONEY_CONFIRMED" && existing.confirmedMinor < existing.totalMinor;
  useEffect(() => {
    if (!canContinuePartial || !existingId || storedAttempt) return;
    let active = true;
    void financeApi.operationStatus(existingId).then((attempt) => {
      if (active && attempt.status === "SUCCEEDED") setTerminalAttempt(attempt.operationId);
    }, () => undefined);
    return () => { active = false; };
  }, [canContinuePartial, existingId, storedAttempt]);

  const edit = (setter: (value: string) => void, value: string) => {
    setter(value);
    dirty(true);
  };

  function prepareReview() {
    if (!sale || sale.status === "CANCELLED" || durable.locked || checkoutReadState !== "ready" || recoveryId || proposed > due || cashMinor === null || transferMinor === null || cardMinor === null) return;
    const components: unknown[] = [];
    if (cashMinor > 0) components.push({ method: "CASH", amountMinor: cashMinor });
    if (transferMinor > 0) components.push({ method: "TRANSFER", amountMinor: transferMinor, accredited: transferAccredited,
      reference: transferReference || undefined, evidenceReference: transferEvidence || undefined });
    if (cardMinor > 0) components.push({ method: "CARD", amountMinor: cardMinor, outcome: cardConfirmed ? "CONFIRMED" : "UNKNOWN",
      reference: cardReference || undefined, evidenceReference: cardEvidence || undefined });
    const result = createCheckoutSchema.safeParse({ saleId, components, cashSessionId: cashMinor > 0 ? cashSessionId || undefined : undefined, deliver: hasProduct && deliver });
    if (!result.success) {
      onError(new Error(result.error.issues[0]?.message || "Revisá los medios y los importes del cobro."));
      return;
    }
    setReview(result.data);
  }

  async function acceptResult(result: CheckoutSnapshot) {
    const id = result.operationId;
    setReview(null); setUnconfirmed(id);
    let state;
    try { state = await financeApi.operationStatus(id); }
    catch {
      onUnconfirmed(id, "Todavía no pudimos comprobar el resultado monetario. No se enviará otro cobro.");
      setRefresh((value) => value + 1);
      return;
    }
    if (state.status !== "SUCCEEDED" && state.status !== "FAILED") {
      onUnconfirmed(id, "El cobro sigue pendiente de resolución; no se enviará un segundo cobro.");
      setRefresh((value) => value + 1);
      return;
    }
    releaseOperationId(`${scope}:checkout:${result.saleId}`);
    setUnconfirmed(null); setTerminalAttempt(id);
    setRefresh((value) => value + 1);
    if (state.status === "FAILED") {
      onError(new Error("El intento no se completó. Revisá el resultado antes de preparar otro cobro."));
      return;
    }
    try { sessionStorage.removeItem(`${scope}:checkout-draft:${result.saleId}`); } catch { /* No reenviar un éxito por un fallo local. */ }
    setCash(""); setTransfer(""); setCard("");
    setTransferAccredited(false); setCardConfirmed(false);
    setTransferReference(""); setTransferEvidence(""); setCardReference(""); setCardEvidence("");
    setDeliver(true); dirty(false); onChange(checkoutMessage(result));
  }

  async function submit() {
    if (!review || pending.current) return;
    pending.current = true;
    setBusy(true);
    // La identidad se vincula a la venta; el comando durable conserva el DTO
    // original únicamente mientras el resultado no haya sido resuelto.
    const key = `${scope}:checkout:${review.saleId}`;
    let operationId: string | undefined;
    try {
      // Conserva el DTO completo sólo hasta resolver el intento en esta sesión;
      // sus referencias no se imprimen ni se incorporan a evidencia compartible.
      const result = await durable.run({ path: "/v1/checkout", method: "POST", body: review });
      if (!result) { setReview(null); return; }
      operationId = result.operationId;
      await acceptResult(result);
    } catch (error) {
      setReview(null);
      if (operationId && (!(error instanceof ApiError) || error.status >= 500 || error.code === "IDEMPOTENCY_CONFLICT")) {
        setUnconfirmed(operationId);
        onUnconfirmed(operationId, "No pudimos confirmar el resultado. Consultá el intento original antes de volver a cobrar.");
      } else {
        releaseOperationId(key);
        onError(error);
      }
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  async function recoverOriginal(replay = false) {
    if (busy) return;
    setBusy(true);
    try {
      const result = await (replay ? durable.replay() : durable.recover());
      if (!result) return;
      await acceptResult(result);
    } catch { onError(new Error("Todavía no pudimos comprobar el cobro original.")); }
    finally { setBusy(false); }
  }

  async function resume(checkout: CheckoutView) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    const key = `${scope}:checkout-delivery:${checkout.id}:${checkout.revision}`;
    try {
      const result = await financeApi.resumeCheckout(checkout.id, {
        resolution: "DELIVER", reason: "Reintento de entrega", expectedRevision: checkout.revision,
      }, stableOperationId(key));
      releaseOperationId(key);
      onChange(checkoutMessage(result.data));
    } catch (error) { onError(error); }
    finally { pending.current = false; setBusy(false); }
  }

  return <section className="finance-panel" data-testid="checkout-panel">
    {!focused && <h2>Cobrar venta</h2>}
    {hasCheckout && loadState === "loading" && <LoadingState label="Consultando ventas y cobros…" />}
    {hasCheckout && loadState === "error" && <ErrorState title="Error de consulta" message="No pudimos consultar ventas y cobros." onRetry={() => setRefresh((value) => value + 1)} />}
    {hasCheckout && loadState === "ready" && sales.length === 0 && <DisabledState title="No hay ventas por cobrar" message="Las ventas con saldo pendiente aparecerán acá." />}
    {hasCheckout && loadState === "ready" && sales.length > 0 && <form className="finance-payment" onSubmit={(event) => { event.preventDefault(); prepareReview(); }}>
      <fieldset className="finance-form" disabled={busy || undefined}>
        <legend>{focused ? "Medio de pago" : "Venta y medios de pago"}</legend>
        {initialSaleId ? <p className="finance-full">{sale?.lines.map((line) => line.name).join(" · ") ?? "La venta ya no está disponible para cobrar."}</p> : <Field label="Venta" className="finance-full"><select value={saleId} onChange={(event) => edit(setSaleId, event.target.value)}>
          {sales.map((item) => <option key={item.id} value={item.id}>{item.lines.map((line) => line.name).join(" + ")} · {formatARS(item.totalMinor)}</option>)}
        </select></Field>}
        <Summary items={[{ label: "Saldo por cobrar", value: formatARS(due) }, { label: "Importe ingresado", value: formatARS(proposed) }]} className="finance-full" />
        {recoveryId ? <div className="finance-full notice"><p>Esta venta tiene un cobro por revisar.</p>{durable.request ? <><Button type="button" variant="secondary" loading={busy || durable.busy} onClick={() => void recoverOriginal()}>Comprobar cobro original</Button>{durable.state === "not-received" && <Button type="button" variant="secondary" onClick={() => void recoverOriginal(true)}>Reenviar cobro original</Button>}</> : <Button type="button" variant="secondary" onClick={() => onConsult(recoveryId)}>Consultar intento</Button>}</div> : checkoutReadState !== "ready" ? <p className="finance-full" role={checkoutReadState === "error" ? "alert" : "status"}>{checkoutReadState === "error" ? <>No pudimos comprobar los cobros de esta venta. <Button type="button" variant="ghost" onClick={() => setRefresh((value) => value + 1)}>Reintentar</Button></> : "Comprobando cobros de la venta…"}</p> : sale?.status === "CANCELLED" ? <p>La venta está anulada; no se puede cobrar.</p> : <>
          {focused && <div className="finance-full"><PaymentMethodSelector label="Medio de pago" options={[{ id: "CASH", label: "Efectivo" }, { id: "TRANSFER", label: "Transferencia" }, { id: "CARD", label: "Tarjeta" }, { id: "MIXED", label: "Mixto" }]} value={paymentMethod} onChange={(id) => {
            setPaymentMethod(id); dirty(true);
            if (id !== "MIXED") { setCash(id === "CASH" ? String(due / 100) : ""); setTransfer(id === "TRANSFER" ? String(due / 100) : ""); setCard(id === "CARD" ? String(due / 100) : ""); }
          }} disabled={busy} /></div>}
          {(!focused || paymentMethod === "CASH" || paymentMethod === "MIXED") && <Field label="Efectivo (ARS)" inputMode="decimal" value={cash} error={cashMinor === null ? "Ingresá hasta dos decimales." : undefined} onChange={(event) => edit(setCash, event.target.value)} />}
          {(!focused || paymentMethod === "TRANSFER" || paymentMethod === "MIXED") && <Field label="Transferencia (ARS)" inputMode="decimal" value={transfer} error={transferMinor === null ? "Ingresá hasta dos decimales." : undefined} onChange={(event) => edit(setTransfer, event.target.value)} />}
          {(!focused || paymentMethod === "CARD" || paymentMethod === "MIXED") && <Field label="Tarjeta (ARS)" inputMode="decimal" value={card} error={cardMinor === null ? "Ingresá hasta dos decimales." : undefined} onChange={(event) => edit(setCard, event.target.value)} />}
          {!!cashMinor && (focused && cashSessions.length === 1 ? <p className="finance-full muted">{cashSessions[0]?.cashboxName}</p> : <Field label="Caja"><select value={cashSessionId} onChange={(event) => edit(setCashSessionId, event.target.value)}>
            <option value="">{cashReadFailed ? "No pudimos consultar la caja" : "Elegí una caja abierta"}</option>
            {cashSessions.map((session) => <option key={session.cashSessionId} value={session.cashSessionId}>{session.cashboxName}</option>)}
          </select></Field>)}
          {/* TP32 · REV-R02.04: sin caja abierta no se cobra; se ofrece abrir Caja y volver
              al mismo origen sin ejecutar el cobro por visitar la pantalla. */}
          {!!cashMinor && !cashReadFailed && cashSessions.length === 0 && <div className="finance-full notice">
            <p>No hay una caja abierta. Abrila y volvé: el cobro no se ejecuta al abrir la caja.</p>
            <Link className="button secondary" href={`/caja?returnTo=${encodeURIComponent(selfHref)}`}>Abrir caja y volver</Link>
          </div>}
          {!!transferMinor && <fieldset className="finance-payment-method finance-full"><legend>Transferencia</legend>
            <label className="check"><input type="checkbox" checked={transferAccredited} onChange={(event) => { setTransferAccredited(event.target.checked); dirty(true); }} /> Verifiqué la acreditación</label>
            {transferAccredited && <RequiredEvidence label="la transferencia" reference={transferReference} evidence={transferEvidence} onReference={(value) => edit(setTransferReference, value)} onEvidence={(value) => edit(setTransferEvidence, value)} />}
          </fieldset>}
          {!!cardMinor && <fieldset className="finance-payment-method finance-full"><legend>Tarjeta</legend>
            <Field label="Resultado tarjeta"><select value={cardConfirmed ? "CONFIRMED" : "UNKNOWN"} onChange={(event) => { setCardConfirmed(event.target.value === "CONFIRMED"); dirty(true); }}>
              <option value="UNKNOWN">Sin confirmar</option><option value="CONFIRMED">Confirmado en terminal</option>
            </select></Field>
            {cardConfirmed && <RequiredEvidence label="la terminal" reference={cardReference} evidence={cardEvidence} onReference={(value) => edit(setCardReference, value)} onEvidence={(value) => edit(setCardEvidence, value)} />}
          </fieldset>}
          {hasProduct && <label className="check finance-full"><input type="checkbox" checked={deliver} onChange={(event) => { setDeliver(event.target.checked); dirty(true); }} /> Entregar los productos cuando se confirme el cobro</label>}
          {proposed > due && <ValidationState title="Importe excede el saldo" message="El importe ingresado supera el saldo de la venta." />}
          <Button type="submit" disabled={durable.locked || proposed <= 0 || proposed > due || cashMinor === null || transferMinor === null || cardMinor === null}>Revisar cobro</Button>
        </>}
      </fieldset>
    </form>}
    {durable.error && <p className="notice error" role="alert">{durable.error}</p>}

    {unconfirmed && !recoveryId && <Button type="button" variant="secondary" onClick={() => onConsult(unconfirmed)}>Consultar último intento</Button>}
    {!focused && hasCheckout && loadState === "ready" && <section className="finance-panel" aria-label="Cobros recientes">
      <h2>Cobros recientes</h2>
      {checkouts.length === 0 && <p className="finance-empty">Todavía no hay cobros registrados.</p>}
      <div className="finance-list">{checkouts.map((checkout) => (
        <article key={checkout.id} className="finance-card" data-testid="checkout-card">
          <header><strong>{formatARS(checkout.totalMinor)}</strong><StatusPill tone={checkout.status === "DELIVERED" ? "positive" : pendingStatuses.includes(checkout.status) ? "warning" : "neutral"}>{checkoutLabels[checkout.status]}</StatusPill></header>
          <Summary items={[{ label: "Confirmado", value: formatARS(checkout.confirmedMinor) }]} />
          {checkout.incidentReason && <p className="incident">{checkout.incidentReason}</p>}
          {pendingStatuses.includes(checkout.status) && <Button type="button" variant="secondary" onClick={() => onConsult(checkout.operationId)}>Consultar intento</Button>}
          {(checkout.status === "DELIVERY_PENDING" || checkout.status === "MONEY_CONFIRMED") && checkout.confirmedMinor >= checkout.totalMinor && can("checkout.resume") &&
            <Button type="button" variant="secondary" disabled={busy} onClick={() => void resume(checkout)}>Reintentar entrega</Button>}
        </article>
      ))}</div>
    </section>}

    {review && <ModalSurface labelId="checkout-review-title" initialFocus="#checkout-review-title" className="yk-sheet finance-review" onDismiss={() => { if (!busy) setReview(null); }}>
      <h2 id="checkout-review-title" tabIndex={-1}>Revisar cobro</h2>
      <p>{sale?.lines.map((line) => line.name).join(" + ")}</p>
      <PaymentSummary items={review.components.map((component) => ({ label: methodLabels[component.method], amount: component.amountMinor }))} total={sumConfirmedAmounts(review.components)} />
      {sumConfirmedAmounts(review.components) < proposed && <p>Los medios sin verificar quedarán pendientes. Podés consultar este mismo intento después.</p>}
      {review.deliver && <p>La entrega se registra cuando se confirma el importe total de la venta.</p>}
      <div className="finance-review-actions"><Button type="button" variant="secondary" disabled={busy} onClick={() => setReview(null)}>Editar medios</Button><Button type="button" loading={busy} onClick={() => void submit()}>Confirmar cobro</Button></div>
    </ModalSurface>}
  </section>;
}
