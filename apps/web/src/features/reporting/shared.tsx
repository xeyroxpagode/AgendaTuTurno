"use client";

import Link from "next/link";
import { StatusPill } from "@youngkingz/ui";
import type { Intervention } from "./api";
import { formatCount, formatInstant, formatMinor, severityLabel } from "./format";

/** Construye destinos con el esquema único `from&to&paymentMethod&status&view&cursor&returnTo`. */
export type LinkBuilder = (
  path: string,
  extra?: Record<string, string | null | undefined>,
) => string;

export function ReportTable({
  caption,
  columns,
  rows,
}: {
  caption: string;
  columns: string[];
  rows: Array<Array<React.ReactNode>>;
}) {
  if (rows.length === 0) return null;
  return (
    <div className="report-table-wrap" role="region" aria-label={caption} tabIndex={0}>
      <table className="report-table">
        <caption className="sr-only">{caption}</caption>
        <thead><tr>{columns.map((column) => <th key={column} scope="col">{column}</th>)}</tr></thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index}>{row.map((cell, cellIndex) => <td key={cellIndex}>{cell}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ReportDetails({
  items,
}: {
  items: Array<{ label: string; value: React.ReactNode }>;
}) {
  return (
    <dl className="report-details">
      {items.map((item) => (
        <div key={item.label}>
          <dt>{item.label}</dt>
          <dd>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function InterventionCards({
  items,
  link,
  businessTimezone,
}: {
  items: Intervention[];
  link: LinkBuilder;
  businessTimezone?: string;
}) {
  return (
    <ul className="report-causes">
      {items.map((item) => (
        <li key={item.id} className="report-cause">
          <div className="report-cause-head">
            <strong>{interventionTitle[item.causeType] ?? "Requiere atención"}</strong>
            <StatusPill tone={item.severity === "HIGH" ? "danger" : item.severity === "MEDIUM" ? "warning" : "neutral"}>
              {severityLabel(item.severity)}
            </StatusPill>
          </div>
          <p>{interventionDetail(item)}</p>
          <details>
            <summary>Ver referencia</summary>
            <ReportDetails items={[
              { label: "Área", value: item.domain },
              { label: "Referencia", value: item.objectId },
              { label: "Detectado", value: formatInstant(item.detectedAt, businessTimezone) },
              { label: "Detalle técnico", value: item.detail ?? "Sin detalle" },
            ]} />
          </details>
          <div className="report-cause-actions">
            {item.destination
              ? <Link className="button secondary" href={link(item.destination, item.destination === "/finanzas" ? { view: "OBLIGACIONES" } : undefined)}>Revisar</Link>
              : <span className="muted">Tu función actual no permite abrir el detalle.</span>}
          </div>
        </li>
      ))}
    </ul>
  );
}

const interventionTitle: Record<string, string> = {
  STOCK_CRITICALITY: "Existencias para revisar",
  ORDER_PENDING: "Pedidos pendientes",
  OBLIGATION_OVERDUE: "Obligaciones vencidas",
  OBLIGATION_UNKNOWN: "Saldos por comprobar",
  SETTLEMENT_DUE: "Liquidación pendiente",
  CASH_DIFFERENCE: "Diferencia de caja",
  UNCERTAIN_OPERATION: "Operación por verificar",
  AVAILABILITY_CONFLICT: "Conflicto de agenda",
};

function interventionDetail(item: Intervention) {
  const fields = new Map((item.detail ?? "").split(" ").map((field) => {
    const [key, value] = field.split("=");
    return [key, value] as const;
  }));
  if (item.type === "STOCK_CRITICALITY") {
    const sku = item.objectId.split(":")[0];
    const criticality = fields.get("criticality");
    if (criticality === "NO_POSITION") return `${sku} · sin posición de stock`;
    if (criticality === "UNCONFIGURED") return `${sku} · mínimo de stock por configurar`;
    return `${sku} · ${fields.get("physical") ?? "—"} unidades registradas`;
  }
  if (item.type === "ORDER_PENDING") return `${fields.get("count") ?? "—"} pedidos requieren seguimiento.`;
  if (item.type === "OBLIGATION_OVERDUE") return `${fields.get("overdue") ?? "—"} obligaciones requieren revisión.`;
  if (item.type === "OBLIGATION_UNKNOWN") return `${fields.get("unknown") ?? "—"} saldos requieren confirmación.`;
  if (item.type === "CASH_DIFFERENCE") return formatMinor(fields.get("differenceMinor") ?? null, "ARS");
  if (item.type === "SETTLEMENT_DUE") return formatMinor(fields.get("balanceMinor") ?? null, "ARS");
  return "Revisá el registro para comprobar su estado.";
}

export function CountText({ value }: { value: number | null | undefined }) {
  return <>{formatCount(value)}</>;
}
