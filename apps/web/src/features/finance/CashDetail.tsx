"use client";

import { useEffect, useState } from "react";
import { Amount, Button, DetailGroup, SectionHeader } from "@youngkingz/ui";
import { ModalSurface } from "@youngkingz/ui/interaction";
import { formatInstant } from "@/features/reporting/format";
import { financeApi, formatARS, type CashSnapshot } from "./api";

export function cashDifference(value: number | null) {
  if (value === null) return "Diferencia sin informar";
  if (value === 0) return "Sin diferencia";
  return `${value > 0 ? "Sobrante" : "Faltante"} de ${formatARS(Math.abs(value))}`;
}

const cashMovementLabel: Record<string, string> = { INCOME: "Ingreso", EXPENSE: "Salida", CHANGE: "Vuelto", SALE_CASH: "Cobro en efectivo" };

export function CashDetail({ id, onDismiss }: { id: string; onDismiss: () => void }) {
  const [snapshot, setSnapshot] = useState<CashSnapshot>();
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    setFailed(false); setSnapshot(undefined);
    void financeApi.cashSnapshot(id).then((value) => { if (active) setSnapshot(value); }, () => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [id, retry]);
  return <ModalSurface labelId="cash-detail-title" initialFocus="#cash-detail-title" className="yk-sheet finance-review" onDismiss={onDismiss}>
    <h2 id="cash-detail-title" tabIndex={-1}>Detalle de caja</h2>
    {failed && <p className="notice error" role="alert">No pudimos consultar la sesión. <Button type="button" variant="ghost" onClick={() => setRetry((value) => value + 1)}>Reintentar</Button></p>}
    {!failed && !snapshot && <p role="status">Consultando movimientos…</p>}
    {snapshot && <>
      <DetailGroup title="Resumen de sesión" items={[
        { label: "Apertura", value: formatInstant(snapshot.openedAt) },
        { label: "Fondo inicial", value: <Amount value={snapshot.openingAmountMinor} currency="ARS" /> },
        { label: "Efectivo esperado", value: <Amount value={snapshot.expectedAmountMinor} currency="ARS" /> },
        ...(snapshot.status === "CLOSED" ? [
          { label: "Cierre", value: formatInstant(snapshot.closedAt) },
          { label: "Conteo", value: <Amount value={snapshot.countedAmountMinor} currency="ARS" /> },
          { label: "Diferencia", value: cashDifference(snapshot.differenceMinor) },
          ...(snapshot.reason ? [{ label: "Motivo", value: snapshot.reason }] : []),
        ] : []),
      ]} />
      <SectionHeader title="Movimientos de efectivo" />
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
