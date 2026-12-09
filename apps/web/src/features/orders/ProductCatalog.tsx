"use client";

import "./orders.css";
import "@/features/public-store/client-store.css";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { Button, EmptyState } from "@youngkingz/ui";
import { QuantityStepper } from "@youngkingz/ui/interaction";
import { businessHref, formatPrice } from "@/features/public-store/api";
import { ordersApi, type PublicProduct } from "./api";

/**
 * T061 + T062 + T063 · Recorrido Cliente/Guest.
 * Catálogo público sin stock/ubicación/costo; cartera de borrador en
 * sessionStorage (cero filas en servidor hasta el envío) y seguimiento
 * privado por credencial de recurso (nunca en URL ni logs).
 */
type DraftLine = { sku: string; name: string; priceMinor: number; quantity: number };

function useBusinessId(): string {
  const [businessId, setBusinessId] = useState("");
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("businessId");
    if (id) setBusinessId(id);
  }, []);
  return businessId;
}

export function ProductCatalog({ businessId }: { businessId: string }) {
  const [products, setProducts] = useState<PublicProduct[]>([]);
  const [draft, setDraft] = useState<DraftLine[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState("");
  const [credential, setCredential] = useState<{ token: string; orderId: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const storageKey = `ykz-h06-draft:${businessId}`;
  useEffect(() => {
    if (!businessId) return;
    try {
      const saved = sessionStorage.getItem(storageKey);
      if (saved) setDraft(JSON.parse(saved) as DraftLine[]);
    } catch { sessionStorage.removeItem(storageKey); }
  }, [businessId, storageKey]);

  const load = useCallback(async () => {
    if (!businessId) return;
    setState("loading");
    try {
      const result = await ordersApi.publicCatalog(businessId);
      setProducts(result.data.items);
      setState("ready");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No pudimos cargar el catálogo.");
      setState("error");
    }
  }, [businessId]);

  useEffect(() => { void load(); }, [load]);

  function add(product: PublicProduct) {
    setDraft((old) => {
      const existing = old.find((line) => line.sku === product.sku);
      const next = existing
        ? old.map((line) => line.sku === product.sku ? { ...line, quantity: line.quantity + 1 } : line)
        : [...old, { sku: product.sku, name: product.name, priceMinor: product.priceMinor, quantity: 1 }];
      sessionStorage.setItem(storageKey, JSON.stringify(next));
      return next;
    });
  }

  function setQuantity(sku: string, quantity: number) {
    setDraft((old) => {
      const next = quantity === 0
        ? old.filter((line) => line.sku !== sku)
        : old.map((line) => line.sku === sku ? { ...line, quantity } : line);
      sessionStorage.setItem(storageKey, JSON.stringify(next));
      return next;
    });
  }

  async function submit() {
    if (!businessId || !draft.length) return;
    setBusy(true);
    setError("");
    try {
      const result = await ordersApi.requestGuest({
        businessId,
        lines: draft.map((line) => ({ sku: line.sku, quantity: line.quantity })),
        contact: { name: "Cliente" }
      });
      const token = result.data.credential?.token;
      if (token) {
        sessionStorage.setItem(`ykz-h06-credential:${result.data.id}`, token);
        setCredential({ token, orderId: result.data.id });
      }
      setDraft([]);
      sessionStorage.removeItem(storageKey);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo enviar la solicitud.");
    } finally { setBusy(false); }
  }

  return (
    <section className="ord-workspace store-product-catalog" aria-labelledby="store-product-title">
      <header className="store-page-heading"><h1 id="store-product-title">Productos</h1></header>
      {error && <p className="notice error" role="alert">{error}</p>}
      {state === "error" && <Button type="button" variant="secondary" onClick={() => { setError(""); void load(); }}>Volver a cargar el catálogo</Button>}
      <p role="status" aria-live="polite" className={state === "loading" ? "muted" : "sr-only"}>
        {state === "loading" ? "Cargando catálogo…" : state === "error" ? "No se pudo cargar el catálogo." : `${products.length} ${products.length === 1 ? "producto disponible" : "productos disponibles"}`}
      </p>
      {credential && (
        <div className="ord-banner ord-ok" role="status">
          <p>Solicitud <strong>#{credential.orderId.slice(0, 8)}</strong> enviada. Guardá tu credencial:</p>
          <code>{credential.token.slice(0, 6)}••••••••</code>
          <p><Link href={`/pedidos/${credential.orderId}?businessId=${businessId}`}>Seguir mi pedido</Link></p>
        </div>
      )}
      <div className="ord-grid">
        <div>
          {products.length > 0 && <ul className="store-catalog-grid">
            {products.map((product) => (
              <li key={product.sku} className="store-catalog-card">
                <Link href={businessHref(`/productos/${encodeURIComponent(product.sku)}`, businessId)} className="store-catalog-card-link">
                  {product.imageUrl
                    ? <img src={product.imageUrl} alt="" width={320} height={240} loading="lazy" />
                    : <span className="store-product-placeholder" aria-hidden="true"><ShoppingBag size={24} /></span>}
                  <span>
                    {product.category && <small>{product.category}</small>}
                    <strong>{product.name}</strong>
                    <span>{formatPrice(product.priceMinor, product.currency)}</span>
                  </span>
                </Link>
                <Button type="button" variant="secondary" aria-label={`Agregar ${product.name} a la solicitud`}
                  disabled={busy || (draft.find((line) => line.sku === product.sku)?.quantity ?? 0) >= 99} onClick={() => add(product)}>Agregar</Button>
              </li>
            ))}
          </ul>}
          {state === "ready" && !products.length && <EmptyState title="No hay productos publicados" detail="Cuando la barbería publique productos, aparecerán acá." />}
        </div>
        <aside className="ord-detail" aria-label="Solicitud en borrador">
          <h2>Tu solicitud</h2>
          {draft.length ? (
            <>
              <ul className="ord-lines">
                {draft.map((line) => (
                  <li key={line.sku}>
                    <span>{line.name}</span>
                    <QuantityStepper label={line.name} value={line.quantity} disabled={busy} onChange={(quantity) => setQuantity(line.sku, quantity)} />
                    <span className="ord-amount">{formatPrice(line.priceMinor * line.quantity)}</span>
                  </li>
                ))}
              </ul>
              <p className="ord-total">Total estimado <strong>{formatPrice(draft.reduce((sum, line) => sum + line.priceMinor * line.quantity, 0))}</strong></p>
              <Button type="button" loading={busy} onClick={() => void submit()}>Enviar solicitud</Button>
            </>
          ) : <p className="ord-muted">Agregá los productos que querés solicitar.</p>}
        </aside>
      </div>
    </section>
  );
}

export function ProductDetail({ sku, businessId }: { sku: string; businessId: string }) {
  const [product, setProduct] = useState<PublicProduct | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!businessId) return;
    void ordersApi.publicProduct(businessId, sku).then((result) => setProduct(result.data)).catch((cause: unknown) => {
      setError(cause instanceof Error ? cause.message : "Producto no disponible.");
    });
  }, [businessId, sku]);
  return (
    <section className="ord-workspace store-product-detail" aria-label="Detalle de producto">
      <p><Link className="button ghost" href={businessHref("/productos", businessId)}>Volver al catálogo</Link></p>
      {!businessId && <p className="notice">Elegí una barbería para consultar este producto.</p>}
      {businessId && !product && !error && <p role="status">Cargando producto…</p>}
      {error && <div className="ord-banner" role="alert">{error}</div>}
      {product && (
        <article>
          {product.imageUrl && <img className="ord-product-hero" src={product.imageUrl} alt="" width={320} height={240} />}
          <div className="store-product-summary">
            <h1>{product.name}</h1>
            <p className="store-product-price">{formatPrice(product.priceMinor, product.currency)}</p>
            <p className="muted">{product.description}</p>
            {product.variants.length > 0 && <section aria-labelledby="product-variants">
              <h2 id="product-variants">Variantes</h2>
              <ul>{product.variants.map((variant) => (
                <li key={variant.sku}><span>{variant.name}</span><strong>{formatPrice(variant.priceMinor, product.currency)}</strong></li>
              ))}</ul>
            </section>}
          </div>
        </article>
      )}
    </section>
  );
}

