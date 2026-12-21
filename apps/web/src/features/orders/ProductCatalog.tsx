"use client";

import "@/features/public-store/client-store.css";
import "./orders.css";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, ChevronRight, ShoppingBag } from "lucide-react";
import { Button, EmptyState, Field, StatusPill } from "@youngkingz/ui";
import { QuantityStepper } from "@youngkingz/ui/interaction";
import { ApiError } from "@/lib/api/client";
import { createClient } from "@/lib/supabase/client";
import { businessHref, formatPrice } from "@/features/public-store/api";
import { ordersApi, orderStatusLabels, type GuestOrder, type PublicOrderRequest, type PublicProduct } from "./api";
import { accountPrincipal, addDraft, clearDraft, guestPrincipal, maxLines, maxQuantity, pendingKey, readDraft, transferGuestDraft, writeDraft, type DraftLine } from "./order-draft";

/**
 * Identidad para el almacenamiento local. La API verifica la sesión y el vínculo.
 */
function useOrderPrincipal(): string | null {
  const [principal, setPrincipal] = useState<string | null>(null);
  useEffect(() => {
    const { data: { subscription } } = createClient().auth.onAuthStateChange((_, session) => {
      setPrincipal(accountPrincipal(session?.user.id));
    });
    return () => subscription.unsubscribe();
  }, []);
  return principal;
}

type PendingOrder = { operationId: string; input?: PublicOrderRequest; proof?: string };
type Receipt = { orderId: string; audience: "CLIENT" | "GUEST"; token?: string };

const credentialKey = (orderId: string) => `ykz-h06-credential:${orderId}`;

function productMedia(product: PublicProduct, eager = false) {
  return product.imageUrl
    ? <img src={product.imageUrl} alt="" width={480} height={360} loading={eager ? "eager" : "lazy"} />
    : <span className="store-product-placeholder" aria-hidden="true"><ShoppingBag size={28} /></span>;
}

export function ProductCatalog({ businessId }: { businessId: string }) {
  const principal = useOrderPrincipal();
  return <CatalogForPrincipal key={`${businessId}:${principal}`} businessId={businessId} principal={principal} />;
}

