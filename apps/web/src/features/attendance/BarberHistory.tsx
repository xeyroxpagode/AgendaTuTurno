"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Button, EmptyState, ErrorState, Field, LoadingState, SegmentedControl, StatusPill, useViewTransition } from "@youngkingz/ui";
import { ModalSurface } from "@youngkingz/ui/interaction";
import { useStaffAccess } from "@/components/AppShell";
import { api } from "@/lib/api/client";
import { loadInventory, loadMovements, type InventorySnapshot, type StockMovement } from "@/features/inventory/api";
import { listAttendances, type AttendanceStatus, type AttendanceSummary } from "./api";
import "./barber-history.css";

type View = "ATTENDANCE" | "MOVEMENTS";
type AttendanceQueryStatus = "ALL" | AttendanceStatus;
const labels: Record<AttendanceStatus, string> = {
  IN_PROGRESS: "En curso", COMPLETED: "Completada", PARTIAL: "Parcial", INTERRUPTED: "Interrumpida",
};
const attendancePageSize = 30;

export function BarberHistory() {
  const access = useStaffAccess()?.context;
  const router = useRouter();
  const params = useSearchParams();
  const canAttend = access?.capabilities.includes("attendance.read") ?? false;
  const canReadStock = access?.capabilities.includes("inventory.read") ?? false;
  const view: View = canReadStock && (!canAttend || params.get("vista") === "movimientos") ? "MOVEMENTS" : "ATTENDANCE";
  const requested = params.get("estado");
  const status: AttendanceQueryStatus = requested && Object.hasOwn(labels, requested) ? requested as AttendanceStatus : "ALL";
  const panels = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const [timezone, setTimezone] = useState<string>();
  useViewTransition(panels, view, ["ATTENDANCE", "MOVEMENTS"]);
  const businessId = access?.businessId;
  useEffect(() => {
    if (!businessId) return;
    const controller = new AbortController();
    void api<{ timezone: string }>("/v1/businesses/current", { signal: controller.signal })
      .then((business) => { if (!controller.signal.aborted) setTimezone(business.timezone); }, () => undefined);
    return () => controller.abort();
  }, [businessId]);
  const dateLabel = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "short", timeZone: timezone });

  function setQuery(changes: Record<string, string | null>) {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value); else next.delete(key);
    }
    router.replace(next.size ? `/historial?${next}` : "/historial", { scroll: false });
  }

  const options = [
    ...(canAttend ? [{ value: "ATTENDANCE", label: "Atenciones", panelId: `${panelId}-attendance` }] : []),
    ...(canReadStock ? [{ value: "MOVEMENTS", label: "Movimientos", panelId: `${panelId}-movements` }] : []),
  ];
  const returnTo = params.size ? `/historial?${params}` : "/historial";

  return <section className="content barber-history" aria-labelledby="barber-history-title">
    <Link className="button ghost barber-history-back" href="/mas"><ChevronLeft size={16} aria-hidden="true" />Volver a Más</Link>
    <h1 className="page-title" id="barber-history-title">Mi historial</h1>
    {options.length > 1 && <SegmentedControl mode="tabs" label="Actividad profesional" options={options} value={view}
      onValueChange={(value) => setQuery({ vista: value === "MOVEMENTS" ? "movimientos" : null })} />}
    <div ref={panels}>
      {canAttend && <div role={options.length > 1 ? "tabpanel" : undefined} id={`${panelId}-attendance`}
        aria-labelledby={options.length > 1 ? `${panelId}-attendance-tab` : undefined} hidden={view !== "ATTENDANCE"}>
        <Field label="Estado de la atención"><select value={status} onChange={(event) => setQuery({ estado: event.target.value === "ALL" ? null : event.target.value })}>
          <option value="ALL">Todos</option>{Object.entries(labels).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select></Field>
        {view === "ATTENDANCE" && <AttendanceHistory key={status} status={status} returnTo={returnTo} dateLabel={dateLabel} />}
      </div>}
      {canReadStock && <div role={options.length > 1 ? "tabpanel" : undefined} id={`${panelId}-movements`}
        aria-labelledby={options.length > 1 ? `${panelId}-movements-tab` : undefined} hidden={view !== "MOVEMENTS"}>
        {view === "MOVEMENTS" && <MovementHistory dateLabel={dateLabel} />}
      </div>}
    </div>
  </section>;
}

