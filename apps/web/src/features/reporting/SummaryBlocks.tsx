"use client";

import Link from "next/link";
import { BlockView } from "./BlockView";
import {
  ReportDetails, ReportTable, InterventionCards, type LinkBuilder,
} from "./shared";
import type { Block, Intervention, MoneyBlockData, OwnerSummaryResponse, ShiftsBlockData } from "./api";
import { formatCount, formatMinor } from "./format";

/**
 * J1 · Tres bloques del Resumen. Cada bloque muestra su propio `ReadState`,
 * `asOf`, `interval` y zona horaria del negocio. No se calcula ningún total.
 */
export function SummaryBlocks({
  summary,
  link,
  failureBlock,
  onRetry,
}: {
  summary: OwnerSummaryResponse | null;
  link: LinkBuilder;
  failureBlock: <T>() => Block<T> | undefined;
  onRetry: () => void;
}) {
  const timezone = summary?.businessTimezone;
  const collected = summary?.collectedToday ?? failureBlock<MoneyBlockData>();
  const shifts = summary?.shiftsToday ?? failureBlock<ShiftsBlockData>();
  const attention = summary?.requiresAttention ?? failureBlock<Intervention[]>();

  return (
    <div className="report-stack">
      {!summary && !collected && <p className="report-live-date" role="status">Cargando resumen…</p>}
      {summary && <p className="report-live-date"><time dateTime={summary.localDate}>{new Intl.DateTimeFormat("es-AR", {
        dateStyle: "full", timeZone: "UTC",
      }).format(new Date(`${summary.localDate}T12:00:00Z`))}</time></p>}
      <div className="report-summary-grid">
        <BlockView title="Cobrado en la jornada" className="report-money-hero" block={collected} businessTimezone={timezone} onRetry={onRetry} discloseMetadata render={(data) => (
          <div className="report-stack">
            <div className="report-amount-group">
              <strong className="report-hero-amount">{formatMinor(data.totalMinor, data.currency, false)}</strong>
              {!data.currency && data.totalMinor !== null && <small>Moneda sin identificar</small>}
            </div>
            <ReportDetails items={[
              { label: "Cobros confirmados", value: formatCount(data.count) },
              { label: "Reembolsos", value: formatMinor(data.refundsMinor, data.currency) },
            ]} />
            {data.byMethod.length > 0 && <ReportTable
              caption="Cobrado hoy por medio de pago"
              columns={["Medio", "Importe", "Cantidad"]}
              rows={data.byMethod.map((method) => [
                method.method, formatMinor(method.amountMinor, data.currency), formatCount(method.count),
              ])}
            />}
            <div className="report-actions">
              <Link className="button secondary" href={link("/resumen", { view: "COMERCIAL" })}>Ver desglose comercial</Link>
              <Link className="button ghost" href={link("/cobro", { view: "COBRO" })}>Abrir cobro</Link>
            </div>
          </div>
        )} />

        <BlockView title="Turnos de la jornada" block={shifts} businessTimezone={timezone} onRetry={onRetry} discloseMetadata render={(data) => (
          <div className="report-stack">
            <ReportTable
              caption="Turnos de hoy por estado operativo"
              columns={["Estado", "Cantidad"]}
              rows={[
                ["Confirmados (sin atención terminal)", formatCount(data.confirmed)],
                ["Atendidos", formatCount(data.attended)],
                ["Cancelados", formatCount(data.cancelled)],
                ["Sin asistencia", formatCount(data.noShow)],
                ["Sesiones de curso (aparte)", formatCount(data.courseSessions)],
              ]}
            />
            <div className="report-actions">
              <Link className="button secondary" href={link("/agenda")}>Abrir agenda</Link>
              <Link className="button ghost" href={link("/attendance")}>Ver atención real</Link>
              <Link className="button ghost" href={link("/resumen", { view: "OPERATIVO" })}>Ver operativo</Link>
            </div>
          </div>
        )} />
      </div>

      <BlockView title="Requiere atención" block={attention} businessTimezone={timezone} onRetry={onRetry} discloseMetadata render={(items) => (
        <InterventionCards items={items} link={link} businessTimezone={timezone} />
      )} />

    </div>
  );
}