function CatalogForPrincipal({ businessId, principal }: { businessId: string; principal: string | null }) {
  const [transferOffer, setTransferOffer] = useState<DraftLine[] | null>(null);
  const [products, setProducts] = useState<PublicProduct[] | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [draft, setDraft] = useState<DraftLine[]>([]);
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState<PendingOrder | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [busy, setBusy] = useState(false);
  const [showToken, setShowToken] = useState(false);
  const [message, setMessage] = useState("");
  const submitting = useRef(false);

  useEffect(() => {
    if (!principal) return;
    setDraft(readDraft(businessId, principal));
    try {
      const saved = sessionStorage.getItem(pendingKey(businessId, principal));
      if (saved) setPending(JSON.parse(saved) as PendingOrder);
      // Transferencia EXPLÍCITA al entrar con cuenta: se ofrece, no se aplica sola.
      if (principal.startsWith("account-")) {
        const guestId = guestPrincipal();
        const guest = readDraft(businessId, guestId);
        const own = readDraft(businessId, principal);
        if (guest.length && !own.length && !saved && !sessionStorage.getItem(pendingKey(businessId, guestId))) setTransferOffer(guest);
      }
    } catch {
      setError("No pudimos recuperar el estado de tu solicitud anterior.");
    }
  }, [businessId, principal]);

  const load = useCallback(async (cursor?: string) => {
    setLoading(true);
    setLoadError("");
    try {
      const { data } = await ordersApi.publicCatalog(businessId, cursor);
      setProducts((previous) => cursor ? [...(previous ?? []), ...data.items] : data.items);
      setCursor(data.nextCursor);
    } catch { setLoadError("No pudimos consultar el catálogo de esta barbería."); }
    finally { setLoading(false); }
  }, [businessId]);

  useEffect(() => { void load(); }, [load]);

  function update(lines: DraftLine[]) {
    setDraft(lines);
    if (!principal) return;
    try { writeDraft(businessId, principal, lines); }
    catch { setError("Tu solicitud está en pantalla. El navegador no permitió guardar el borrador para después."); }
  }

  async function submit(retry = false) {
    if (submitting.current || !principal || (retry ? !pending?.input : Boolean(pending) || !draft.length)) return;
    submitting.current = true;
    setError("");
    setMessage("");
    setBusy(true);
    const authUserId = principal.startsWith("account-") ? principal.slice("account-".length) : "";
    const operation: PendingOrder = pending ?? {
      operationId: crypto.randomUUID(),
      input: { businessId, lines: draft.map(({ sku, quantity, priceMinor }) => ({ sku, quantity, expectedUnitPriceMinor: priceMinor })) },
      proof: authUserId ? undefined : btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))))
        .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""),
    };
    try {
      const { input, proof, operationId } = operation;
      if (!input || input.businessId !== businessId || (!authUserId && !proof)) return;
      if (!retry) {
        sessionStorage.setItem(pendingKey(businessId, principal), JSON.stringify(operation));
        setPending(operation);
      }
      if (authUserId) {
        const { data } = await ordersApi.requestClient(input, operationId, authUserId);
        setReceipt({ orderId: data.id, audience: "CLIENT" });
      } else {
        const { data } = await ordersApi.requestGuest(input, operationId, proof!);
        const token = data.credential?.token;
        if (token) sessionStorage.setItem(credentialKey(data.id), token);
        setReceipt({ orderId: data.id, audience: "GUEST", token });
      }
      setDraft([]);
      clearDraft(businessId, principal);
      setPending(null);
      setShowToken(false);
    } catch (cause) {
      if (cause instanceof ApiError && cause.status < 500 && cause.status !== 429 && (cause.status !== 409 || cause.code === "STALE_REVISION")) {
        if (!retry || cause.code === "STALE_REVISION") {
          sessionStorage.removeItem(pendingKey(businessId, principal));
          setPending(null);
        }
        if (authUserId && cause.code === "ORDER_NOT_OWNED") {
          setError("Consultá con esta barbería para vincular tu cuenta o solicitar el pedido con su ayuda.");
        } else if (cause.code === "STALE_REVISION") {
          setError("El precio cambió. Revisá el catálogo y confirmá los artículos antes de enviar.");
          void load();
        } else if (cause.status === 401 || cause.code === "MFA_REQUIRED") {
          setError("Volvé a ingresar y verificá tu cuenta para continuar con esta solicitud.");
        } else {
          setError(retry ? "No pudimos recuperar esta solicitud. Consultá con la barbería." : "No se pudo enviar. Revisá los productos y volvé a intentarlo.");
        }
      } else {
        setError("No pudimos comprobar si el local recibió tu solicitud. Consultá con la barbería antes de enviar otra.");
      }
    } finally {
      setBusy(false);
      submitting.current = false;
    }
  }

  async function copy() {
    if (!receipt?.token) return;
    try { await navigator.clipboard.writeText(receipt.token); setMessage("Credencial copiada."); }
    catch { setMessage("No pudimos copiarla. Podés mostrar la credencial para copiarla manualmente."); }
  }

  const visible = products?.filter((product) => !filter || product.category === filter) ?? [];
  const categories = [...new Set(products?.map((item) => item.category).filter(Boolean))];
  const lineCount = draft.reduce((count, line) => count + line.quantity, 0);
  /**
   * REV-C06.03 · Revisión real contra el catálogo vigente: si un producto se
   * retiró o cambió de precio desde que se armó la cesta, no se envía hasta
   * reconfirmar explícitamente.
   */
  const priceChanges = !products ? [] : draft.flatMap((line) => {
    const product = products.find((entry) => entry.sku === line.sku);
    if (!product) return [{ sku: line.sku, name: line.name, reason: "Ya no está disponible" }];
    if (product.priceMinor !== line.priceMinor) return [{ sku: line.sku, name: line.name, reason: `Precio actualizado: ${formatPrice(product.priceMinor, product.currency)}` }];
    return [];
  });

  return <section className="store-product-catalog" aria-labelledby="store-product-title">
    <header className="store-page-heading">
      <div><h1 id="store-product-title">Productos</h1><p className="muted">Elegí los productos que querés retirar en la barbería.</p></div>
      <Link className="button secondary" href="#mi-solicitud">Ver solicitud{lineCount ? ` (${lineCount})` : ""}</Link>
    </header>
    {receipt && <section className="store-order-receipt" aria-labelledby="order-receipt-title">
      <Check size={21} aria-hidden="true" /><div>
        <h2 id="order-receipt-title">Solicitud enviada</h2>
        {receipt.token ? <>
          <p>Guardá la credencial privada: con ella consultás el estado del retiro.</p>
          <div className="inline">
            {showToken && <code>{receipt.token}</code>}
            <Button variant="secondary" onClick={() => setShowToken((value) => !value)}>{showToken ? "Ocultar credencial" : "Mostrar credencial"}</Button>
            <Button variant="ghost" onClick={() => void copy()}>Copiar credencial</Button>
          </div>
        </> : receipt.audience === "GUEST" ? <p>No pudimos recuperar la credencial. Consultá con la barbería si no la guardaste antes.</p> : null}
        {message && <p role="status">{message}</p>}
        <Link className="button secondary" href={businessHref(receipt.audience === "CLIENT" ? "/cliente/mis-cosas" : `/pedidos/${receipt.orderId}`, businessId)}>Ver estado del retiro <ChevronRight size={17} aria-hidden="true" /></Link>
      </div>
    </section>}
    <div className="store-order-layout">
      <div>
        {categories.length > 1 && <Field label="Categoría"><select value={filter} onChange={(event) => setFilter(event.target.value)}>
          <option value="">Todas las categorías</option>{categories.map((category) => <option key={category}>{category}</option>)}
        </select></Field>}
        {loading && <p role="status" className="muted">Cargando catálogo…</p>}
        {loadError && <p className="notice error" role="alert">{loadError} <Button variant="ghost" onClick={() => void load()}>Reintentar</Button></p>}
        {visible.length > 0 && <ul className="store-catalog-grid">
          {visible.map((product, index) => <li key={product.sku} className={index === 0 ? "store-catalog-card store-catalog-featured" : "store-catalog-card"}>
            <Link href={businessHref(`/productos/${encodeURIComponent(product.sku)}`, businessId)} className="store-catalog-card-link">
              {productMedia(product, index === 0)}
              <span>{product.category && <small>{product.category}</small>}<strong>{product.name}</strong><span>{formatPrice(product.priceMinor, product.currency)}</span></span>
            </Link>
            <Button type="button" variant="secondary" aria-label={`Agregar ${product.name} a la solicitud`}
              disabled={!principal || busy || Boolean(pending) || (draft.find((line) => line.sku === product.sku)?.quantity ?? 0) >= maxQuantity}
              onClick={() => update(addDraft(draft, product, 1))}>Agregar</Button>
          </li>)}
        </ul>}
        {products?.length === 0 && <EmptyState title="No hay productos publicados" detail="Cuando la barbería publique productos, aparecerán acá." />}
        {cursor && <Button variant="ghost" disabled={loading} onClick={() => void load(cursor)}>Ver más productos</Button>}
      </div>
      <aside id="mi-solicitud" className="store-order-review" aria-labelledby="store-draft-title">
        <h2 id="store-draft-title">Tu solicitud</h2>
        {error && <p role="alert" className="notice error">{error}</p>}
        {transferOffer && principal?.startsWith("account-") && <div className="notice" role="status">
          <p>Tenés {transferOffer.length} producto{transferOffer.length === 1 ? "" : "s"} elegido{transferOffer.length === 1 ? "" : "s"} antes de iniciar sesión. ¿Los pasás a tu cuenta?</p>
          <div className="inline">
            <Button type="button" variant="secondary" onClick={() => {
              const moved = transferGuestDraft(businessId, principal.slice("account-".length));
              setDraft(readDraft(businessId, principal));
              setTransferOffer(null);
              setMessage(moved.length ? "Pasamos tu selección a esta cuenta." : "No se pudo transferir la selección.");
            }}>Pasar mi selección</Button>
            <Button type="button" variant="ghost" onClick={() => setTransferOffer(null)}>Descartar</Button>
          </div>
        </div>}
        {message && <p role="status" className="muted">{message}</p>}
        {!busy && pending && <div>
          <p>La solicitud está pendiente de comprobación. Conservamos tu referencia de envío.</p>
          {pending.input && <Button type="button" variant="secondary" onClick={() => void submit(true)}>Comprobar solicitud</Button>}
        </div>}
        {draft.length ? <>
          <ul className="store-order-lines">{draft.map((line) => <li key={line.sku}>
            <strong>{line.name}</strong>
            <QuantityStepper label={line.name} value={line.quantity} disabled={busy || Boolean(pending)} onChange={(quantity) => update(quantity === 0
              ? draft.filter((entry) => entry.sku !== line.sku)
              : draft.map((entry) => entry.sku === line.sku ? { ...entry, quantity } : entry))} />
            <span>{formatPrice(line.priceMinor * line.quantity)}</span>
          </li>)}</ul>
          <p className="ord-total">Total estimado <strong>{formatPrice(draft.reduce((sum, line) => sum + line.priceMinor * line.quantity, 0))}</strong></p>
          <p className="muted">La barbería confirma los artículos y el importe antes del retiro.</p>
          {priceChanges.length > 0 && <div className="notice" role="alert">
            <p>Cambiaron precios o disponibilidad desde que armaste la solicitud. Revisá antes de enviar.</p>
            <ul>{priceChanges.map((change) => <li key={change.sku}>{change.name}: {change.reason}</li>)}</ul>
            <Button type="button" variant="secondary" onClick={() => {
              // Reconformación explícita: se adopta el catálogo vigente y se retiran los retirados.
              update(draft.flatMap((line) => {
                const product = products?.find((entry) => entry.sku === line.sku);
                return product ? [{ ...line, name: product.name, priceMinor: product.priceMinor }] : [];
              }));
            }}>Actualizar y reconfirmar</Button>
          </div>}
          <Button type="button" loading={busy} disabled={!principal || !products || Boolean(pending) || priceChanges.length > 0} onClick={() => void submit()}>Enviar solicitud</Button>
        </> : <p className="muted">Agregá productos del catálogo para preparar tu solicitud.</p>}
      </aside>
    </div>
  </section>;
}

