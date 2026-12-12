"use client";

import { useEffect, useState } from "react";
import { EmptyState, ErrorState, Field, LoadingState, StatusPill } from "@youngkingz/ui";
import { PersonalWorkspaceHeader } from "@/features/account/PersonalWorkspaceHeader";
import { economyApi, formatARS, type OwnEconomy } from "./api";

const monthPattern = /^\d{4}-(0[1-9]|1[0-2])$/;
const dateLabel = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const modalityLabel = { COMMISSION: "Comisión", FIXED: "Remuneración fija", CHAIR_RENT: "Alquiler de silla", MIXED: "Acuerdo mixto" };
const paymentLabel = { OPEN: "Pendiente", PARTIAL: "Parcial", SETTLED: "Saldado", CANCELLED: "Cancelado" };

function monthBounds(month: string) {
  const from = new Date(`${month}-01T00:00:00Z`);
  const to = new Date(from);
  to.setUTCMonth(to.getUTCMonth() + 1);
  return { from: from.toISOString(), to: to.toISOString() };
}

function periodLabel(start: string, end: string) {
  const through = new Date(new Date(end).getTime() - 1);
  return `${dateLabel.format(new Date(start))} – ${dateLabel.format(through)}`;
}

function Amount({ value }: { value: string | number | null }) {
  return value === null ? "Por determinar" : formatARS(value);
}

function PeriodAmounts({ payable, receivable }: { payable: string | null; receivable: string | null }) {
  return <dl className="personal-workspace-metrics">
    <div><dt>A cobrar</dt><dd><Amount value={payable} /></dd></div>
    <div><dt>A pagar</dt><dd><Amount value={receivable} /></dd></div>
  </dl>;
}

export function SelfEconomyWorkspace() {
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [read, setRead] = useState<{ month: string; data?: OwnEconomy; error?: string }>();
  const [attempt, setAttempt] = useState(0);
  const validMonth = monthPattern.test(month);
  const loaded = read?.month === month ? read : undefined;

  useEffect(() => {
    if (!validMonth) return;
    const controller = new AbortController();
    const { from, to } = monthBounds(month);
    economyApi.self(from, to, controller.signal)
      .then((data) => { if (!controller.signal.aborted) setRead({ month, data }); })
      .catch(() => { if (!controller.signal.aborted) setRead({ month, error: "No pudimos consultar tu economía." }); });
    return () => controller.abort();
  }, [month, validMonth, attempt]);

  const data = loaded?.data;
  const agreement = data?.agreements[0];
  const latestSettlement = data?.settlements[0];
  const latestEstimate = data?.estimates[0];
  const amounts = latestSettlement ?? latestEstimate;
  const isUnconfigured = !latestSettlement && latestEstimate?.state === "NOT_CONFIGURED";

  return <section className="content personal-workspace">
    <PersonalWorkspaceHeader title="Mi economía" />
    <Field label="Período"><input type="month" value={month} onChange={(event) => setMonth(event.target.value)} /></Field>
    {!validMonth ? <p role="status">Elegí un período para consultar tus importes.</p> : !loaded ? <LoadingState label="Cargando tu economía…" /> : loaded.error && <ErrorState
      title="Error de economía" message={loaded.error} onRetry={() => { setRead(undefined); setAttempt((value) => value + 1); }} />}
    {data && <>
      <section className="personal-workspace-section" aria-label="Resumen del período">
        <h2>{latestSettlement ? "Última liquidación del período" : "Estimación del período"}</h2>
        {amounts && !isUnconfigured ? <>
          <p className="muted">{periodLabel(amounts.periodStart, amounts.periodEnd)}</p>
          <PeriodAmounts payable={amounts.payableMinor} receivable={amounts.receivableMinor} />
        </> : <EmptyState title={isUnconfigured ? "Período sin configurar" : "Sin importes registrados"}
          detail={isUnconfigured ? "Consultá los términos del período con el negocio." : "No hay estimaciones ni liquidaciones para el mes elegido."} />}
      </section>
      <section className="personal-workspace-section">
        <h2>Acuerdo vigente</h2>
        {agreement ? <dl className="personal-workspace-metrics">
          <div><dt>Modalidad</dt><dd>{modalityLabel[agreement.modality]}</dd></div>
          {agreement.bps !== null && <div><dt>Comisión</dt><dd>{agreement.bps / 100}%</dd></div>}
          {agreement.fixedAmountMinor !== null && <div><dt>Remuneración fija</dt><dd><Amount value={agreement.fixedAmountMinor} /></dd></div>}
          {agreement.rentAmountMinor !== null && <div><dt>Alquiler</dt><dd><Amount value={agreement.rentAmountMinor} /></dd></div>}
        </dl> : <p className="muted">Sin acuerdo vigente.</p>}
      </section>
      <section className="personal-workspace-section">
        <h2>Mis liquidaciones</h2>
        {data.settlements.length ? <ul className="personal-workspace-stack">{data.settlements.map((item) => <li key={item.id}>
          <details>
            <summary className="personal-workspace-row personal-workspace-link">
              <span><strong>{periodLabel(item.periodStart, item.periodEnd)}</strong><small>Cierre del {dateLabel.format(new Date(item.closedAt))}</small></span>
              <StatusPill tone="positive">{item.status === "ADJUSTED" ? "Ajustada" : "Cerrada"}</StatusPill>
            </summary>
            <PeriodAmounts payable={item.payableMinor} receivable={item.receivableMinor} />
          </details>
        </li>)}</ul> : <p className="muted">Todavía no hay liquidaciones cerradas para este período.</p>}
      </section>
      <section className="personal-workspace-section">
        <h2>Pagos y saldos</h2>
        {data.obligations.length ? <ul className="personal-workspace-stack">{data.obligations.map((item) => <li key={item.id} className="personal-workspace-row">
          <span><strong>{item.kind === "PAYABLE" ? "A cobrar" : "A pagar"} · <Amount value={item.amountMinor} /></strong>
            <small>Registrado <Amount value={item.paidMinor} /></small></span>
          <StatusPill tone={item.status === "SETTLED" ? "positive" : "neutral"}>{paymentLabel[item.status]}</StatusPill>
        </li>)}</ul> : <p className="muted">No hay pagos ni saldos registrados para este período.</p>}
      </section>
      {data.adjustments.length > 0 && <section className="personal-workspace-section">
        <h2>Ajustes</h2>
        <ul className="personal-workspace-stack">{data.adjustments.map((item) => <li key={item.id} className="personal-workspace-row">
          <span><strong>{item.reason}</strong><small>{dateLabel.format(new Date(item.createdAt))}</small></span>
          <strong><Amount value={item.amountMinor} /></strong>
        </li>)}</ul>
      </section>}
    </>}
  </section>;
}