export function GuestOrderTracking({ orderId }: { orderId: string }) {
  const businessId = useBusinessId();
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [view, setView] = useState<{ status: string; lines: unknown[] } | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const token = sessionStorage.getItem(`ykz-h06-credential:${orderId}`);
    if (!businessId || !token) { setError("No hay una credencial válida para este pedido."); setState("error"); return; }
    void ordersApi.trackGuest(businessId, orderId, token).then((result) => {
      setView(result.data); setState("ready");
    }).catch((cause: unknown) => {
      setError(cause instanceof Error ? cause.message : "No pudimos consultar el pedido.");
      setState("error");
    });
  }, [businessId, orderId]);
  return (
    <section className="ord-workspace" aria-label="Seguimiento de pedido">
      <h2>Seguimiento de pedido</h2>
      <p role="status" aria-live="polite">{state === "loading" ? "Consultando…" : ""}</p>
      {error && <div className="ord-banner" role="alert">{error}</div>}
      {view && (
        <article className="ord-detail">
          <h3>Estado: {view.status}</h3>
          <p>{view.lines.length} línea(s) en la solicitud.</p>
          <small>El estado de operación (por ejemplo UNKNOWN) se consulta por operationId y no altera el estado comercial.</small>
        </article>
      )}
    </section>
  );
}