export function ProductDetail({ sku, businessId }: { sku: string; businessId: string }) {
  const principal = useOrderPrincipal();
  const [product, setProduct] = useState<PublicProduct | null>(null);
  const [selected, setSelected] = useState(sku);
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState("");
  const [added, setAdded] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!businessId) return;
    let current = true;
    setError("");
    void ordersApi.publicProduct(businessId, sku).then((result) => { if (current) setProduct(result.data); }).catch(() => {
      if (current) setError("No pudimos encontrar este producto publicado.");
    });
    return () => { current = false; };
  }, [businessId, sku, retry]);

  function add() {
    if (!product || quantity === 0 || !principal) return;
    const choice = product.variants.find((variant) => variant.sku === selected) ?? product;
    try {
      if (sessionStorage.getItem(pendingKey(businessId, principal))) {
        setError("Tu solicitud anterior sigue pendiente de comprobación.");
        return;
      }
      const lines = readDraft(businessId, principal);
      if (lines.length >= maxLines && !lines.some((line) => line.sku === choice.sku)) {
        setError("La solicitud admite hasta 50 productos distintos.");
        return;
      }
      writeDraft(businessId, principal, addDraft(lines, choice, quantity));
      setAdded(true);
    } catch { setError("Tu navegador no permitió guardar la solicitud."); }
  }

  const selectedPrice = product?.variants.find((variant) => variant.sku === selected)?.priceMinor ?? product?.priceMinor ?? 0;
  return <section className="store-product-detail" aria-label="Detalle de producto">
    <Link className="button ghost" href={businessHref("/productos", businessId)}><ArrowLeft size={17} aria-hidden="true" />Volver al catálogo</Link>
    {!businessId && <p role="status">Elegí una barbería para consultar este producto.</p>}
    {businessId && !product && !error && <p role="status">Cargando producto…</p>}
    {error && <p className="notice error" role="alert">{error}{!product && <Button variant="ghost" onClick={() => setRetry((value) => value + 1)}>Reintentar</Button>}</p>}
    {product && <article className="store-product-editorial">
      <div className="store-product-editorial-media">{productMedia(product, true)}</div>
      <div className="store-product-summary">
        {product.category && <p className="eyebrow">{product.category}</p>}
        <h1>{product.name}</h1>
        <p className="store-product-price">{formatPrice(selectedPrice, product.currency)}</p>
        {product.description && <p className="muted">{product.description}</p>}
        {product.variants.length > 0 && <Field label="Variante"><select value={selected} onChange={(event) => { setSelected(event.target.value); setAdded(false); }}>
          <option value={product.sku}>{product.name}</option>
          {product.variants.map((variant) => <option key={variant.sku} value={variant.sku}>{variant.name} · {formatPrice(variant.priceMinor, product.currency)}</option>)}
        </select></Field>}
        <div className="store-product-quantity"><QuantityStepper label={product.name} value={quantity} onChange={(value) => { setQuantity(value); setAdded(false); }} />
          <strong>{formatPrice(selectedPrice * quantity, product.currency)}</strong></div>
        <Button type="button" disabled={!principal || quantity === 0} onClick={add}>Agregar a la solicitud</Button>
        {added && <>
          <p role="status">Producto agregado a tu solicitud.</p>
          <Link className="button secondary" href={businessHref("/productos", businessId) + "#mi-solicitud"}>Ver mi solicitud</Link>
        </>}
      </div>
    </article>}
  </section>;
}

