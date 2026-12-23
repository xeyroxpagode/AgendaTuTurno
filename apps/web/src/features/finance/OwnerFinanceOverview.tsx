"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle, CalendarDays, ChevronRight, FileCheck2, HandCoins, Plus,
  Receipt, ShoppingBag, WalletCards, X,
} from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { Button, EmptyState, ErrorState, Field, SegmentedControl, StatusPill, useViewTransition } from "@youngkingz/ui";
import { ModalSurface } from "@youngkingz/ui/interaction";
import { useStaffAccess } from "@/components/AppShell";
import { HistoryWorkspace } from "@/features/reporting/HistoryWorkspace";
import { BlockView } from "@/features/reporting/BlockView";
import { formatInstant, formatMinor, periodLabel } from "@/features/reporting/format";
import { civilPeriod } from "@/lib/civil-date";
import { classifyFailure, type Failure } from "@/features/reporting/failure";
import { reportingApi, validatePeriod, type Block, type CommercialResponse, type Interval, type MoneyBlockData } from "@/features/reporting/api";
import { financeApi, readFinancePages } from "./api";
import { activeCashLabel } from "./active-cash";
import { FinanceWorkspace, type ObligationFilter } from "./FinanceWorkspace";

type Section = "RESUMEN" | "MOVIMIENTOS" | "OBLIGACIONES";
type Period = { from: string; to: string };
const tabs: Array<{ value: Section; label: string }> = [
  { value: "RESUMEN", label: "Resumen" },
  { value: "MOVIMIENTOS", label: "Movimientos" },
  { value: "OBLIGACIONES", label: "Pendientes" },
];
const sectionOrder = tabs.map(({ value }) => value);
const actions = [
  { href: "/cobro", label: "Registrar cobro", Icon: HandCoins, permissions: ["checkout.create", "money.create"] },
  { href: "/ventas", label: "Registrar venta", Icon: ShoppingBag, permissions: ["sales.create"] },
  { href: "/caja", label: "Administrar caja", Icon: WalletCards, permissions: ["cash.open", "cash.close"] },
  { href: "/correcciones", label: "Correcciones", Icon: Receipt, permissions: ["corrections.create", "money.refund"] },
  { href: "/cobro-incierto", label: "Cobros por verificar", Icon: FileCheck2, permissions: ["operations.resolve"] },
];

function changeFinanceQuery(changes: Record<string, string>) {
  const params = new URLSearchParams(window.location.search);
  for (const [key, value] of Object.entries(changes)) {
    if (value) params.set(key, value);
    else params.delete(key);
  }
  window.history.pushState(null, "", params.size ? `/finanzas?${params}` : "/finanzas");
}

