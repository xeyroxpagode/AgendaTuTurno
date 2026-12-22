"use client";

import { historyState } from "./history-state";
import Link from "next/link";
import { ChevronRight, HandCoins, Receipt, ShoppingBag, WalletCards } from "lucide-react";
import { Button, EmptyState } from "@youngkingz/ui";
import { BlockView } from "./BlockView";
import { ReportTable, type LinkBuilder } from "./shared";
import type { Block, HistoryEntry, HistoryResponse } from "./api";
import { formatCount, formatInstant } from "./format";

/** J5 · Hechos canónicos con cursor estable; nunca `/v1/audit` como href. */
export function HistoryTable({
  response,
  link,
  failureBlock,
  onCursor,
  onRetry,
  financeSearch,
}: {
  response: HistoryResponse | null;
  link: LinkBuilder;
  failureBlock: <T>() => Block<T> | undefined;
  onCursor: (cursor: string | null) => void;
  onRetry: () => void;
  financeSearch?: string;
}) {
  const block: Block<HistoryEntry[]> | undefined = response
    ? {
      state: response.state,
      data: response.items,
      completeness: response.completeness,
      asOf: response.asOf,
      interval: response.interval,
    }
    : failureBlock<HistoryEntry[]>();
  const nextCursor = response?.nextCursor ?? null;

  return (
    <BlockView
      title={financeSearch === undefined ? "Historial operativo" : "Movimientos"}
      block={block}
      onRetry={onRetry}
      discloseMetadata={financeSearch !== undefined}
      render={(items) => (
        <div className="report-stack">
          {financeSearch !== undefined ? <FinanceHistoryRows items={items} search={financeSearch} link={link} timezone={response?.interval?.timezone} /> : <>
          <p className="muted">Entradas en esta página: {formatCount(items.length)}</p>
          <ReportTable
            caption="Hechos autorizados del historial"
            columns={["Fecha", "Tipo", "Objeto", "Secuencia", "Estado", "Acción", "Origen"]}
            rows={items.map((entry) => [
              formatInstant(entry.occurredAt),
              entry.type,
              entry.objectId,
              entry.sequence === null ? "—" : String(entry.sequence),
              historyState(entry) ?? "Desconocido",
              entry.action ?? "—",
              entry.destination
                ? <Link href={link(entry.destination)}>Abrir hecho</Link>
                : <span className="muted">Sin acceso de detalle</span>,
            ])}
          />
          </>}
          <nav className="report-pagination" aria-label="Paginación del historial">
            <Button type="button" disabled={!nextCursor} onClick={() => onCursor(nextCursor)}>
              Siguiente página
            </Button>
            <Button type="button" onClick={() => onCursor(null)}>Volver al inicio</Button>
          </nav>
        </div>
      )}
    />
  );
}

const financeHistoryTypes: Record<string, { label: string; Icon: typeof HandCoins }> = {
  MONEY_CONFIRMED: { label: "Cobro confirmado", Icon: HandCoins },
  CASH_MOVEMENT: { label: "Movimiento de caja", Icon: WalletCards },
  SALE_CONFIRMED: { label: "Venta confirmada", Icon: ShoppingBag },
  OBLIGATION_CHANGE: { label: "Actividad de obligación", Icon: Receipt },
};
const financeHistoryStates: Record<string, string> = {
  CONFIRMED: "Confirmado", UNCERTAIN: "Por verificar", FAILED: "Fallido", UNKNOWN: "Desconocido", OPEN: "Abierto", PARTIAL: "Parcial",
};

function FinanceHistoryRows({ items, search, link, timezone }: { items: HistoryEntry[]; search: string; link: LinkBuilder; timezone?: string }) {
  const query = search.trim().toLocaleLowerCase("es-AR");
  const rows = items.map((entry) => ({
    entry,
    ...financeHistoryTypes[entry.type],
    when: formatInstant(entry.occurredAt, timezone),
    status: entry.state === null ? historyState(entry) : financeHistoryStates[entry.state],
  })).filter(({ label, when, status }) =>
    `${label ?? "Movimiento"} ${when} ${status ?? ""}`.toLocaleLowerCase("es-AR").includes(query));

  if (rows.length === 0) return <EmptyState title="Sin coincidencias" detail="Probá con otra búsqueda o revisá los filtros." />;
  return <ul className="owner-finance-rows">
    {rows.map(({ entry, label, Icon = Receipt, when, status }) => {
      const content = <><Icon size={19} aria-hidden="true" /><span><strong>{label ?? "Movimiento"}</strong>
        <time dateTime={entry.occurredAt}>{when}</time></span><span>{status}{entry.destination && <ChevronRight size={16} aria-hidden="true" />}</span></>;
      return <li key={entry.eventId}>{entry.destination
        ? <Link className="owner-finance-history-row" href={link(entry.destination)}>{content}</Link>
        : <div className="owner-finance-history-row">{content}</div>}</li>;
    })}
  </ul>;
}
