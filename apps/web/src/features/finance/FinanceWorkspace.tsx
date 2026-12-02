"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button, EmptyState, Field, StatusPill } from "@youngkingz/ui";
import { ModalSurface } from "@youngkingz/ui/interaction";
import { useStaffAccess } from "@/components/AppShell";
import { useDirtyGuard } from "@/features/catalog/useDirtyGuard";
import { ApiError } from "@/lib/api/client";
import { formatInstant } from "@/features/reporting/format";
import {
  financeApi, formatARS, parseARS, releaseCheckoutAttempt, releaseOperationId, stableOperationId,
  type AttemptView, type CashSnapshot, type CorrectionView,
  type MoneyView, type ObligationView, type SaleView
} from "./api";
import { CheckoutPanel } from "./CheckoutPanel";
import "./finance.css";

/**
 * H05 · Superficie operativa Owner/Receptionist.
 *
 * Reglas de UX congeladas aplicadas:
 *  · NUNCA se muestra éxito antes de la confirmación real del servidor.
 *  · El `operation_id` es estable y se conserva en reintentos y recargas.
 *  · UNKNOWN se muestra de forma inequívoca (S33) y se consulta por id sin
 *    disparar un segundo cobro.
 *  · Los importes y saldos son derivados de hechos reales del servidor.
 *  · Las acciones se ocultan si el Actor no tiene la capability efectiva.
 */
export type FinanceView = "CAJA" | "VENTAS" | "COBRO" | "OBLIGACIONES" | "CORRECCIONES" | "S33";

type Status = { kind: "idle" | "loading" | "success" | "error" | "unknown"; message: string; operationId?: string };

const VIEW_LABEL: Record<FinanceView, string> = {
  CAJA: "Caja", VENTAS: "Ventas", COBRO: "Cobros",
  OBLIGACIONES: "Obligaciones", CORRECCIONES: "Correcciones", S33: "Cobro incierto"
};

export function FinanceWorkspace({ initialView = "CAJA", embedded = false }: { initialView?: FinanceView; embedded?: boolean }) {
  const [view, setView] = useState<FinanceView>(initialView);
  const context = useStaffAccess()?.context;
  const [status, setStatus] = useState<Status>({ kind: "idle", message: "" });
  const [dirty, setDirty] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);
  const router = useRouter();

  const can = useCallback((capability: string) => Boolean(context?.capabilities.includes(capability)), [context]);

  useDirtyGuard(dirty);

  const changeView = (next: FinanceView) => {
    if (dirty && !window.confirm("Tenés cambios sin guardar. ¿Querés salir de esta pantalla?")) return;
    setDirty(false);
    setStatus({ kind: "idle", message: "" });
    setView(next);
  };

  function reportSuccess(message: string, operationId?: string) {
    if (operationId) releaseOperationId(operationId);
    setDirty(false);
    setStatus({ kind: "success", message, operationId });
    setReloadToken((token) => token + 1);
  }

  function reportError(error: unknown, operationId?: string) {
    if (error instanceof ApiError && error.code === "EXTERNAL_OUTCOME_UNKNOWN") {
      setStatus({ kind: "unknown", message: "Resultado desconocido: consultá el intento original antes de reintentar.", operationId });
      return;
    }
    const message = error instanceof Error ? error.message : "No se pudo completar la operación";
    setStatus({ kind: "error", message, operationId });
  }

  function reportUnconfirmed(operationId: string, message: string) {
    window.sessionStorage.setItem("yk-h05-last-attempt", operationId);
    setStatus({ kind: "unknown", message, operationId });
  }

  function consultAttempt(operationId: string) {
    window.sessionStorage.setItem("yk-h05-last-attempt", operationId);
    setView("S33");
    setDirty(false);
    router.push("/cobro-incierto");
  }

  const nav = (Object.keys(VIEW_LABEL) as FinanceView[]).filter((item) => {
    if (item === "CAJA") return can("cash.open") || can("cash.close");
    if (item === "VENTAS") return can("sales.create");
    if (item === "COBRO") return can("checkout.create") || can("money.create");
    if (item === "OBLIGACIONES") return can("obligations.manage") || can("obligations.pay");
    if (item === "CORRECCIONES") return can("corrections.create") || can("money.refund");
    return true; // S33 siempre accesible para consultar el intento original
  });

  return (
    <div className={embedded ? "finance-embedded" : "finance"} data-testid={embedded ? undefined : "finance-workspace"}>
      {!embedded && <><header className="finance-header">
        <h1>{context?.role === "OWNER" ? "Finanzas" : VIEW_LABEL[view]}</h1>
        <span className="sr-only" data-testid="finance-role">{context?.role}</span>
      </header>

      <nav className="yk-segments finance-tabs" aria-label="Secciones financieras">
        {nav.map((item) => (
          <button key={item} type="button" className={view === item ? "active" : ""}
            aria-current={view === item ? "page" : undefined} onClick={() => changeView(item)}>
            {VIEW_LABEL[item]}
          </button>
        ))}
      </nav></>}

      <div className={`finance-status ${status.kind}`} role="status" aria-live="polite" data-testid="finance-status">
        {status.kind !== "idle" && <span>{status.message}</span>}
        {status.operationId && status.kind === "unknown" && (
          <Button type="button" variant="secondary" onClick={() => { if (status.operationId) consultAttempt(status.operationId); }}>
            Consultar intento original
          </Button>
        )}
      </div>

      {view === "CAJA" && <CashPanel can={can} onChange={reportSuccess} onError={reportError} dirty={setDirty} token={reloadToken} />}
      {view === "VENTAS" && <SalesPanel can={can} onChange={reportSuccess} onError={reportError} dirty={setDirty} token={reloadToken} />}
      {view === "COBRO" && <CheckoutPanel can={can} onChange={reportSuccess} onError={reportError} onUnconfirmed={reportUnconfirmed} onConsult={consultAttempt} dirty={setDirty} token={reloadToken} />}
      {view === "OBLIGACIONES" && <ObligationsPanel can={can} onChange={reportSuccess} onError={reportError} dirty={setDirty} token={reloadToken} />}
      {view === "CORRECCIONES" && <CorrectionsPanel can={can} onChange={reportSuccess} onError={reportError} dirty={setDirty} token={reloadToken} />}
      {view === "S33" && <UnknownPanel can={can} onError={reportError} />}
    </div>
  );
}

