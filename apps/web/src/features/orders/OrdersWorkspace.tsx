"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { ChevronRight, X } from "lucide-react";
import { Button, EntityRow, ErrorState, Field } from "@youngkingz/ui";
import { ModalSurface } from "@youngkingz/ui/interaction";
import { useStaffAccess } from "@/components/AppShell";
import { financeApi } from "@/features/finance/api";
import { useDurableOperation } from "@/features/finance/useDurableOperation";
import { OrderPrimaryAction } from "./OrderPrimaryAction";
import { formatARS, orderStatusLabels, ordersApi, type OrderHistoryEntry, type OrderStatus, type OrderView } from "./api";
import "./orders.css";

type Task = "ready" | "deliver" | "cancel" | "reject";
type Action = Task | "confirm" | "prepare";
type CashSession = Awaited<ReturnType<typeof financeApi.cashSessions>>[number];
const mayCancel: OrderStatus[] = ["REQUESTED", "CONFIRMED", "PREPARING", "READY"];
const done: OrderStatus[] = ["DELIVERED", "REJECTED", "CANCELLED"];
const primary: Partial<Record<OrderStatus, Action>> = { REQUESTED: "confirm", CONFIRMED: "prepare", PREPARING: "ready", READY: "deliver" };
const auditLabels: Record<string, string> = {
  "order.requested": "Solicitud recibida", "order.confirmed": "Pedido confirmado",
  "order.preparing": "Preparación iniciada", "order.ready": "Listo para retiro",
  "order.delivered": "Retiro registrado", "order.delivered_to_third_party": "Retiro por un tercero",
  "order.cancelled": "Pedido cancelado", "order.rejected": "Solicitud rechazada",
  "order.pickup_prepared": "Retiro iniciado", "order.incident.money_unknown": "Cobro por verificar",
};
const timestamp = (value: string) => new Date(value).toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" });

