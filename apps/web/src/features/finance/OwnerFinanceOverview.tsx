"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { Button, EmptyState, Field } from "@youngkingz/ui";
import { ModalSurface } from "@youngkingz/ui/interaction";
import { useStaffAccess } from "@/components/AppShell";
import { HistoryWorkspace } from "@/features/reporting/HistoryWorkspace";
import { BlockView } from "@/features/reporting/BlockView";
import { formatMinor, periodLabel } from "@/features/reporting/format";
import { reportingApi, validatePeriod, type Block, type CommercialResponse, type MoneyBlockData } from "@/features/reporting/api";
import { FinanceWorkspace } from "./FinanceWorkspace";

type Section = "RESUMEN" | "MOVIMIENTOS" | "OBLIGACIONES";
const tabs: Array<{ view: Section; label: string }> = [
  { view: "RESUMEN", label: "Resumen" },
  { view: "MOVIMIENTOS", label: "Movimientos" },
  { view: "OBLIGACIONES", label: "Pendientes" },
];
const actions = [
  { href: "/caja", label: "Caja", permissions: ["cash.open", "cash.close"] },
  { href: "/ventas", label: "Ventas", permissions: ["sales.create"] },
  { href: "/cobro", label: "Cobrar", permissions: ["checkout.create", "money.create"] },
  { href: "/finanzas?view=OBLIGACIONES", label: "Obligaciones", permissions: ["obligations.manage", "obligations.pay"] },
  { href: "/correcciones", label: "Correcciones", permissions: ["corrections.create", "money.refund"] },
  { href: "/cobro-incierto", label: "Cobros por verificar", permissions: ["operations.resolve"] },
];

export function OwnerFinanceOverview({ section }: { section: Section }) {
  const context = useStaffAccess()?.context;
  const [showActions, setShowActions] = useState(false);
  if (context?.role !== "OWNER") return <FinanceWorkspace initialView="OBLIGACIONES" />;

  const permitted = actions.filter((action) => action.permissions.some((permission) => context.capabilities.includes(permission)));
  return <div className="finance owner-finance" data-testid="finance-workspace">
    <header className="finance-header">
      <h1>Finanzas</h1>
      <span className="sr-only" data-testid="finance-role">{context.role}</span>
      {!!permitted.length && <Button type="button" variant="secondary" aria-label="Acciones financieras" onClick={() => setShowActions(true)}><Plus size={20} aria-hidden="true" /></Button>}
    </header>
    <nav className="yk-segments finance-tabs" aria-label="Vistas de finanzas">
      {tabs.map(({ view, label }) => <Link key={view} href={view === "RESUMEN" ? "/finanzas" : `/finanzas?view=${view}`}
        aria-current={section === view ? "page" : undefined}>{label}</Link>)}
    </nav>
    {section === "RESUMEN" && <FinanceTotals />}
    {section === "MOVIMIENTOS" && <HistoryWorkspace finance />}
    {section === "OBLIGACIONES" && <FinanceWorkspace initialView="OBLIGACIONES" embedded />}
    {showActions && <ModalSurface className="yk-sheet owner-finance-actions" labelId="finance-action-title" initialFocus="#finance-action-title" onDismiss={() => setShowActions(false)}>
      <header><h2 id="finance-action-title" tabIndex={-1}>Acciones financieras</h2><Button variant="ghost" onClick={() => setShowActions(false)}>Cerrar</Button></header>
      {permitted.map((action) => <Link className="store-row" key={action.href} href={action.href} onClick={() => setShowActions(false)}>{action.label}</Link>)}
    </ModalSurface>}
  </div>;
}