type PanelProps = {
  can: (capability: string) => boolean;
  onChange: (message: string, operationId?: string) => void;
  onError: (error: unknown, operationId?: string) => void;
  dirty: (value: boolean) => void;
  token: number;
};

/* ─────────────────────────────── CAJA ─────────────────────────────── */

function CashPanel({ can, onChange, onError, dirty, token }: PanelProps) {
  const context = useStaffAccess()?.context;
  const [sessions, setSessions] = useState<Awaited<ReturnType<typeof financeApi.cashSessions>>>([]);
  const [fund, setFund] = useState("");
  const [drafts, setDrafts] = useState<Record<string, { counted?: string; reason?: string; amount?: string; concept?: string; type?: "INCOME" | "EXPENSE" }>>({});
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">("loading");
  const [busy, setBusy] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  const pending = useRef(false);

  const load = useCallback(async () => {
    setLoadState("loading");
    try {
      setSessions(await financeApi.cashSessions());
      setLoadState("ready");
    } catch {
      setLoadState("error");
    }
  }, []);
  useEffect(() => { void load(); }, [load, token]);

  async function execute(key: string, action: (id: string) => Promise<string>) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    const operationKey = `${context?.businessId}:${context?.roleAssignmentId}:${key}`;
    let operationId: string | undefined;
    try {
      operationId = stableOperationId(operationKey);
      const result = await action(operationId);
      releaseOperationId(operationKey);
      onChange(result, operationId);
    } catch (error) {
      onError(error, operationId);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  const openingMinor = parseARS(fund);
  const hasOpen = sessions.some((session) => session.status === "OPEN");
  const defaultOpen = sessions.some((session) => session.status === "OPEN" && session.cashboxName === "Caja principal");
  const opened = sessions.filter((session) => session.status === "OPEN");
  const history = sessions.filter((session) => session.status === "CLOSED");

  const editDraft = (id: string, patch: (typeof drafts)[string]) => {
    setDrafts((current) => ({ ...current, [id]: { ...current[id], ...patch } }));
    dirty(true);
  };

  const openSession = () => {
    if (openingMinor === null) return;
    void execute("cash-open", async (operationId) => {
      const result = await financeApi.openCash({ openingAmountMinor: openingMinor }, operationId);
      setFund("");
      return result.replayed ? "La caja ya estaba abierta." : "Caja abierta.";
    });
  };

  const closeSession = (session: (typeof sessions)[number], countedMinor: number, reason: string) => {
    void execute(`cash-close-${session.cashSessionId}-${session.revision}-${countedMinor}-${reason}`, async (operationId) => {
      const result = await financeApi.closeCash(session.cashSessionId, {
        countedAmountMinor: countedMinor, expectedRevision: session.revision, reason: reason || undefined
      }, operationId);
      setDrafts((current) => ({ ...current, [session.cashSessionId]: {} }));
      return `Caja cerrada. ${cashDifference(result.data.differenceMinor)}.`;
    });
  };

  const addMovement = (session: (typeof sessions)[number], movementMinor: number, type: "INCOME" | "EXPENSE", concept: string) => {
    void execute(`cash-movement-${session.cashSessionId}-${type}-${movementMinor}-${concept}`, async (operationId) => {
      await financeApi.cashMovement({ cashSessionId: session.cashSessionId, type, amountMinor: movementMinor, reason: concept }, operationId);
      setDrafts((current) => ({ ...current, [session.cashSessionId]: { ...current[session.cashSessionId], amount: "", concept: "" } }));
      return "Movimiento de efectivo registrado.";
    });
  };

  return (
    <section className="finance-panel" data-testid="cash-panel">
      <h2>{loadState === "ready" ? hasOpen ? "Caja abierta" : "Caja cerrada" : "Sesión de caja"}</h2>
      {loadState === "loading" && <p role="status">Consultando la caja…</p>}
      {loadState === "error" && <p className="notice error" role="alert">No pudimos consultar la caja. <Button variant="ghost" type="button" onClick={() => void load()}>Reintentar</Button></p>}
      {loadState === "ready" && !defaultOpen && can("cash.open") && <div className="finance-form">
        <Field label="Fondo inicial (ARS)" inputMode="decimal" value={fund} disabled={busy} onChange={(event) => { setFund(event.target.value); dirty(true); }} />
        <Button type="button" loading={busy} disabled={openingMinor === null} onClick={openSession}>Abrir caja</Button>
      </div>}
      {loadState === "ready" && opened.map((session) => {
        const id = session.cashSessionId;
        const draft = drafts[id];
        const counted = parseARS(draft?.counted ?? "");
        const movement = parseARS(draft?.amount ?? "");
        const difference = counted === null ? null : counted - session.currentExpectedMinor;
        const reasonRequired = counted === 0 || (difference !== null && difference !== 0);
        const reason = draft?.reason?.trim() ?? "";
        const concept = draft?.concept?.trim() ?? "";
        return <article key={id} className="finance-card finance-cash-open" data-testid="cash-session">
          <header><strong>{session.cashboxName}</strong><StatusPill tone="positive">Abierta</StatusPill></header>
          <dl className="finance-summary">
            <div><dt>Efectivo esperado</dt><dd>{formatARS(session.currentExpectedMinor)}</dd></div>
            <div><dt>Fondo inicial</dt><dd>{formatARS(session.openingAmountMinor)}</dd></div>
          </dl>
          <Button type="button" variant="secondary" onClick={() => setDetailId(id)}>Ver movimientos</Button>
          {can("cash.close") && <fieldset className="finance-form" disabled={busy}>
            <legend>Conteo y cierre</legend>
            <Field label="Conteo (ARS)" inputMode="decimal" value={draft?.counted ?? ""} onChange={(event) => editDraft(id, { counted: event.target.value })} />
            <Field label={reasonRequired ? "Motivo obligatorio" : "Motivo (opcional)"} value={draft?.reason ?? ""} maxLength={500}
              onChange={(event) => editDraft(id, { reason: event.target.value })} />
            {difference !== null && <p className="finance-full finance-hint" role="status">{cashDifference(difference)}{counted === 0 ? ". El conteo en cero requiere un motivo." : ""}</p>}
            <Button type="button" disabled={counted === null || ((reasonRequired || !!reason) && reason.length < 3)} onClick={() => { if (counted !== null) closeSession(session, counted, reason); }}>Cerrar caja</Button>
          </fieldset>}
          {can("cash.movement.create") && <fieldset className="finance-form" disabled={busy}>
            <legend>Movimiento manual</legend>
            <Field label="Tipo de movimiento"><select value={draft?.type ?? "INCOME"} onChange={(event) => editDraft(id, { type: event.target.value === "EXPENSE" ? "EXPENSE" : "INCOME" })}>
              <option value="INCOME">Ingreso de efectivo</option><option value="EXPENSE">Salida de efectivo</option>
            </select></Field>
            <Field label="Importe del movimiento (ARS)" inputMode="decimal" value={draft?.amount ?? ""} onChange={(event) => editDraft(id, { amount: event.target.value })} />
            <Field label="Concepto" value={draft?.concept ?? ""} maxLength={500} onChange={(event) => editDraft(id, { concept: event.target.value })} />
            <Button type="button" variant="secondary" disabled={!movement || concept.length < 3} onClick={() => { if (movement) addMovement(session, movement, draft?.type ?? "INCOME", concept); }}>Registrar movimiento</Button>
          </fieldset>}
        </article>;
      })}
      {loadState === "ready" && <section className="finance-panel" aria-label="Historial de caja">
        <h2>Historial de caja</h2>
        {history.length === 0 && <p className="finance-empty">Todavía no hay sesiones cerradas.</p>}
        <div className="finance-list">{history.map((session) => <article key={session.cashSessionId} className="finance-card" data-testid="cash-session">
          <header><strong>{session.cashboxName}</strong><StatusPill>Cerrada</StatusPill></header>
          <p className="finance-hint">{formatInstant(session.closedAt)}</p>
          <p>{cashDifference(session.differenceMinor)}</p>
          <Button type="button" variant="secondary" onClick={() => setDetailId(session.cashSessionId)}>Ver sesión</Button>
        </article>)}</div>
      </section>}
      {detailId && <CashDetail id={detailId} onDismiss={() => setDetailId(null)} />}
    </section>
  );
}

function cashDifference(value: number | null) {
  if (value === null) return "Diferencia sin informar";
  if (value === 0) return "Sin diferencia";
  return `${value > 0 ? "Sobrante" : "Faltante"} de ${formatARS(Math.abs(value))}`;
}

const cashMovementLabel: Record<string, string> = { INCOME: "Ingreso", EXPENSE: "Salida", CHANGE: "Vuelto", SALE_CASH: "Cobro en efectivo" };

function CashDetail({ id, onDismiss }: { id: string; onDismiss: () => void }) {
  const [snapshot, setSnapshot] = useState<CashSnapshot>();
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    setFailed(false);
    void financeApi.cashSnapshot(id).then((value) => { if (active) setSnapshot(value); }, () => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [id, retry]);
  return <ModalSurface labelId="cash-detail-title" initialFocus="#cash-detail-title" className="yk-sheet finance-review" onDismiss={onDismiss}>
    <h2 id="cash-detail-title" tabIndex={-1}>Detalle de caja</h2>
    {failed && <p className="notice error" role="alert">No pudimos consultar la sesión. <Button type="button" variant="ghost" onClick={() => setRetry((value) => value + 1)}>Reintentar</Button></p>}
    {!failed && !snapshot && <p role="status">Consultando movimientos…</p>}
    {snapshot && <>
      <dl className="finance-summary">
        <div><dt>Apertura</dt><dd>{formatInstant(snapshot.openedAt)}</dd></div>
        <div><dt>Fondo inicial</dt><dd>{formatARS(snapshot.openingAmountMinor)}</dd></div>
        <div><dt>Efectivo esperado</dt><dd>{formatARS(snapshot.expectedAmountMinor)}</dd></div>
        {snapshot.status === "CLOSED" && <>
          <div><dt>Cierre</dt><dd>{formatInstant(snapshot.closedAt)}</dd></div>
          <div><dt>Conteo</dt><dd>{formatARS(snapshot.countedAmountMinor)}</dd></div>
          <div><dt>Diferencia</dt><dd>{cashDifference(snapshot.differenceMinor)}</dd></div>
          {snapshot.reason && <div><dt>Motivo</dt><dd>{snapshot.reason}</dd></div>}
        </>}
      </dl>
      <h3>Movimientos de efectivo</h3>
      {snapshot.movements.length === 0 ? <p className="finance-hint">La sesión todavía no tiene movimientos.</p> : <ul className="finance-cash-movements">{snapshot.movements.map((movement) => {
        const label = cashMovementLabel[movement.type] ?? "Movimiento";
        return <li key={movement.id}>
          <span><strong>{label}</strong><small>{movement.reason && movement.reason !== label ? `${movement.reason} · ` : ""}{formatInstant(movement.createdAt)}</small></span>
          <strong>{formatARS(["INCOME", "SALE_CASH"].includes(movement.type) ? movement.amountMinor : -movement.amountMinor)}</strong>
        </li>;
      })}</ul>}
    </>}
    <Button type="button" variant="secondary" onClick={onDismiss}>Cerrar detalle</Button>
  </ModalSurface>;
}

/* ─────────────────────────────── VENTAS ───────────────────────────── */

function SalesPanel({ can, onChange, onError, dirty, token }: PanelProps) {
  const [sales, setSales] = useState<Array<SaleView & { settledMinor: number }>>([]);
  const [inventory, setInventory] = useState<{ items: Array<{ sku: string; name: string; priceMinor: number | null; sellable: number }>; locations: Array<{ id: string; name: string }> }>({ items: [], locations: [] });
  const [sku, setSku] = useState("");
  const [locationId, setLocationId] = useState("");
  const [quantity, setQuantity] = useState("1");

  const load = useCallback(() => {
    financeApi.sales().then(setSales).catch(() => setSales([]));
    financeApi.inventory().then((snapshot) => {
      setInventory(snapshot);
      setSku((current) => current || snapshot.items[0]?.sku || "");
      setLocationId((current) => current || snapshot.locations[0]?.id || "");
    }).catch(() => undefined);
  }, []);
  useEffect(() => { load(); }, [load, token]);

  const create = async () => {
    const item = inventory.items.find((entry) => entry.sku === sku);
    if (!item || item.priceMinor === null) { onError(new Error("Elegí un artículo con precio vigente.")); return; }
    const operationId = stableOperationId(`sale-${sku}-${quantity}-${locationId}`);
    try {
      const result = await financeApi.createSale({
        lines: [{ kind: "PRODUCT", sku, locationId, name: item.name, quantity: Number(quantity), unitPriceMinor: item.priceMinor, discountMinor: 0 }]
      }, operationId);
      onChange(result.replayed ? "Venta ya registrada (replay)." : "Venta creada en borrador.", operationId);
      load();
    } catch (error) { onError(error, operationId); }
  };

  const confirm = async (sale: SaleView) => {
    const operationId = stableOperationId(`sale-confirm-${sale.id}`);
    try {
      await financeApi.confirmSale(sale.id, { expectedRevision: sale.revision, acceptPriceChanges: false }, operationId);
      onChange("Venta confirmada.", operationId); load();
    } catch (error) { onError(error, operationId); }
  };

  const cancel = async (sale: SaleView) => {
    const reason = window.prompt("Motivo de la anulación (obligatorio):");
    if (!reason) return;
    const operationId = stableOperationId(`sale-cancel-${sale.id}`);
    try {
      await financeApi.cancelSale(sale.id, { reason, expectedRevision: sale.revision }, operationId);
      onChange("Venta anulada con motivo.", operationId); load();
    } catch (error) { onError(error, operationId); }
  };

  return (
    <section className="finance-panel" data-testid="sales-panel">
      <h2>Ventas</h2>
      {can("sales.create") && <div className="finance-form">
        <label>Artículo <select value={sku} onChange={(event) => { setSku(event.target.value); dirty(true); }}>
          {inventory.items.length === 0 && <option value="">Sin artículos disponibles</option>}
          {inventory.items.map((item) => <option key={item.sku} value={item.sku}>{item.name} · {formatARS(item.priceMinor)} · {item.sellable} u.</option>)}
        </select></label>
        <label>Ubicación <select value={locationId} onChange={(event) => { setLocationId(event.target.value); dirty(true); }}>
          {inventory.locations.map((location) => <option key={location.id} value={location.id}>{location.name}</option>)}
        </select></label>
        <label>Cantidad <input inputMode="numeric" value={quantity} onChange={(event) => { setQuantity(event.target.value); dirty(true); }} /></label>
        <button type="button" onClick={create}>Crear venta</button>
      </div>}
      <div className="finance-list">
        {sales.length === 0 && <p className="finance-empty">Todavía no hay ventas.</p>}
        {sales.map((sale) => (
          <article key={sale.id} className="finance-card" data-testid="sale-card">
            <header><strong>{sale.lines.map((line) => line.name).join(" + ") || "Venta"}</strong><span className={`pill ${sale.balance.toLowerCase()}`}>{sale.balance}</span></header>
            <dl>
              <div><dt>Total</dt><dd>{formatARS(sale.totalMinor)}</dd></div>
              <div><dt>Cobrado</dt><dd>{formatARS(sale.settledMinor)}</dd></div>
              <div><dt>Origen</dt><dd>{sale.source}</dd></div>
            </dl>
            <div className="finance-actions">
              {sale.status === "DRAFT" && can("sales.confirm") && <button type="button" onClick={() => confirm(sale)}>Confirmar</button>}
              {sale.status === "CONFIRMED" && sale.balance !== "SETTLED" && can("checkout.create") && (
                <Link className="button secondary" href={`/cobro?sale=${sale.id}`}>Cobrar venta</Link>
              )}
              {sale.status !== "CANCELLED" && can("sales.cancel") && <button type="button" className="danger" onClick={() => cancel(sale)}>Anular</button>}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

/* ────────────────────────── OBLIGACIONES ───────────────────────────── */

function ObligationsPanel({ can, onChange, onError, dirty, token }: PanelProps) {
  const [obligations, setObligations] = useState<ObligationView[]>([]);
  const [money, setMoney] = useState<MoneyView[]>([]);
  const [title, setTitle] = useState("");
  const [counterparty, setCounterparty] = useState("");
  const [amount, setAmount] = useState("");
  const [paymentSources, setPaymentSources] = useState<Record<string, string>>({});
  const [filter, setFilter] = useState<ObligationView["kind"] | "ALL">("ALL");
  const [detailId, setDetailId] = useState<string | null>(null);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">("loading");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    setLoadState("loading");
    void financeApi.obligations(filter).then((items) => {
      if (active) { setObligations(items); setLoadState("ready"); }
    }, () => { if (active) setLoadState("error"); });
    return () => { active = false; };
  }, [filter, retry, token]);

  const canReadMoney = can("money.create");
  useEffect(() => {
    if (!canReadMoney) return;
    let active = true;
    void financeApi.moneyOperations().then((items) => {
      if (active) setMoney(items.filter((item) => item.kind === "PAYMENT" && item.status === "SUCCEEDED" && item.availableMinor > 0));
    }, () => { if (active) setMoney([]); });
    return () => { active = false; };
  }, [canReadMoney, token]);

  const create = async () => {
    const operationId = stableOperationId(`obligation-${title}-${counterparty}-${amount}`);
    try {
      await financeApi.createObligation({
        kind: "PAYABLE", title, counterpartyName: counterparty,
        ...(amount ? { amountMinor: Number(amount) } : {})
      }, operationId);
      onChange(amount ? "Obligación registrada." : "Obligación registrada con importe desconocido (no es cero).", operationId);
      setTitle(""); setCounterparty(""); setAmount("");
    } catch (error) { onError(error, operationId); }
  };

  const pay = async (obligation: ObligationView) => {
    const sourceId = paymentSources[obligation.id];
    const operationId = stableOperationId(`obligation-pay-${obligation.id}-${sourceId}`);
    try {
      const source = money.find((item) => item.id === sourceId);
      if (!source) throw new Error("Elegí una operación de dinero confirmado.");
      const balance = obligation.balanceMinor ?? source.availableMinor;
      await financeApi.payObligation(obligation.id, { moneyOperationId: source.id, amountMinor: Math.min(balance, source.availableMinor) }, operationId);
      onChange(obligation.kind === "RECEIVABLE" ? "Cobro aplicado sobre dinero ya confirmado." : "Pago aplicado sobre dinero ya confirmado.", operationId);
    } catch (error) { onError(error, operationId); }
  };

  return (
    <section className="finance-panel" data-testid="obligations-panel">
      <h2>Obligaciones</h2>
      <div className="yk-segments" role="group" aria-label="Filtrar obligaciones">
        {obligationFilters.map(({ value, label }) => <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}>{label}</button>)}
      </div>
      {can("obligations.manage") && <div className="finance-form">
        <label>Concepto <input value={title} onChange={(event) => { setTitle(event.target.value); dirty(true); }} /></label>
        <label>Contraparte <input value={counterparty} onChange={(event) => { setCounterparty(event.target.value); dirty(true); }} /></label>
        <label>Importe (vacío = desconocido) <input inputMode="numeric" value={amount} onChange={(event) => { setAmount(event.target.value); dirty(true); }} /></label>
        <button type="button" onClick={create}>Registrar obligación</button>
      </div>}
      {loadState === "loading" && <p role="status">Consultando obligaciones…</p>}
      {loadState === "error" && <p className="notice error" role="alert">No pudimos consultar las obligaciones. <Button type="button" variant="ghost" onClick={() => setRetry((value) => value + 1)}>Reintentar</Button></p>}
      {loadState === "ready" && obligations.length === 0 && <EmptyState title="Sin obligaciones" detail="No hay cuentas para este filtro." />}
      {loadState === "ready" && <div className="finance-list">
        {obligations.map((obligation) => (
          <article key={obligation.id} className="finance-card" data-testid="obligation-card">
            <header><strong>{obligation.title}</strong><StatusPill tone={obligation.status === "SETTLED" ? "positive" : "neutral"}>{obligationStatus[obligation.status] ?? "Estado sin informar"}</StatusPill></header>
            <dl>
              <div><dt>Tipo</dt><dd>{obligation.kind === "RECEIVABLE" ? "Por cobrar" : "Por pagar"}</dd></div>
              <div><dt>Contraparte</dt><dd>{obligation.counterpartyName}</dd></div>
              <div><dt>Vencimiento</dt><dd>{obligation.dueDate ?? "Sin fecha"}</dd></div>
              <div><dt>Saldo</dt><dd>{obligation.balanceMinor === null ? "Por confirmar" : formatARS(obligation.balanceMinor)}</dd></div>
            </dl>
            {can("obligations.manage") && <Button type="button" variant="secondary" onClick={() => setDetailId(obligation.id)}>Ver obligación</Button>}
            {can("obligations.pay") && ["OPEN", "PARTIAL"].includes(obligation.status) && <div className="finance-form">
              <label>Dinero confirmado <select value={paymentSources[obligation.id] ?? ""} onChange={(event) => { const id = event.target.value; setPaymentSources((sources) => ({ ...sources, [obligation.id]: id })); dirty(true); }}>
                <option value="">Elegir operación</option>
                {money.map((item) => <option key={item.id} value={item.id}>{formatARS(item.availableMinor)} disponible</option>)}
              </select></label>
              <button type="button" onClick={() => pay(obligation)}>{obligation.kind === "RECEIVABLE" ? "Aplicar cobro" : "Aplicar pago"}</button>
            </div>}
          </article>
        ))}
      </div>}
      {detailId && <ObligationDetail id={detailId} onDismiss={() => setDetailId(null)} />}
    </section>
  );
}

const obligationStatus: Record<string, string> = { OPEN: "Abierta", PARTIAL: "Pago parcial", SETTLED: "Saldada", CANCELLED: "Anulada" };
const obligationFilters = [
  { value: "ALL", label: "Todas" }, { value: "RECEIVABLE", label: "Por cobrar" }, { value: "PAYABLE", label: "Por pagar" },
] as const;

function ObligationDetail({ id, onDismiss }: { id: string; onDismiss: () => void }) {
  const [detail, setDetail] = useState<Awaited<ReturnType<typeof financeApi.obligation>>>();
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    setFailed(false);
    void financeApi.obligation(id).then((value) => { if (active) setDetail(value); }, () => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [id, retry]);
  return <ModalSurface labelId="obligation-title" initialFocus="#obligation-title" className="yk-sheet finance-review" onDismiss={onDismiss}>
    <h2 id="obligation-title" tabIndex={-1}>Detalle de obligación</h2>
    {!failed && !detail && <p role="status">Consultando obligación…</p>}
    {failed && <p className="notice error" role="alert">No pudimos consultar el detalle. <Button type="button" variant="ghost" onClick={() => setRetry((value) => value + 1)}>Reintentar</Button></p>}
    {detail && <>
      <h3>{detail.title}</h3>
      <p>{detail.counterpartyName} · {detail.kind === "RECEIVABLE" ? "Por cobrar" : "Por pagar"}</p>
      <dl className="finance-summary">
        <div><dt>Importe</dt><dd>{detail.amountMinor === null ? "Por confirmar" : formatARS(detail.amountMinor)}</dd></div>
        <div><dt>Importe aplicado</dt><dd>{formatARS(detail.settledMinor)}</dd></div>
        <div><dt>Saldo</dt><dd>{detail.balanceMinor === null ? "Por confirmar" : formatARS(detail.balanceMinor)}</dd></div>
        <div><dt>Vencimiento</dt><dd>{detail.dueDate ?? "Sin fecha"}</dd></div>
      </dl>
      {detail.note && <p>{detail.note}</p>}
      <h3>Operaciones aplicadas</h3>
      {detail.payments.length === 0 ? <p>La obligación todavía no tiene operaciones aplicadas.</p> : <ul className="finance-cash-movements">
        {detail.payments.map((item) => <li key={item.id}><span>{formatInstant(item.createdAt)}</span><strong>{formatARS(item.amountMinor)}</strong></li>)}
      </ul>}
    </>}
    <Button type="button" variant="secondary" onClick={onDismiss}>Cerrar detalle</Button>
  </ModalSurface>;
}

/* ─────────────────────────── CORRECCIONES ──────────────────────────── */

function CorrectionsPanel({ can, onChange, onError, dirty, token }: PanelProps) {
  const [corrections, setCorrections] = useState<CorrectionView[]>([]);
  const [money, setMoney] = useState<MoneyView[]>([]);
  const [target, setTarget] = useState("");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [evidence, setEvidence] = useState("");
  const [cashSessionId, setCashSessionId] = useState("");
  const [source, setSource] = useState<MoneyView | null>(null);
  const [componentAmounts, setComponentAmounts] = useState<Record<string, string>>({});
  const [allocationAmounts, setAllocationAmounts] = useState<Record<string, string>>({});

  useEffect(() => {
    setSource(null); setComponentAmounts({}); setAllocationAmounts({});
    if (!target) return;
    let active = true;
    financeApi.moneyOperation(target).then((item) => { if (active) setSource(item); }).catch(onError);
    return () => { active = false; };
  }, [target, token]);

  const load = useCallback(() => {
    financeApi.corrections().then(setCorrections).catch(() => setCorrections([]));
    financeApi.moneyOperations().then((items) => { setMoney(items.filter((item) => item.kind === "PAYMENT" && item.confirmedMinor - item.refundedMinor > 0)); }).catch(() => undefined);
  }, []);
  useEffect(() => { load(); }, [load, token]);

  const refund = async () => {
    const components = Object.entries(componentAmounts).filter(([, value]) => value !== "" && Number(value) !== 0)
      .map(([originalComponentId, value]) => ({ originalComponentId, amountMinor: Number(value) }));
    const attributions = Object.entries(allocationAmounts).filter(([, value]) => value !== "" && Number(value) !== 0)
      .map(([key, value]) => ({ ...(key === "unallocated" ? {} : { originalAllocationId: key }), amountMinor: Number(value) }));
    const body = { amountMinor: Number(amount), reason, evidenceReference: evidence || undefined,
      cashSessionId: cashSessionId || undefined, components: components.length ? components : undefined,
      attributions: attributions.length ? attributions : undefined };
    const operationId = stableOperationId(`refund-${target}-${JSON.stringify(body)}`);
    try {
      await financeApi.refund(target, body, operationId);
      onChange("Refund registrado como operación nueva; original conservado.", operationId);
      setAmount(""); setReason(""); setEvidence(""); setComponentAmounts({}); setAllocationAmounts({}); load();
    } catch (error) { onError(error, operationId); }
  };

  return (
    <section className="finance-panel" data-testid="corrections-panel">
      <h2>Correcciones y refunds</h2>
      {can("money.refund") && <div className="finance-form">
        <label>Cobro original <select value={target} onChange={(event) => { setTarget(event.target.value); dirty(true); }}>
          <option value="">Elegir cobro</option>
          {money.map((item) => <option key={item.id} value={item.id}>Cobro {item.id} · operation_id {item.operationId} · {formatARS(item.confirmedMinor - item.refundedMinor)} disponible</option>)}
        </select></label>
        <label>Importe <input inputMode="numeric" value={amount} onChange={(event) => { setAmount(event.target.value); dirty(true); }} /></label>
        <label>Motivo <input value={reason} onChange={(event) => { setReason(event.target.value); dirty(true); }} /></label>
        <label>Evidencia del reintegro (CASH: comprobante; externo: referencia y evidencia verificables) <input value={evidence} onChange={(event) => { setEvidence(event.target.value); dirty(true); }} /></label>
        <label>UUID de sesión de caja vigente (sólo CASH) <input value={cashSessionId} onChange={(event) => { setCashSessionId(event.target.value); dirty(true); }} /></label>
        {source && <fieldset><legend>Orígenes canónicos — importes en unidades menores</legend>
          <p>Parciales mixtos y destinos múltiples requieren selección explícita. No se prorratea ni cambia el medio. Los importes originales no descuentan devoluciones previas; el servidor valida remanentes.</p>
          {source.components.map((component) => <label key={component.id}>
            {component.method} · {component.id} · original {formatARS(component.amountMinor)}
            <input inputMode="numeric" aria-label={`Devolver componente ${component.id}`} value={componentAmounts[component.id] ?? ""}
              onChange={(event) => { setComponentAmounts((values) => ({ ...values, [component.id]: event.target.value })); dirty(true); }} />
          </label>)}
          {source.allocations.map((allocation) => <label key={allocation.id}>
            {allocation.targetType} · destino {allocation.targetId} · asignación {allocation.id} · original {formatARS(allocation.amountMinor)}
            <input inputMode="numeric" aria-label={`Devolver asignación ${allocation.id}`} value={allocationAmounts[allocation.id] ?? ""}
              onChange={(event) => { setAllocationAmounts((values) => ({ ...values, [allocation.id]: event.target.value })); dirty(true); }} />
          </label>)}
          <label>Saldo NO asignado (explícito)
            <input inputMode="numeric" value={allocationAmounts.unallocated ?? ""}
              onChange={(event) => { setAllocationAmounts((values) => ({ ...values, unallocated: event.target.value })); dirty(true); }} />
          </label>
        </fieldset>}
        <button type="button" onClick={refund}>Registrar refund</button>
      </div>}
      <div className="finance-list">
        {corrections.length === 0 && <p className="finance-empty">Todavía no hay correcciones.</p>}
        {corrections.map((correction) => (
          <article key={correction.id} className="finance-card" data-testid="correction-card">
            <header><strong>{correction.type}</strong><span className={`pill ${correction.status.toLowerCase()}`}>{correction.status}</span></header>
            <p>{correction.reason}</p>
            <details><summary>Historial antes / después</summary><pre>{JSON.stringify({ before: correction.before, after: correction.after }, null, 2)}</pre></details>
          </article>
        ))}
      </div>
    </section>
  );
}

/* ──────────────────────────── S33 UNKNOWN ──────────────────────────── */

function UnknownPanel({ can, onError }: { can: (capability: string) => boolean; onError: (error: unknown) => void }) {
  const context = useStaffAccess()?.context;
  const [operationId, setOperationId] = useState(() => {
    if (typeof window === "undefined") return "";
    return window.sessionStorage.getItem("yk-h05-last-attempt") ?? "";
  });
  const [attempt, setAttempt] = useState<AttemptView | null>(null);
  const [evidence, setEvidence] = useState("");
  const [verdict, setVerdict] = useState<"" | "SUCCEEDED" | "PROVEN_FAILED">("");
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);

  async function readAttempt(id: string) {
    const result = await financeApi.operationStatus(id);
    if (result.status === "SUCCEEDED" || result.status === "FAILED") {
      releaseCheckoutAttempt(`${context?.businessId}:${context?.roleAssignmentId}`, id);
    }
    setAttempt(result);
  }

  const query = async () => {
    if (pending.current || !operationId.trim()) return;
    pending.current = true;
    setBusy(true);
    try { await readAttempt(operationId.trim()); }
    catch (error) { onError(error); }
    finally { pending.current = false; setBusy(false); }
  };

  const resolve = async () => {
    if (pending.current || !attempt || !verdict) return;
    // El intento de checkout guarda la referencia al cobro en los datos persistidos por el servidor.
    const body = attempt.responseBody as { moneyOperationId?: string; id?: string; data?: { moneyOperationId?: string; id?: string } } | null;
    const moneyOperationId = body?.moneyOperationId ?? body?.data?.moneyOperationId ?? body?.id ?? body?.data?.id;
    if (!moneyOperationId) { onError(new Error("El intento no expone una operación de dinero resoluble.")); return; }
    const key = `resolve-${attempt.operationId}`;
    pending.current = true;
    setBusy(true);
    try {
      await financeApi.resolve(moneyOperationId, { outcome: verdict, evidenceReference: evidence }, stableOperationId(key));
      releaseOperationId(key);
      await readAttempt(attempt.operationId);
    } catch (error) { onError(error); }
    finally { pending.current = false; setBusy(false); }
  };

  const semantic = useMemo(() => {
    if (!attempt) return "";
    if (attempt.status === "SUCCEEDED") return "Confirmado";
    if (attempt.status === "FAILED") return "Fallido probado";
    if (attempt.status === "UNKNOWN") return "Desconocido — revisar";
    return "Pendiente de resultado";
  }, [attempt]);

  return (
    <section className="finance-panel" data-testid="unknown-panel">
      <h2>Consultar un cobro</h2>
      <p className="finance-hint">Usá el identificador del intento para recuperar el resultado.</p>
      <div className="finance-form">
        <Field label="Identificador del intento" disabled={busy} value={operationId} onChange={(event) => {
          setOperationId(event.target.value); setAttempt(null); setVerdict(""); setEvidence("");
        }} />
        <Button type="button" disabled={!operationId.trim() || busy} onClick={query}>Consultar resultado original</Button>
      </div>
      {attempt && <article className="finance-card" data-testid="attempt-card">
        <header><strong>{semantic}</strong><StatusPill>Intento conservado</StatusPill></header>
        <dl>
          <div><dt>Finalizado</dt><dd>{attempt.completedAt ? formatInstant(attempt.completedAt) : "Aún pendiente"}</dd></div>
        </dl>
        {attempt.status !== "SUCCEEDED" && attempt.status !== "FAILED" && (
          <p className="incident" role="alert">No se asumió fallo por tiempo de espera. La resolución requiere evidencia.</p>
        )}
        {can("operations.resolve") && attempt.status !== "SUCCEEDED" && attempt.status !== "FAILED" && (
          <div className="finance-form">
            <Field label="Resultado"><select value={verdict} onChange={(event) => setVerdict(event.target.value as "" | "SUCCEEDED" | "PROVEN_FAILED")}>
              <option value="">Elegí un resultado verificado</option>
              <option value="SUCCEEDED">Confirmado con evidencia</option>
              <option value="PROVEN_FAILED">Fallo probado con evidencia</option>
            </select></Field>
            <Field label="Evidencia" maxLength={500} value={evidence} onChange={(event) => setEvidence(event.target.value)} />
            <Button type="button" disabled={busy || !verdict || evidence.trim().length < 3} onClick={resolve}>Resolver intento original</Button>
          </div>
        )}
      </article>}
    </section>
  );
}