function OrderHistory({ orderId, revision }: { orderId: string; revision: number }) {
  const [entries, setEntries] = useState<OrderHistoryEntry[]>();
  const [next, setNext] = useState<string | null>(null);
  const [failure, setFailure] = useState<{ cursor?: string }>();
  const [loading, setLoading] = useState(false);
  const active = useRef<AbortController | null>(null);

  const load = useCallback(async (cursor?: string) => {
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    setFailure(undefined);
    setLoading(true);
    try {
      const { data } = await ordersApi.history(orderId, cursor, controller.signal);
      if (controller.signal.aborted) return;
      setEntries((previous) => cursor ? [...(previous ?? []), ...data.items] : data.items);
      setNext(data.nextCursor);
    } catch {
      if (!controller.signal.aborted) setFailure({ cursor });
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    void load();
    return () => active.current?.abort();
  }, [load, revision]);

  return <section className="ord-audit" aria-label="Historial del pedido" aria-busy={loading}>
    <h4>Historial</h4>
    {failure && <ErrorState title="No pudimos leer el historial del pedido" onRetry={() => void load(failure.cursor)} />}
    {entries && (entries.length
      ? <ul>{entries.map((entry) => <li key={entry.id}>{auditLabels[entry.action] ?? "Actualización del pedido"} · {timestamp(entry.occurredAt)}</li>)}</ul>
      : <p>Sin movimientos en el registro consultado.</p>)}
    {next && !failure && <Button variant="ghost" loading={loading} onClick={() => void load(next)}>Ver movimientos anteriores</Button>}
  </section>;
}

function OrderTask({title, close, children}: {title: string; close: () => void; children: ReactNode}) {
  return <ModalSurface labelId="order-task-title" initialFocus="#order-task-title" className="ord-deliver-dialog yk-sheet" onDismiss={close}>
    <header><h2 id="order-task-title" tabIndex={-1}>{title}</h2><button type="button" className="store-icon" aria-label="Cerrar" onClick={close}><X size={20} aria-hidden="true" /></button></header>
    {children}
  </ModalSurface>;
}

function DeliverForm({order, onConfirm}: {order: OrderView; onConfirm: (body: object) => void}) {
  const [name, setName] = useState("");
  const [receiver, setReceiver] = useState<"CUSTOMER" | "THIRD_PARTY">("CUSTOMER");
  const [verification, setVerification] = useState<"DOCUMENT" | "STAFF_VERIFIED" | "">("");
  const [cashId, setCashId] = useState("");
  const [received, setReceived] = useState(false);
  const [sessions, setSessions] = useState<CashSession[]>();
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const total = order.totalConfirmedMinor ?? order.totalRequestedMinor;

  useEffect(() => {
    let current = true;
    void financeApi.cashSessions({ status: "OPEN", limit: 100 }).then((items) => {
      if (!current) return;
      setSessions(items);
      if (items.length === 1) setCashId(items[0]!.cashSessionId);
    }, () => { if (current) setError(true); });
    return () => { current = false; };
  }, [retry]);

  return <form className="ord-task-content" onSubmit={(event) => {
    event.preventDefault();
    if (!name.trim() || !verification || !received || !sessions?.some((session) => session.cashSessionId === cashId)) return;
    onConfirm({ receiver: { kind: receiver, name: name.trim(), verificationMethod: verification },
      components: [{ method: "CASH", amountMinor: total, outcome: "CONFIRMED" }], cashSessionId: cashId });
  }}>
    <Field label="Nombre de quien retira" value={name} onChange={(event) => setName(event.target.value)} required maxLength={120} />
    <Field label="Quién retira"><select value={receiver} onChange={(event) => setReceiver(event.target.value as typeof receiver)}><option value="CUSTOMER">Quien hizo el pedido</option><option value="THIRD_PARTY">Otra persona autorizada</option></select></Field>
    <Field label="Cómo verificaste el retiro"><select required value={verification} onChange={(event) => setVerification(event.target.value as typeof verification)}><option value="">Elegir verificación</option><option value="DOCUMENT">Documento verificado</option><option value="STAFF_VERIFIED">Identidad verificada por recepción</option></select></Field>
    {!sessions && !error && <p role="status">Consultando cajas abiertas…</p>}
    {error && <ErrorState title="Cajas sin cargar" message="No pudimos comprobar las cajas abiertas." onRetry={() => {setError(false);setRetry((value) => value + 1);}} />}
    {sessions?.length === 0 && <p role="status">Abrí una caja antes de registrar este retiro en efectivo. <Link href="/caja">Ir a Caja</Link></p>}
    {Boolean(sessions?.length) && <Field label="Caja abierta"><select value={cashId} onChange={(event) => setCashId(event.target.value)} required><option value="">Elegir caja</option>{sessions?.map((item) => <option key={item.cashSessionId} value={item.cashSessionId}>{item.cashboxName} · {timestamp(item.openedAt)}</option>)}</select></Field>}
    <label className="ord-check"><input type="checkbox" checked={received} onChange={(event) => setReceived(event.target.checked)} />Recibí {formatARS(total)} en efectivo</label>
    <Button type="submit" disabled={!name.trim() || !cashId || !verification || !received}>Confirmar retiro</Button>
  </form>;
}

function ReadyForm({order, onConfirm}: {order: OrderView; onConfirm: (body: object) => void}) {
  const [checked, setChecked] = useState<string[]>([]);
  const lines = order.lines.map((line) => ({ sku: line.sku, quantity: line.confirmedQuantity ?? line.quantity }));
  return <form className="ord-task-content" onSubmit={(event) => {
    event.preventDefault();
    if (lines.length && checked.length === lines.length) onConfirm({ verifiedLines: lines });
  }}>
    <fieldset className="ord-verified-lines"><legend>Artículos preparados</legend>
      {order.lines.map((line) => <label className="ord-check" key={line.id}><input type="checkbox" checked={checked.includes(line.id)}
        onChange={(event) => setChecked(event.target.checked ? [...checked, line.id] : checked.filter((id) => id !== line.id))} />{line.confirmedQuantity ?? line.quantity} × {line.name}</label>)}
    </fieldset>
    <Button type="submit" disabled={!lines.length || checked.length !== lines.length}>Confirmar preparación</Button>
  </form>;
}

function ReasonForm({onConfirm}: {onConfirm: (body: object) => void}) {
  const [reason, setReason] = useState("");
  return <form className="ord-task-content" onSubmit={(event) => {event.preventDefault(); if (reason.trim().length >= 3) onConfirm({reason: reason.trim()});}}>
    <Field label="Motivo"><textarea rows={3} minLength={3} maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} required /></Field>
    <Button type="submit" disabled={reason.trim().length < 3}>Confirmar</Button>
  </form>;
}

