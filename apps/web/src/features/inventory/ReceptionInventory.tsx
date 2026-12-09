"use client";

import { ChevronRight, MoreHorizontal, PackagePlus, Search, ShoppingBag } from "lucide-react";
import { useId, useRef } from "react";
import { Button, EntityRow, SegmentedControl, useViewTransition } from "@youngkingz/ui";
import type { InventorySnapshot, StockItem } from "./api";
import "./reception-inventory.css";

export function ReceptionInventory({ data, purpose, onPurpose, query, onQuery, onSelect, onReceipt, onOrders, onMenu }: {
  data: InventorySnapshot; purpose: "SALE" | "INTERNAL"; onPurpose: (purpose: "SALE" | "INTERNAL") => void;
  query: string; onQuery: (query: string) => void; onSelect: (item: StockItem) => void;
  onReceipt?: () => void; onOrders?: () => void; onMenu: () => void;
}) {
  const panelId = useId();
  const panels = useRef<HTMLDivElement>(null);
  useViewTransition(panels, purpose, ["SALE", "INTERNAL"]);
  const items = data.items.filter((item) => item.active && (item.use === purpose || item.use === "MIXED") && `${item.name} ${item.category}`.toLocaleLowerCase("es-AR").includes(query.toLocaleLowerCase("es-AR")));
  function values(item: StockItem) {
    const positions = data.positions.filter((position) => position.sku === item.sku && position.purpose === purpose);
    return { positions, physical: positions.reduce((sum, position) => sum + position.physical, 0), available: positions.reduce((sum, position) => sum + (purpose === "SALE" ? position.sellable : Math.max(0, position.physical)), 0), committed: positions.reduce((sum, position) => sum + position.committed, 0),
      attention: ["LOW", "NEGATIVE", "ZERO"].includes(item.criticality) };
  }
  const attention = items.filter((item) => values(item).attention);
  const normal = items.filter((item) => !values(item).attention);
  function row(item: StockItem) {
    const stock = values(item);
    return <EntityRow key={item.id} label={item.name} subtitle={`${item.category || (purpose === "SALE" ? "Producto para venta" : "Uso interno")} · ${stock.positions.length ? `${purpose === "SALE" ? "Disponible" : "Para uso"} · ${stock.available}` : "Sin saldo registrado"}`} onSelect={() => onSelect(item)} trailing={<ChevronRight size={17} aria-hidden="true" />} />
  }
  return <div className="reception-inventory" data-testid="reception-root-inventario">
    <header><h1>Inventario</h1><button className="store-icon" type="button" aria-label="Más opciones de inventario" aria-haspopup="true" onClick={onMenu}><MoreHorizontal size={21} /></button></header>
    <SegmentedControl mode="tabs" label="Tipo de existencias" value={purpose} onValueChange={(value) => { onPurpose(value as "SALE" | "INTERNAL"); onQuery(""); }} options={[{ value: "SALE", label: "Productos", panelId: `${panelId}-SALE` }, { value: "INTERNAL", label: "Insumos", panelId: `${panelId}-INTERNAL` }]} />
    <div ref={panels}>
    {(["SALE", "INTERNAL"] as const).map((view) => <div key={view} role="tabpanel" id={`${panelId}-${view}`} aria-labelledby={`${panelId}-${view}-tab`} hidden={purpose !== view} tabIndex={0}>
    {purpose === view && <>
    <div className="reception-inventory-tools"><label><Search size={18} aria-hidden="true" /><input type="search" aria-label="Buscar en inventario" placeholder={purpose === "SALE" ? "Buscar producto" : "Buscar insumo"} value={query} onChange={(event) => onQuery(event.target.value)} /></label>{onReceipt && <Button onClick={onReceipt}><PackagePlus size={17} />Ingreso</Button>}</div>
    {purpose === "SALE" && onOrders && <button type="button" className="reception-inventory-orders" onClick={onOrders}><ShoppingBag size={19} /><span><strong>Pedidos para retirar</strong><small>Preparación y entrega · cobro separado</small></span><ChevronRight size={18} /></button>}
    <div className="reception-stock-columns">
      {attention.length > 0 && <section><h2>Requieren atención<span>{attention.length}</span></h2>{attention.map(row)}</section>}
      <section><h2>{purpose === "SALE" ? "Productos" : "Insumos"}<span>{normal.length}</span></h2>{normal.map(row)}{normal.length === 0 && <p className="muted">{query ? "Sin coincidencias." : purpose === "SALE" ? "Sin otros productos para venta." : "Sin otros insumos para uso interno."}</p>}</section>
    </div>
    </>}
    </div>)}
    </div>
  </div>;
}