export function OwnerFinanceOverview({ section: initialSection }: { section: Section }) {
  const context = useStaffAccess()?.context;
  const searchParams = useSearchParams();
  const querySection = searchParams.get("view");
  const section = querySection === "MOVIMIENTOS" || querySection === "OBLIGACIONES" || querySection === "RESUMEN"
    ? querySection : initialSection;
  const kind = searchParams.get("kind");
  const obligationFilter = kind === "PAYABLE" || kind === "RECEIVABLE" ? kind : "ALL";
  const period = { from: searchParams.get("from") ?? "", to: searchParams.get("to") ?? "" };
  const tabsId = useId();
  const panels = useRef<HTMLDivElement>(null);
  const [showActions, setShowActions] = useState(false);
  const [visitedObligations, setVisitedObligations] = useState(section === "OBLIGACIONES");

  useViewTransition(panels, section, sectionOrder);
  useEffect(() => {
    if (section === "OBLIGACIONES") setVisitedObligations(true);
  }, [section]);

  if (context?.role !== "OWNER") return <FinanceWorkspace initialView="OBLIGACIONES" />;

  const permitted = actions.filter((action) => action.permissions.some((permission) => context.capabilities.includes(permission)));
  const chooseSection = (value: string) => changeFinanceQuery({ view: value, cursor: "" });
  const chooseObligations = (value: ObligationFilter) => changeFinanceQuery({ view: "OBLIGACIONES", kind: value === "ALL" ? "" : value, cursor: "" });
  const origin = searchParams.toString() ? `/finanzas?${searchParams}` : "/finanzas";
  return <div className="finance owner-finance" data-testid="finance-workspace">
    <header className="finance-header">
      <h1>Finanzas</h1>
      <span className="sr-only" data-testid="finance-role">{context.role}</span>
      {!!permitted.length && <Button type="button" variant="secondary" aria-label="Acciones financieras"
        aria-haspopup="dialog" onClick={() => setShowActions(true)}><Plus size={20} aria-hidden="true" /></Button>}
    </header>
    <SegmentedControl mode="tabs" label="Vistas de finanzas"
      options={tabs.map((tab) => ({ ...tab, panelId: `${tabsId}-${tab.value}` }))}
      value={section} onValueChange={chooseSection} />
    <div className="owner-finance-panels">
      <div ref={panels} className="owner-finance-panels-content">
        {tabs.map(({ value }) => <div key={value} role="tabpanel" id={`${tabsId}-${value}`}
          aria-labelledby={`${tabsId}-${value}-tab`} hidden={section !== value} tabIndex={section === value ? 0 : -1}>
          {value === "RESUMEN" && section === value && <FinanceTotals period={period} onPending={chooseObligations} returnTo={origin} />}
          {value === "MOVIMIENTOS" && section === value && <HistoryWorkspace finance />}
          {value === "OBLIGACIONES" && (section === value || visitedObligations) && <FinanceWorkspace initialView="OBLIGACIONES" embedded
            obligationFilter={obligationFilter} onObligationFilter={chooseObligations} />}
        </div>)}
      </div>
    </div>
    {showActions && <ModalSurface className="yk-sheet owner-finance-actions" labelId="finance-action-title" initialFocus="#finance-action-title" onDismiss={() => setShowActions(false)}>
      <header><h2 id="finance-action-title" tabIndex={-1}>Acciones financieras</h2>
        <Button type="button" variant="ghost" aria-label="Cerrar acciones financieras" onClick={() => setShowActions(false)}><X size={20} aria-hidden="true" /></Button>
      </header>
      <ul className="owner-finance-rows">
        {permitted.map(({ href, label, Icon }) => <li key={href}><Link href={`${href}?returnTo=${encodeURIComponent(origin)}`}
          className="owner-finance-action-row" onClick={() => setShowActions(false)}>
          <Icon size={19} aria-hidden="true" /><span>{label}</span><ChevronRight size={17} aria-hidden="true" />
        </Link></li>)}
      </ul>
    </ModalSurface>}
  </div>;
}

function shortDate(date: string) {
  return new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "short", timeZone: "UTC" })
    .format(new Date(`${date}T12:00:00Z`));
}