export function OrdersWorkspace() {
  const context = useStaffAccess()?.context;
  const capabilities = context?.capabilities ?? [];
  const deliveryAllowed = capabilities.includes("orders.deliver") && capabilities.includes("checkout.create");
  const [items, setItems] = useState<OrderView[]>([]);
  const [status, setStatus] = useState("ALL");
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [selected, setSelected] = useState<OrderView | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [task, setTask] = useState<Task | null>(null);
  const operation = useDurableOperation<object>([context?.businessId, context?.roleAssignmentId, "staff-orders"].join(":"));

  const load = useCallback(async (filter: string, cursor?: string, signal?: AbortSignal) => {
    setLoading(true);
    setError("");
    try {
      const { data } = await ordersApi.list({status: filter, cursor}, signal);
      if (signal?.aborted) return;
      setItems((previous) => cursor ? [...previous, ...data.items.filter((item) => !previous.some((entry) => entry.id === item.id))] : data.items);
      setNextCursor(data.nextCursor);
    } catch {
      if (!signal?.aborted) setError("No pudimos consultar la bandeja de pedidos.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void load(status, undefined, controller.signal);
    return () => controller.abort();
  }, [load, status]);

  async function finish(orderId: string, result: object | undefined) {
    if (!result) return;
    setNotice("Operación registrada.");
    try {
      const { data } = await ordersApi.detail(orderId);
      setSelected(data);
      await load(status);
    } catch { setError("El cambio se registró. Actualizá la bandeja para ver el estado del pedido."); }
  }

  function pendingOrderId() { return operation.request?.path.split("/")[3]; }

  async function submit(action: Action, extra: object = {}) {
    if (!selected || operation.locked) return;
    setTask(null);
    setNotice("");
    await finish(selected.id, await operation.run({
      path: `/v1/orders/${selected.id}/${action}`, method: "POST",
      body: { expectedRevision: selected.revision, ...extra },
    }));
  }

  async function resolvePending(replay: boolean) {
    const id = pendingOrderId();
    if (id) await finish(id, await (replay ? operation.replay() : operation.recover()));
  }

  function act(action: Action) {
    if (action === "confirm" || action === "prepare") void submit(action);
    else setTask(action);
  }

  const canReadHistory = capabilities.includes("orders.read");
  const action = selected ? primary[selected.status] : undefined;
  const statusLabels = Object.entries(orderStatusLabels);

  return <section className="ord-workspace" aria-label="Pedidos de productos">
    <header className="ord-header"><h2>Pedidos de productos</h2>
      <Field label="Estado"><select disabled={operation.locked} value={status} onChange={(event) => {setStatus(event.target.value);setSelected(null);setHistoryOpen(false);}}>
        <option value="ALL">Todos los estados</option>{statusLabels.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select></Field>
    </header>
    {error && <ErrorState title="Pedidos" message={error} onRetry={() => void load(status)} />}
    {notice && <div className="ord-banner ord-ok" role="status">{notice}</div>}
    {operation.error && <p className="ord-banner" role="alert">{operation.error}</p>}
    {operation.state === "unknown" && <Button onClick={() => void resolvePending(false)}>Consultar intento pendiente</Button>}
    {operation.state === "not-received" && <Button onClick={() => void resolvePending(true)}>Reenviar el mismo intento</Button>}
    {loading && <p role="status">Cargando pedidos…</p>}
    <div className="ord-grid">
      <section className="ord-list" aria-label="Bandeja de pedidos">
        {items.map((order) => <EntityRow key={order.id} className={`ord-row ${selected?.id===order.id ? "is-active" : ""}`}
          label={order.lines[0]?.name ?? "Pedido"} subtitle={[`#${order.id.slice(0,8)}`, order.lines[0]?.sku, timestamp(order.createdAt)].filter(Boolean).join(" · ")}
          onSelect={() => {setSelected(order);setHistoryOpen(false);setNotice("");}} trailing={<><span className={`ord-badge ord-${order.status.toLowerCase()}`}>{orderStatusLabels[order.status]}</span><ChevronRight size={16} aria-hidden="true" /></>} />)}
        {!loading && !items.length && <p className="ord-muted" role="status">No hay pedidos con este filtro.</p>}
        {nextCursor && <Button variant="ghost" loading={loading} onClick={() => void load(status,nextCursor)}>Ver más pedidos</Button>}
      </section>
      {selected && <article className="ord-detail" aria-label="Detalle del pedido">
        <header><h3>Pedido #{selected.id.slice(0,8)}</h3><span className={`ord-badge ord-${selected.status.toLowerCase()}`}>{orderStatusLabels[selected.status]}</span></header>
        <p className="ord-meta">{selected.customerKind === "CLIENT" ? "Cliente registrado" : "Invitado"} · {timestamp(selected.createdAt)}</p>
        <ul className="ord-lines">{selected.lines.map((line) => <li key={line.id}>
          <span>{line.name} <small>{line.sku}</small></span><span>{line.confirmedQuantity ?? line.quantity} u.</span>
          <span className="ord-amount">{formatARS(line.confirmedPriceMinor ?? line.unitPriceMinor)}</span>
        </li>)}</ul>
        <p className="ord-total">Total <strong>{formatARS(selected.totalConfirmedMinor ?? selected.totalRequestedMinor)}</strong></p>
        {action && (action !== "deliver" || deliveryAllowed) && <OrderPrimaryAction status={selected.status} role={context?.role}
          capabilities={capabilities} busy={operation.locked} onAction={() => act(action)} />}
        {done.includes(selected.status) && <p className="ord-meta">{selected.rejectionReason || selected.cancellationReason || (selected.status === "DELIVERED" ? "Retiro registrado." : orderStatusLabels[selected.status])}</p>}
        <div className="ord-secondary">
          {capabilities.includes("orders.cancel") && mayCancel.includes(selected.status) && <Button variant="secondary" disabled={operation.locked} onClick={() => act("cancel")}>Cancelar pedido</Button>}
          {capabilities.includes("orders.reject") && selected.status === "REQUESTED" && <Button variant="secondary" disabled={operation.locked} onClick={() => act("reject")}>Rechazar</Button>}
          {canReadHistory && <Button variant="ghost" aria-expanded={historyOpen} onClick={() => setHistoryOpen((open) => !open)}>Historial e incidencias</Button>}
        </div>
        {canReadHistory && historyOpen && <OrderHistory key={`${context?.businessId}:${context?.roleAssignmentId}:${selected.id}`} orderId={selected.id} revision={selected.revision} />}
      </article>}
    </div>
    {task && selected && <OrderTask title={{ready:"Verificar preparación",deliver:"Registrar retiro",cancel:"Cancelar pedido",reject:"Rechazar pedido"}[task]} close={() => setTask(null)}>
      {task === "ready" ? <ReadyForm order={selected} onConfirm={(body) => void submit(task,body)} />
        : task === "deliver" ? <DeliverForm order={selected} onConfirm={(body) => void submit(task,body)} />
        : <ReasonForm onConfirm={(body) => void submit(task,body)} />}
    </OrderTask>}
  </section>;
}