function AttendanceHistory({ status, returnTo, dateLabel }: { status: AttendanceQueryStatus; returnTo: string; dateLabel: Intl.DateTimeFormat }) {
  const [items, setItems] = useState<AttendanceSummary[]>();
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError(false);
    void listAttendances({ status, limit: attendancePageSize + 1 }).then(({ items: rows }) => {
      if (!mounted) return;
      setItems(rows.slice(0, attendancePageSize));
      setMore(rows.length > attendancePageSize);
    }, () => { if (mounted) setError(true); }).finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, [status, retry]);

  async function loadMore() {
    const last = items?.at(-1);
    if (!last || loading) return;
    setLoading(true);
    setError(false);
    try {
      const { items: rows } = await listAttendances({ status, before: last.startedAt, beforeId: last.id, limit: attendancePageSize + 1 });
      setItems((prior) => [...(prior ?? []), ...rows.slice(0, attendancePageSize)]);
      setMore(rows.length > attendancePageSize);
    } catch { setError(true); }
    finally { setLoading(false); }
  }

  return <>
    {error && <ErrorState title="No pudimos consultar tus atenciones" onRetry={() => setRetry((value) => value + 1)} />}
    {loading && !items && <LoadingState label="Consultando tus atenciones…" />}
    {items?.length === 0 && !error && <EmptyState title="Sin atenciones" detail="No hay atenciones para el estado seleccionado." />}
    {items && items.length > 0 && <ul className="barber-history-list">{items.map((item) => <li key={item.id}>
      <Link className="barber-history-row" href={`/attendance?${new URLSearchParams({ atencion: item.id, returnTo })}`}>
        <span><strong>{item.contact.name ?? "Atención presencial"}</strong><small>{item.servicesPerformed.map((service) => service.name).join(" · ")}</small></span>
        <span><time dateTime={item.startedAt}>{dateLabel.format(new Date(item.startedAt))}</time><small>{labels[item.status]}</small></span>
        <ChevronRight size={16} aria-hidden="true" />
      </Link>
    </li>)}</ul>}
    {more && <Button variant="secondary" loading={loading} onClick={() => void loadMore()}>Ver más atenciones</Button>}
  </>;
}

function MovementHistory({ dateLabel }: { dateLabel: Intl.DateTimeFormat }) {
  const [items, setItems] = useState<StockMovement[]>();
  const [stock, setStock] = useState<InventorySnapshot>();
  const [cursor, setCursor] = useState<string | null>(null);
  const [selected, setSelected] = useState<StockMovement>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let mounted = true;
    setError(false);
    setLoading(true);
    void loadInventory().then((inventory) => { if (mounted) setStock(inventory); }, () => undefined);
    void loadMovements().then((page) => {
      if (!mounted) return;
      setItems(page.items);
      setCursor(page.nextCursor);
    }, () => { if (mounted) setError(true); }).finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, [retry]);

  function names(move: StockMovement) {
    return move.entries.map((entry) => stock?.items.find((item) => item.sku === entry.sku)?.name ?? entry.sku).join(" · ");
  }

  async function loadMore() {
    if (!cursor || loading) return;
    setLoading(true);
    setError(false);
    try {
      const page = await loadMovements(undefined, cursor);
      setItems((prior) => [...(prior ?? []), ...page.items]);
      setCursor(page.nextCursor);
    } catch { setError(true); }
    finally { setLoading(false); }
  }

  return <>
    {error && <ErrorState title="No pudimos consultar tus movimientos" onRetry={() => setRetry((value) => value + 1)} />}
    {loading && !items && <LoadingState label="Consultando tus movimientos…" />}
    {items?.length === 0 && !error && <EmptyState title="Sin movimientos" detail="Tus consumos registrados aparecen acá." />}
    {items && items.length > 0 && <ul className="barber-history-list">{items.map((item) => <li key={item.id}>
      <button type="button" className="barber-history-row" aria-haspopup="dialog" onClick={() => setSelected(item)}>
        <span><strong>{names(item)}</strong><small>{item.attendanceId ? "Consumo en atención" : "Consumo independiente"}</small></span>
        <span><time dateTime={item.effectiveAt}>{dateLabel.format(new Date(item.effectiveAt))}</time><small>{item.entries.map((entry) => entry.delta).join(" · ")}</small></span>
        <ChevronRight size={16} aria-hidden="true" />
      </button>
    </li>)}</ul>}
    {cursor && <Button variant="secondary" loading={loading} onClick={() => void loadMore()}>Ver más movimientos</Button>}
    {selected && <ModalSurface labelId="barber-movement-title" initialFocus="#barber-movement-title" className="yk-sheet barber-history-detail" onDismiss={() => setSelected(undefined)}>
      <h2 id="barber-movement-title" tabIndex={-1}>{names(selected)}</h2>
      <p>{selected.reason}</p>
      <dl className="review-list">{selected.entries.map((entry) => <div key={`${entry.sku}-${entry.locationId}-${entry.purpose}`}>
        <dt>{stock?.locations.find((location) => location.id === entry.locationId)?.name ?? "Ubicación"}</dt><dd>{entry.delta} unidades</dd>
      </div>)}</dl>
      {selected.discrepancy && <StatusPill tone="warning">Discrepancia de stock</StatusPill>}
      <Button type="button" variant="secondary" onClick={() => setSelected(undefined)}>Cerrar movimiento</Button>
    </ModalSurface>}
  </>;
}