export function GuestOrderTracking({ businessId, orderId }: { businessId: string; orderId: string }) {
  const [token, setToken] = useState("");
  const [view, setView] = useState<GuestOrder | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  // Cancelación por fase con identidad durable (no oculta el intento incierto).
  const [cancelReason, setCancelReason] = useState("");
  const [cancelAttempt, setCancelAttempt] = useState<{ reason: string; revision: number; operationId: string } | null>(null);
  const [cancelMessage, setCancelMessage] = useState("");
  const [cancelError, setCancelError] = useState("");

  const load = useCallback(async (credential: string) => {
    if (!businessId || !credential) return;
    setBusy(true);
    setError("");
    try {
      const result = await ordersApi.trackGuest(businessId, orderId, credential);
      setView(result.data);
      sessionStorage.setItem(credentialKey(orderId), credential);
      setToken("");
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 404) setError("No pudimos abrir el pedido con esta credencial.");
      else setError("No pudimos consultar el pedido. Intentá de nuevo.");
    } finally { setBusy(false); }
  }, [businessId, orderId]);

  useEffect(() => {
    const saved = sessionStorage.getItem(credentialKey(orderId));
    if (saved) void load(saved);
  }, [load, orderId]);

  async function cancel() {
    const credential = sessionStorage.getItem(credentialKey(orderId)) ?? "";
    if (busy || !view || view.status !== "REQUESTED" || cancelReason.trim().length < 3 || !credential) return;
    const action = cancelAttempt?.reason === cancelReason.trim() && cancelAttempt.revision === view.revision ? cancelAttempt : {
      reason: cancelReason.trim(), revision: view.revision, operationId: crypto.randomUUID(),
    };
    setCancelAttempt(action);
    setBusy(true); setCancelError(""); setCancelMessage("");
    try {
      // Reintento conserva operationId+payload: un solo efecto aunque la respuesta se pierda.
      const result = await ordersApi.cancelGuest(businessId, orderId, credential, action.revision, action.reason, action.operationId);
      setView((current) => current ? { ...current, status: result.data.status, revision: result.data.revision } : current);
      setCancelMessage("Solicitud cancelada.");
      setCancelReason(""); setCancelAttempt(null);
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 409) {
        setCancelError("La solicitud cambió. Actualizamos su estado antes de reintentar.");
        await load(credential);
      } else setCancelError("No pudimos comprobar la cancelación. Conservamos la identidad del intento para reintentar.");
    } finally { setBusy(false); }
  }

  const pickupCopy: Record<string, string> = {
    REQUESTED: "La barbería todavía no confirmó tu solicitud.",
    CONFIRMED: "La barbería confirmó los artículos y el importe.",
    PREPARING: "Están preparando tus productos.",
    READY: "Podés retirarlo en la barbería.",
    DELIVERED: "Retirado. Gracias.",
    REJECTED: "La barbería rechazó la solicitud.",
    CANCELLED: "La solicitud fue cancelada.",
  };

  return <section className="store-order-tracking" aria-labelledby="store-tracking-title">
    <Link className="button ghost" href={businessHref("/productos", businessId)}><ArrowLeft size={17} aria-hidden="true" />Volver a productos</Link>
    <h1 id="store-tracking-title">Estado de tu solicitud</h1>
    {error && <p className="notice error" role="alert">{error}</p>}
    {!businessId ? <p>Usá el enlace completo que recibiste al enviar la solicitud.</p>
      : !view && <form className="stack" onSubmit={(event) => { event.preventDefault(); if (!busy) void load(token.trim()); }}>
        <Field label="Credencial privada" type="password" value={token} onChange={(event) => setToken(event.target.value)} autoComplete="off" required />
        <Button type="submit" loading={busy}>Consultar solicitud</Button>
      </form>}
    {view && <article className="store-order-review">
      <header><h2>Tu solicitud</h2><StatusPill tone={view.status === "READY" || view.status === "DELIVERED" ? "positive" : view.status === "REJECTED" || view.status === "CANCELLED" ? "danger" : "neutral"}>{orderStatusLabels[view.status]}</StatusPill></header>
      <p className="muted">{pickupCopy[view.status]}</p>
      <ul className="store-order-tracking-lines">{view.lines.map((line) => <li key={line.sku}><span>{line.name}{line.confirmedQuantity !== null && line.confirmedQuantity !== undefined && line.confirmedQuantity !== line.quantity ? <small> (pediste {line.quantity}, confirmado {line.confirmedQuantity})</small> : null}</span><strong>×{line.confirmedQuantity ?? line.quantity}</strong></li>)}</ul>
      <p className="ord-total">Total {view.totalConfirmedMinor === null ? "estimado" : "confirmado"} <strong>{formatPrice(view.totalConfirmedMinor ?? view.totalRequestedMinor)}</strong></p>
      <p className="muted">Retiro en el local. No hay envío a domicilio ni pago online.</p>
      {cancelMessage && <p role="status">{cancelMessage}</p>}
      {cancelError && <p role="alert" className="notice error">{cancelError}</p>}
      {view.status === "REQUESTED" && <details>
        <summary>Cancelar mi solicitud</summary>
        <div className="stack">
          <Field label="Motivo de cancelación" value={cancelReason} onChange={(event) => setCancelReason(event.target.value)} maxLength={500} disabled={busy} />
          <Button variant="danger" loading={busy} disabled={cancelReason.trim().length < 3} onClick={() => void cancel()}>Confirmar cancelación</Button>
          {cancelAttempt && <p className="muted">Si el resultado quedó incierto, reintentar conserva la misma identidad del intento.</p>}
        </div>
      </details>}
      <Button variant="secondary" loading={busy} onClick={() => void load(sessionStorage.getItem(credentialKey(orderId)) ?? "")}>Actualizar estado</Button>
    </article>}
  </section>;
}