function FinanceTotals() {
  const [period, setPeriod] = useState({ from: "", to: "" });
  const [response, setResponse] = useState<CommercialResponse>();
  const [problem, setProblem] = useState(false);
  const [retry, setRetry] = useState(0);
  const [showMethods, setShowMethods] = useState(false);
  const periodError = validatePeriod(period.from, period.to);
  const incomplete = Boolean(period.from) !== Boolean(period.to);

  useEffect(() => {
    if (periodError || incomplete) return;
    let alive = true;
    setResponse(undefined);
    setProblem(false);
    void reportingApi.commercial({ from: period.from || undefined, to: period.to || undefined }).then(
      (data) => { if (alive) setResponse(data); },
      () => { if (alive) setProblem(true); },
    );
    return () => { alive = false; };
  }, [period, periodError, incomplete, retry]);

  return <>
    <div className="finance-period" role="group" aria-label="Período">
      <Field label="Desde" type="date" value={period.from} onChange={(event) => setPeriod({ ...period, from: event.target.value })} />
      <Field label="Hasta (exclusivo)" type="date" value={period.to} onChange={(event) => setPeriod({ ...period, to: event.target.value })} />
      {(period.from || period.to) && <Button type="button" variant="ghost" onClick={() => setPeriod({ from: "", to: "" })}>Restablecer</Button>}
    </div>
    {periodError && <p className="notice error" role="alert">{periodError}</p>}
    {incomplete && <p className="muted">Elegí la fecha inicial y la final.</p>}
    {!periodError && !incomplete && (problem
      ? <p className="notice error" role="alert">No pudimos consultar los importes. <Button variant="ghost" onClick={() => setRetry((value) => value + 1)}>Reintentar</Button></p>
      : <div className="owner-finance-grid">
          <BlockView className="report-money-hero" title="Cobrado" block={response?.money} discloseMetadata render={(data) => (
            <div className="report-stack">
              <strong className="report-hero-amount">{formatMinor(data.totalMinor, data.currency)}</strong>
              <div className="finance-review-actions">
                <Button type="button" variant="secondary" onClick={() => setShowMethods(true)}>Cobros por medio</Button>
                <Link className="button ghost" href="/cobro">Ver cobros</Link>
              </div>
            </div>
          )} />
          <BlockView title="Vendido" block={response?.sales} discloseMetadata render={(data) => <div className="report-stack">
            <strong className="finance-amount">{formatMinor(data.salesMinor, data.currency)}</strong><Link className="button ghost" href="/ventas">Ver ventas</Link>
          </div>} />
          <BlockView title="Obligaciones" block={response?.obligations} discloseMetadata render={(data) => (
            <div className="report-stack">
              {data.byKind.map((bucket) => <p key={bucket.kind}>{bucket.kind === "PAYABLE" ? "Por pagar" : "Por cobrar"} <strong>{formatMinor(bucket.balanceMinor, "ARS")}</strong></p>)}
              <Link className="button ghost" href="/finanzas?view=OBLIGACIONES">Ver pendientes</Link>
            </div>
          )} />
        </div>)}
    {showMethods && response?.money.data && <PaymentMethodDetails block={response.money} onDismiss={() => setShowMethods(false)} />}
  </>;
}

const paymentMethodLabel: Record<string, string> = { CASH: "Efectivo", TRANSFER: "Transferencia", CARD: "Tarjeta" };

function PaymentMethodDetails({ block, onDismiss }: { block: Block<MoneyBlockData>; onDismiss: () => void }) {
  return <ModalSurface labelId="finance-methods-title" initialFocus="#finance-methods-title" className="yk-sheet finance-review" onDismiss={onDismiss}>
    <h2 id="finance-methods-title" tabIndex={-1}>Cobros por medio</h2>
    {block.interval && <p>{periodLabel(block.interval)}</p>}
    {block.data?.byMethod.length ? <dl className="finance-summary">{block.data.byMethod.map((method) => <div key={method.method}>
      <dt>{paymentMethodLabel[method.method] ?? "Medio registrado"}</dt><dd>{formatMinor(method.amountMinor, block.data?.currency ?? null)}</dd>
    </div>)}</dl> : <EmptyState title="Sin cobros por medio" detail="No hay componentes confirmados en este período." />}
    <Button type="button" variant="secondary" onClick={onDismiss}>Cerrar desglose</Button>
  </ModalSurface>;
}
