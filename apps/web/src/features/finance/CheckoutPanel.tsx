"use client";

import { useEffect, useRef, useState } from "react";
import { createCheckoutSchema, type CheckoutSnapshot, type CreateCheckoutInput } from "@youngkingz/contracts/checkout";
import { sumConfirmedAmounts } from "@youngkingz/contracts/money";
import { Button, EmptyState, Field, StatusPill } from "@youngkingz/ui";
import { ModalSurface } from "@youngkingz/ui/interaction";
import { useStaffAccess } from "@/components/AppShell";
import { ApiError } from "@/lib/api/client";
import { financeApi, formatARS, parseARS, releaseOperationId, stableOperationId, storedOperationId, type CheckoutView, type SaleView } from "./api";

type CheckoutPanelProps = {
  can: (capability: string) => boolean;
  onChange: (message: string) => void;
  onError: (error: unknown) => void;
  onUnconfirmed: (operationId: string, message: string) => void;
  onConsult: (operationId: string) => void;
  dirty: (value: boolean) => void;
  token: number;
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

export function CheckoutPanel({ can, onChange, onError, onUnconfirmed, onConsult, dirty, token }: CheckoutPanelProps) {
  const context = useStaffAccess()?.context;
  const hasCheckout = can("checkout.create");
  const canReadCash = can("cash.open");
  const [sales, setSales] = useState<SaleView[]>([]);
  const [checkouts, setCheckouts] = useState<CheckoutView[]>([]);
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

  useEffect(() => {
    if (!hasCheckout) return;
    let active = true;
    setLoadState("loading");
    setCashReadFailed(false);
    void Promise.all([financeApi.sales(), financeApi.checkouts()]).then(([allSales, recent]) => {
      if (!active) return;
      const available = allSales.filter((sale) => sale.status !== "CANCELLED" && sale.totalMinor > 0 && sale.balance !== "SETTLED");
      const target = new URLSearchParams(window.location.search).get("sale");
      setSales(available);
      setCheckouts(recent);
      setSaleId((current) => available.some((sale) => sale.id === current) ? current
        : available.find((sale) => sale.id === target)?.id ?? available[0]?.id ?? "");
      setLoadState("ready");
    }, () => { if (active) setLoadState("error"); });

    if (canReadCash) void financeApi.cashSessions().then((items) => {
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
    return () => { active = false; };
  }, [canReadCash, hasCheckout, refresh, token]);

  const sale = sales.find((item) => item.id === saleId);
  const due = sale ? Math.max(0, sale.totalMinor - sale.settledMinor) : 0;
  const cashMinor = cash.trim() ? parseARS(cash) : 0;
  const transferMinor = transfer.trim() ? parseARS(transfer) : 0;
  const cardMinor = card.trim() ? parseARS(card) : 0;
  const proposed = (cashMinor ?? 0) + (transferMinor ?? 0) + (cardMinor ?? 0);
  const hasProduct = sale?.lines.some((line) => line.kind === "PRODUCT") ?? false;
  const existing = checkouts.find((checkout) => checkout.saleId === saleId && pendingStatuses.includes(checkout.status));
  const scope = `${context?.businessId}:${context?.roleAssignmentId}`;
  const storedAttempt = saleId ? storedOperationId(`${scope}:checkout:${saleId}`) : null;
  const verifiedPartial = !hasProduct && terminalAttempt === existing?.operationId;
  const recoveryId = storedAttempt ?? (verifiedPartial ? undefined : existing?.operationId);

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
    if (!sale || recoveryId || proposed > due || cashMinor === null || transferMinor === null || cardMinor === null) return;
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

  async function submit() {
    if (!review || pending.current) return;
    pending.current = true;
    setBusy(true);
    // La clave sólo necesita la venta. Las referencias de evidencia quedan fuera del almacenamiento local.
    const key = `${scope}:checkout:${review.saleId}`;
    let operationId: string | undefined;
    try {
      operationId = stableOperationId(key);
      const result = await financeApi.checkout(review, operationId);
      setReview(null);
      setCash(""); setTransfer(""); setCard("");
      setTransferAccredited(false); setCardConfirmed(false);
      setTransferReference(""); setTransferEvidence(""); setCardReference(""); setCardEvidence("");
      setDeliver(true);
      dirty(false);

      const uncertain = review.components.some((component) => component.method === "CARD" && component.outcome === "UNKNOWN");
      const pendingTransfer = review.components.some((component) => component.method === "TRANSFER" && !component.accredited);
      if (result.data.status === "UNKNOWN" || uncertain || pendingTransfer) {
        setUnconfirmed(operationId);
        onUnconfirmed(operationId, uncertain ? "El resultado de la tarjeta sigue incierto." : "La transferencia sigue pendiente de acreditación.");
        setRefresh((value) => value + 1);
        return;
      }
      releaseOperationId(key);
      onChange(checkoutMessage(result.data));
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
    <h2>Cobrar venta</h2>
    {hasCheckout && loadState === "loading" && <p role="status">Consultando ventas y cobros…</p>}
    {hasCheckout && loadState === "error" && <p className="notice error" role="alert">No pudimos consultar ventas y cobros. <Button type="button" variant="ghost" onClick={() => setRefresh((value) => value + 1)}>Reintentar</Button></p>}
    {hasCheckout && loadState === "ready" && sales.length === 0 && <EmptyState title="No hay ventas por cobrar" detail="Las ventas con saldo pendiente aparecerán acá." />}
    {hasCheckout && loadState === "ready" && sales.length > 0 && <form className="finance-payment" onSubmit={(event) => { event.preventDefault(); prepareReview(); }}>
      <fieldset className="finance-form" disabled={busy || undefined}>
        <legend>Venta y medios de pago</legend>
        <Field label="Venta" className="finance-full"><select value={saleId} onChange={(event) => edit(setSaleId, event.target.value)}>
          {sales.map((item) => <option key={item.id} value={item.id}>{item.lines.map((line) => line.name).join(" + ")} · {formatARS(item.totalMinor)}</option>)}
        </select></Field>
        <dl className="finance-summary finance-full"><div><dt>Saldo por cobrar</dt><dd>{formatARS(due)}</dd></div><div><dt>Importe ingresado</dt><dd>{formatARS(proposed)}</dd></div></dl>
        {recoveryId ? <div className="finance-full notice"><p>Esta venta tiene un cobro por revisar.</p><Button type="button" variant="secondary" onClick={() => onConsult(recoveryId)}>Consultar intento</Button></div> : <>
          <Field label="Efectivo (ARS)" inputMode="decimal" value={cash} error={cashMinor === null ? "Ingresá hasta dos decimales." : undefined} onChange={(event) => edit(setCash, event.target.value)} />
          <Field label="Transferencia (ARS)" inputMode="decimal" value={transfer} error={transferMinor === null ? "Ingresá hasta dos decimales." : undefined} onChange={(event) => edit(setTransfer, event.target.value)} />
          <Field label="Tarjeta (ARS)" inputMode="decimal" value={card} error={cardMinor === null ? "Ingresá hasta dos decimales." : undefined} onChange={(event) => edit(setCard, event.target.value)} />
          {!!cashMinor && <Field label="Caja"><select value={cashSessionId} onChange={(event) => edit(setCashSessionId, event.target.value)}>
            <option value="">{cashReadFailed ? "No pudimos consultar la caja" : "Elegí una caja abierta"}</option>
            {cashSessions.map((session) => <option key={session.cashSessionId} value={session.cashSessionId}>{session.cashboxName}</option>)}
          </select></Field>}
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
          {proposed > due && <p className="finance-full notice error" role="alert">El importe ingresado supera el saldo de la venta.</p>}
          <Button type="submit" disabled={proposed <= 0 || proposed > due || cashMinor === null || transferMinor === null || cardMinor === null}>Revisar cobro</Button>
        </>}
      </fieldset>
    </form>}

    {unconfirmed && !recoveryId && <Button type="button" variant="secondary" onClick={() => onConsult(unconfirmed)}>Consultar último intento</Button>}
    {hasCheckout && loadState === "ready" && <section className="finance-panel" aria-label="Cobros recientes">
      <h2>Cobros recientes</h2>
      {checkouts.length === 0 && <p className="finance-empty">Todavía no hay cobros registrados.</p>}
      <div className="finance-list">{checkouts.map((checkout) => (
        <article key={checkout.id} className="finance-card" data-testid="checkout-card">
          <header><strong>{formatARS(checkout.totalMinor)}</strong><StatusPill tone={checkout.status === "DELIVERED" ? "positive" : pendingStatuses.includes(checkout.status) ? "warning" : "neutral"}>{checkoutLabels[checkout.status]}</StatusPill></header>
          <dl><div><dt>Confirmado</dt><dd>{formatARS(checkout.confirmedMinor)}</dd></div></dl>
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
      <dl className="finance-summary">
        {review.components.map((component) => <div key={component.method}><dt>{methodLabels[component.method]}</dt><dd>{formatARS(component.amountMinor)}</dd></div>)}
        <div><dt>A registrar como confirmado</dt><dd>{formatARS(sumConfirmedAmounts(review.components))}</dd></div>
      </dl>
      {sumConfirmedAmounts(review.components) < proposed && <p>Los medios sin verificar quedarán pendientes. Podés consultar este mismo intento después.</p>}
      {review.deliver && <p>La entrega se registra cuando se confirma el importe total de la venta.</p>}
      <div className="finance-review-actions"><Button type="button" variant="secondary" disabled={busy} onClick={() => setReview(null)}>Editar medios</Button><Button type="button" loading={busy} onClick={() => void submit()}>Confirmar cobro</Button></div>
    </ModalSurface>}
  </section>;
}
