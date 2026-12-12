"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Button, StatusPill } from "@youngkingz/ui";
import { ModalSurface } from "@youngkingz/ui/interaction";
import { ordersApi, orderStatusLabels, type ClientOrder } from "@/features/orders/api";
import { businessHref, formatPrice } from "@/features/public-store/api";
import { ApiError } from "@/lib/api/client";
import { Field, Message } from "./ClientFrame";

type BusinessLink = { id: string; businessId: string; businessName: string };

const dateLabel = new Intl.DateTimeFormat("es-AR", { dateStyle: "medium" });

export function ClientOrders({ links, preferredBusinessId }: { links: BusinessLink[]; preferredBusinessId: string }) {
  const [businessOverride, setBusinessOverride] = useState("");
  const businessId = [businessOverride, preferredBusinessId].find((id) => links.some((item) => item.businessId === id))
    ?? links[0]?.businessId ?? "";

  return <section className="client-section client-order-history" aria-labelledby="client-requests">
    <h2 id="client-requests">Pedidos</h2>
    {links.length > 1 && <Field label="Barbería"><select value={businessId} onChange={(event) => setBusinessOverride(event.target.value)}>
      {links.map((link) => <option key={link.id} value={link.businessId}>{link.businessName}</option>)}
    </select></Field>}
    {businessId ? <OrdersForBusiness key={businessId} businessId={businessId} /> : <p className="muted">Todavía no tenés pedidos vinculados a tu cuenta.</p>}
    <Link className="button secondary" href={businessHref("/productos", preferredBusinessId || businessId)}>Ver productos</Link>
  </section>;
}

function OrdersForBusiness({ businessId }: { businessId: string }) {
  const [items, setItems] = useState<ClientOrder[] | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [retry, setRetry] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    setError("");
    void ordersApi.listClient(businessId).then(({ data }) => {
      if (!current) return;
      setItems(data.items);
      setCursor(data.nextCursor);
    }).catch(() => { if (current) setError("No pudimos consultar tus pedidos vinculados."); });
    return () => { current = false; };
  }, [businessId, retry]);

  async function loadMore() {
    if (loading || !cursor) return;
    setLoading(true);
    setError("");
    try {
      const { data } = await ordersApi.listClient(businessId, { cursor });
      setItems((previous) => [...(previous ?? []), ...data.items]);
      setCursor(data.nextCursor);
    } catch {
      setError("No pudimos cargar más pedidos.");
    } finally { setLoading(false); }
  }

  const order = items?.find((item) => item.id === selected);
  return <>
    {error && <><Message>{error}</Message><Button variant="secondary" onClick={() => setRetry((value) => value + 1)}>Reintentar</Button></>}
    {!items && !error && <p className="muted" role="status">Consultando pedidos…</p>}
    {items && !items.length && <p className="muted">Sin pedidos en esta barbería.</p>}
    {items && items.length > 0 && <ul className="client-order-list">{items.map((item) => <li key={item.id}>
      <button type="button" className="client-order-row" aria-haspopup="dialog" onClick={() => setSelected(item.id)}>
        <span><strong>{dateLabel.format(new Date(item.createdAt))}</strong><small>{item.lines.map((line) => line.name).join(" · ")}</small></span>
        <StatusPill tone={item.status === "READY" || item.status === "DELIVERED" ? "positive" : "neutral"}>{orderStatusLabels[item.status]}</StatusPill>
        <ChevronRight size={17} aria-hidden="true" />
      </button>
    </li>)}</ul>}
    {cursor && <Button variant="ghost" loading={loading} onClick={() => void loadMore()}>Ver más pedidos</Button>}
    {order && <ClientOrderDetail key={order.id} order={order} onClose={() => setSelected(null)}
      onChanged={(changed) => setItems((previous) => previous?.map((item) => item.id === changed.id ? changed : item) ?? [])}
      onReload={() => setRetry((value) => value + 1)} />}
  </>;
}

function ClientOrderDetail({ order, onClose, onChanged, onReload }: {
  order: ClientOrder; onClose: () => void; onChanged: (order: ClientOrder) => void; onReload: () => void;
}) {
  const [reason, setReason] = useState("");
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState<{ reason: string; revision: number; operationId: string } | null>(null);

  async function cancel(event: React.FormEvent) {
    event.preventDefault();
    if (busy || order.status !== "REQUESTED" || reason.trim().length < 3) return;
    const action = attempt?.reason === reason.trim() && attempt.revision === order.revision ? attempt : {
      reason: reason.trim(), revision: order.revision, operationId: crypto.randomUUID(),
    };
    setAttempt(action);
    setBusy(true);
    setError("");
    try {
      const { data } = await ordersApi.cancelClient(order.businessId, order.id, action.revision, action.reason, action.operationId);
      onChanged(data);
      setEditing(false);
      setAttempt(null);
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 409) {
        setError("El pedido cambió. Actualizamos sus datos antes de intentar otra vez.");
        onReload();
      } else setError("No pudimos comprobar la cancelación. Podés volver a consultar el pedido.");
    } finally { setBusy(false); }
  }

  return <ModalSurface className="yk-sheet client-order-detail" labelId="client-order-detail-title" initialFocus="#client-order-detail-title" onDismiss={() => { if (!busy) onClose(); }}>
    <h2 tabIndex={-1} id="client-order-detail-title">Tu pedido</h2>
    <p role="status"><StatusPill tone={order.status === "READY" || order.status === "DELIVERED" ? "positive" : "neutral"}>{orderStatusLabels[order.status]}</StatusPill></p>
    <ul className="client-order-lines">{order.lines.map((line) => <li key={line.sku}><strong>{line.name}</strong><span>×{line.confirmedQuantity ?? line.quantity}</span></li>)}</ul>
    <p>Total <strong>{formatPrice(order.totalConfirmedMinor ?? order.totalRequestedMinor, order.currency)}</strong></p>
    {error && <Message>{error}</Message>}
    {order.status === "REQUESTED" && (editing
      ? <form className="stack" onSubmit={cancel}>
        <Field label="Motivo de cancelación" value={reason} onChange={(event) => setReason(event.target.value)} disabled={busy} maxLength={500} />
        <Button variant="danger" type="submit" loading={busy} disabled={reason.trim().length < 3}>Confirmar cancelación</Button>
        <Button variant="ghost" disabled={busy} onClick={() => setEditing(false)}>Conservar pedido</Button>
      </form>
      : <Button variant="secondary" onClick={() => setEditing(true)}>Cancelar pedido</Button>)}
    <Button variant="ghost" disabled={busy} onClick={onClose}>Cerrar detalle</Button>
  </ModalSurface>;
}