function localDate(instant: string, timeZone: string) {
  return new Intl.DateTimeFormat("sv-SE", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" })
    .format(new Date(instant));
}

function offsetDate(date: string, days: number) {
  const value = new Date(`${date}T12:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

function visiblePeriod(period: Period, interval: Interval | undefined) {
  if (period.from && period.to && !validatePeriod(period.from, period.to)) {
    const last = offsetDate(period.to, -1);
    return last === period.from ? shortDate(period.from) : `${shortDate(period.from)} al ${shortDate(last)}`;
  }
  return interval && !period.from ? `Hoy · ${shortDate(localDate(interval.from, interval.timezone))}` : "Período";
}

function PeriodSheet({ period, interval, onDismiss }: { period: Period; interval?: Interval; onDismiss: () => void }) {
  const [draft, setDraft] = useState(period);
  const valid = draft.from && draft.to;
  const periodError = validatePeriod(draft.from, draft.to);
  const today = interval ? localDate(new Date().toISOString(), interval.timezone) : undefined;

  function apply(next: Period) {
    changeFinanceQuery({ ...next, cursor: "" });
    onDismiss();
  }

  return <ModalSurface labelId="finance-period-title" initialFocus="#finance-period-title" className="yk-sheet finance-review" onDismiss={onDismiss}>
    <h2 id="finance-period-title" tabIndex={-1}>Período</h2>
    {/* TP34 · REV-O01.01: períodos civiles canónicos del negocio (mitad abierta). */}
    <div className="owner-finance-presets">
      {today && <>
        <Button type="button" variant="secondary" onClick={() => apply(civilPeriod("TODAY", today))}>Hoy</Button>
        <Button type="button" variant="secondary" onClick={() => apply(civilPeriod("WEEK", today))}>Esta semana</Button>
        <Button type="button" variant="secondary" onClick={() => apply(civilPeriod("MONTH", today))}>Este mes</Button>
      </>}
      {!today && <Button type="button" variant="secondary" onClick={() => apply({ from: "", to: "" })}>Hoy</Button>}
    </div>
    <form className="finance-review" onSubmit={(event) => {
      event.preventDefault();
      if (valid && !periodError) apply(draft);
    }}>
      <div className="owner-finance-presets">
        <Field label="Desde" type="date" required value={draft.from} onChange={(event) => setDraft({ ...draft, from: event.target.value })} />
        <Field label="Hasta (exclusivo)" type="date" required value={draft.to} onChange={(event) => setDraft({ ...draft, to: event.target.value })} />
      </div>
      {periodError && <p className="notice error" role="alert">{periodError}</p>}
      <Button type="submit" disabled={!valid || Boolean(periodError)}>Aplicar período</Button>
    </form>
  </ModalSurface>;
}

function FinanceTotals({ period, onPending, returnTo }: { period: Period; onPending: (kind: ObligationFilter) => void; returnTo: string }) {
  const { from, to } = period;
  const [activeCash, setActiveCash] = useState<Array<{ currentExpectedMinor: number }> | null>();
  const [response, setResponse] = useState<CommercialResponse>();
  const [failure, setFailure] = useState<Failure>();
  const [retry, setRetry] = useState(0);
  const [sheet, setSheet] = useState<"period" | "methods" | null>(null);
  const periodError = validatePeriod(from, to);

  useEffect(() => {
    if (periodError) return;
    let alive = true;
    setResponse(undefined);
    setActiveCash(undefined);
    // El informe incluye cajas cerradas y excluye sesiones abiertas antes del período.
    const controller = new AbortController();
    void readFinancePages(
      (cursor) => financeApi.cashSessions({ status: "OPEN", limit: 100, ...cursor }, controller.signal),
      (item) => ({ before: item.openedAt, beforeId: item.cashSessionId }),
    ).then(
      (sessions) => { if (alive) setActiveCash(sessions); },
      () => { if (alive) setActiveCash(null); },
    );
    setFailure(undefined);
    void reportingApi.commercial({ from: from || undefined, to: to || undefined }).then(
      (data) => { if (alive) setResponse(data); },
      (cause: unknown) => { if (alive) setFailure(classifyFailure(cause)); },
    );
    return () => { alive = false; controller.abort(); };
  }, [from, to, periodError, retry]);

  const interval = response?.money.interval;
  const href = (path: string) => `${path}?returnTo=${encodeURIComponent(returnTo)}`;
  const uncertain = response?.uncertain.data?.items.length;
  return <div className="owner-finance-summary">
    <button className="owner-finance-period-trigger" type="button" aria-haspopup="dialog" onClick={() => setSheet("period")}>
      <CalendarDays size={17} aria-hidden="true" /><span>{visiblePeriod(period, interval)}</span><ChevronRight size={16} aria-hidden="true" />
    </button>
    {periodError && <ErrorState title="Período inválido" message={periodError} onRetry={() => setSheet("period")} />}
    {failure && !periodError && <ErrorState title="No pudimos consultar los importes" message={failure.message}
      onRetry={failure.recoverable ? () => setRetry((value) => value + 1) : undefined} />}

    {!periodError && !failure && <>
      <div className="owner-finance-grid">
        <div className="owner-finance-metrics">
          <BlockView className="owner-finance-hero" headingLevel={2} title="Cobrado" block={response?.money} discloseMetadata render={(data) => (
            <strong className="owner-finance-hero-amount">{formatMinor(data.totalMinor, data.currency, response?.money.state !== "ZERO")}</strong>
          )} />
          <div className="owner-finance-metric-pair">
            <BlockView title="Vendido" headingLevel={2} block={response?.sales} discloseMetadata render={(data) => (
              <Link className="owner-finance-metric-link" href={href("/ventas")}>{formatMinor(data.salesMinor, data.currency, response?.sales.state !== "ZERO")}<ChevronRight size={16} aria-hidden="true" /></Link>
            )} />
            <BlockView title="Obligaciones por cobrar" headingLevel={2} block={response?.obligations} discloseMetadata render={(data) => {
              const receivable = data.byKind.find((bucket) => bucket.kind === "RECEIVABLE");
              return <button className="owner-finance-metric-link" type="button" onClick={() => onPending("RECEIVABLE")}>
                {formatMinor(receivable?.balanceMinor ?? null, "ARS")}<ChevronRight size={16} aria-hidden="true" />
              </button>;
            }} />
          </div>
        </div>
        <section className="owner-finance-operational" aria-label="Estado operativo">
          <h2>Estado operativo</h2>
          <ul className="owner-finance-rows">
            <li><Link className="owner-finance-row" href={href("/caja")}><span><strong>Caja</strong>
              <small>{activeCashLabel(activeCash)}</small></span>
              <span>{activeCash?.length === 1 && <strong>{formatMinor(String(activeCash[0]!.currentExpectedMinor), "ARS")}</strong>}
                <ChevronRight size={16} aria-hidden="true" /></span>
            </Link></li>
            <li><button className="owner-finance-row" type="button" onClick={() => onPending("PAYABLE")}><strong>Por pagar</strong>
              <span>{response?.obligations.data && <strong>{formatMinor(response.obligations.data.byKind.find((bucket) => bucket.kind === "PAYABLE")?.balanceMinor ?? null, "ARS")}</strong>}
                <ChevronRight size={16} aria-hidden="true" /></span>
            </button></li>
            <li>{response?.money.data ? <button className="owner-finance-row" type="button" aria-haspopup="dialog" onClick={() => setSheet("methods")}>
              <strong>Cobros por medio</strong><ChevronRight size={16} aria-hidden="true" />
            </button> : <div className="owner-finance-row"><strong>Cobros por medio</strong><span>Sin datos disponibles</span></div>}</li>
          </ul>
        </section>
      </div>
      {uncertain !== undefined && uncertain > 0 && <Link className="owner-finance-attention" href={href("/cobro-incierto")}>
        <AlertTriangle size={18} aria-hidden="true" /><span>{uncertain} {uncertain === 1 ? "cobro por verificar" : "cobros por verificar"}</span>
        <ChevronRight size={16} aria-hidden="true" />
      </Link>}
    </>}
    {sheet === "period" && <PeriodSheet period={period} interval={interval} onDismiss={() => setSheet(null)} />}
    {sheet === "methods" && response?.money.data && <PaymentMethodDetails block={response.money} onDismiss={() => setSheet(null)} />}
  </div>;
}

const paymentMethodLabel: Record<string, string> = { CASH: "Efectivo", TRANSFER: "Transferencia", CARD: "Tarjeta" };

function PaymentMethodDetails({ block, onDismiss }: { block: Block<MoneyBlockData>; onDismiss: () => void }) {
  return <ModalSurface labelId="finance-methods-title" initialFocus="#finance-methods-title" className="yk-sheet finance-review" onDismiss={onDismiss}>
    <h2 id="finance-methods-title" tabIndex={-1}>Cobros por medio</h2>
    {block.interval && <p>{periodLabel(block.interval)}</p>}
    {block.data?.byMethod.length ? <ul className="owner-finance-rows">
      {block.data.byMethod.map((method) => <li key={method.method}><div className="owner-finance-row">
        <strong>{paymentMethodLabel[method.method] ?? "Medio registrado"}</strong>
        <span><strong>{formatMinor(method.amountMinor, block.data?.currency ?? null)}</strong>
          <StatusPill tone="positive">{method.count} {method.count === 1 ? "cobro" : "cobros"}</StatusPill>
        </span>
      </div></li>)}
    </ul> : <EmptyState title="Sin cobros por medio" detail="No hay componentes confirmados en este período." />}
    {block.asOf && <small className="muted">Actualizado {formatInstant(block.asOf, block.interval?.timezone)}</small>}
    <Button type="button" variant="secondary" onClick={onDismiss}>Cerrar desglose</Button>
  </ModalSurface>;
}
