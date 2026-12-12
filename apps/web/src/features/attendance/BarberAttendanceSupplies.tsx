"use client";

import { useEffect, useState } from "react";
import { Button, ErrorState, Field, LoadingState } from "@youngkingz/ui";
import { QuantityStepper } from "@youngkingz/ui/interaction";
import { useDurableOperation } from "@/features/finance/useDurableOperation";
import { loadInventory, loadMovements, type InventorySnapshot, type StockItem, type StockMovement } from "@/features/inventory/api";
import type { AttendanceSummary } from "./api";

const suggestedNames = ["cuchilla", "banda de cuello"];

async function linkedConsumptions(attendance: AttendanceSummary) {
  const moves: StockMovement[] = [];
  let cursor: string | undefined;
  do {
    const page = await loadMovements(undefined, cursor);
    moves.push(...page.items.filter((item) => item.attendanceId === attendance.id && !item.corrected));
    const last = page.items.at(-1);
    cursor = last && Date.parse(last.createdAt) >= Date.parse(attendance.createdAt) ? page.nextCursor ?? undefined : undefined;
  } while (cursor);
  return moves;
}

export function BarberAttendanceSupplies({ attendance, scope }: { attendance: AttendanceSummary; scope: string }) {
  const [snapshot, setSnapshot] = useState<InventorySnapshot>();
  const [previous, setPrevious] = useState<StockMovement[]>([]);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let current = true;
    setFailed(false);
    void Promise.all([loadInventory(), linkedConsumptions(attendance)]).then(([data, moves]) => {
      if (!current) return;
      setSnapshot(data);
      setPrevious(moves);
    }, () => { if (current) setFailed(true); });
    return () => { current = false; };
  }, [attendance, retry]);

  if (failed) return <ErrorState title="No pudimos consultar los insumos de la atención" onRetry={() => setRetry((value) => value + 1)} />;
  if (!snapshot) return <LoadingState label="Consultando insumos usados…" />;
  const options = snapshot.items.filter((item) => item.active && item.use !== "SALE");
  const locations = snapshot.locations.filter((entry) => entry.active);
  if (!locations.length || !options.length) return <p className="muted">No hay insumos y ubicaciones disponibles para registrar consumos.</p>;
  const suggested = suggestedNames.flatMap((name) => {
    const matches = options.filter((item) => item.name.trim().toLocaleLowerCase("es-AR") === name);
    return matches.length === 1 ? matches : [];
  });
  const extras = options.filter((item) => !suggested.includes(item));

  function line(item: StockItem, suggestedQuantity: number) {
    if (!snapshot) return null;
    const used = previous.flatMap((move) => move.entries).filter((entry) => entry.sku === item.sku).reduce((sum, entry) => sum - entry.delta, 0);
    return <SupplyLine key={item.id} attendance={attendance} inventory={snapshot} item={item} scope={scope} used={used} suggestedQuantity={suggestedQuantity} />;
  }

  return <>
    {suggested.length > 0 && <ul className="attendance-supplies">{suggested.map((item) => line(item, 1))}</ul>}
    {extras.length > 0 && <details open={suggested.length === 0 || undefined}>
      <summary>Otros insumos</summary><ul className="attendance-supplies">{extras.map((item) => line(item, 0))}</ul>
    </details>}
  </>;
}

function SupplyLine({ attendance, inventory, item, scope, used, suggestedQuantity }: {
  attendance: AttendanceSummary; inventory: InventorySnapshot; item: StockItem; scope: string; used: number; suggestedQuantity: number;
}) {
  const locations = inventory.locations.filter((entry) => entry.active);
  const own = locations.find((entry) => entry.staffMemberId === attendance.attendedByStaffMemberId);
  const [locationId, setLocationId] = useState(own?.id ?? locations[0]?.id ?? "");
  const [quantity, setQuantity] = useState(used > 0 ? 0 : suggestedQuantity);
  const [registered, setRegistered] = useState<{ quantity: number; discrepancy: boolean }>();
  const operation = useDurableOperation<{ discrepancy: boolean }>(`${scope}:attendance-supply:${attendance.id}:${item.sku}`);
  const physical = inventory.positions.find((entry) => entry.sku === item.sku && entry.locationId === locationId && entry.purpose === "INTERNAL")?.physical ?? 0;
  const confirm = async (mode: "new" | "recover" | "replay") => {
    const original = operation.request?.body as { quantity?: number } | undefined;
    const result = mode === "recover" ? await operation.recover() : mode === "replay" ? await operation.replay() : await operation.run({
      method: "POST", path: "/v1/inventory/consumptions", body: {
        sku: item.sku, locationId, purpose: "INTERNAL", quantity, attendanceId: attendance.id, attendanceRevision: attendance.revision,
        usedByStaffMemberId: attendance.attendedByStaffMemberId, effectiveAt: new Date().toISOString(), reason: "Insumo usado en la atención",
      },
    });
    if (result) setRegistered({ quantity: original?.quantity ?? quantity, discrepancy: result.discrepancy });
  };

  return <li className="attendance-supply-line">
    <strong>{item.name}</strong>
    {registered || (used > 0 && !operation.request) ? <p role="status">{registered ? registered.quantity : used} {item.unit} · Consumo registrado{registered?.discrepancy ? " con discrepancia de stock" : ""}.</p> : <>
      <QuantityStepper label={item.name} value={quantity} disabled={operation.locked} onChange={setQuantity} />
      {quantity > 0 && locations.length > 1 && <Field label={`Ubicación de ${item.name}`}>
        <select value={locationId} onChange={(event) => setLocationId(event.target.value)} disabled={operation.locked}>{locations.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}</select>
      </Field>}
      {quantity > Math.max(0, physical) && <p className="muted">El registro dejará una discrepancia de stock.</p>}
      {operation.error && <ErrorState title="Consumo por verificar" message={operation.error} />}
      {operation.request ? <>
        <Button loading={operation.busy} onClick={() => void confirm("recover")}>Comprobar consumo original</Button>
        {operation.state === "not-received" && <Button variant="secondary" onClick={() => void confirm("replay")}>Reenviar consumo original</Button>}
      </> : <Button variant="secondary" disabled={!quantity || !locationId || operation.locked} onClick={() => void confirm("new")}>Registrar {item.name}</Button>}
    </>}
  </li>;
}
