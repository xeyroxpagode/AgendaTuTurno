"use client";

import { internalPath } from "@/lib/commercial-routes";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Button, ErrorState, Field } from "@youngkingz/ui";
import { ModalSurface } from "@youngkingz/ui/interaction";
import {
  reportingApi, validatePeriod,
  type Block, type HistoryResponse, type ReportingQuery,
} from "./api";
import { classifyFailure, type Failure } from "./failure";
import { contextualHref, formatInstant, safeReturnTo } from "./format";
import { HistoryTable } from "./HistoryTable";
import type { LinkBuilder } from "./shared";
import "./reporting.css";

const HISTORY_TYPES = [
  "SALE_CONFIRMED", "MONEY_CONFIRMED", "CASH_MOVEMENT", "OBLIGATION_CHANGE",
  "ATTENDANCE", "RESERVATION_CHANGE", "ORDER_TRANSITION", "STOCK_MOVEMENT",
  "COURSE_SESSION_EVENT", "ECONOMY_EVENT", "OTHER",
];
const HISTORY_STATES = ["CONFIRMED", "UNCERTAIN", "FAILED", "UNKNOWN", "OPEN", "PARTIAL"];
const FINANCE_TYPES = [
  { id: "MONEY_CONFIRMED", label: "Cobros" }, { id: "CASH_MOVEMENT", label: "Movimientos de caja" },
  { id: "SALE_CONFIRMED", label: "Ventas" }, { id: "OBLIGATION_CHANGE", label: "Obligaciones" },
];

/** J5 · Historial con filtros en la URL y cursor estable. */
export function HistoryWorkspace({ finance = false }: { finance?: boolean }) {
  const pathname = internalPath(usePathname());
  const router = useRouter();
  const searchParams = useSearchParams();

  const from = searchParams.get("from") ?? "";
  const to = searchParams.get("to") ?? "";
  const requestedType = searchParams.get("type") ?? "";
  const type = finance && !FINANCE_TYPES.some((option) => option.id === requestedType) ? "MONEY_CONFIRMED" : requestedType;
  const state = searchParams.get("status") ?? "";
  const cursor = searchParams.get("cursor") ?? "";
  const returnTo = searchParams.get("returnTo") ?? "";

  const [response, setResponse] = useState<HistoryResponse | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [search, setSearch] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const periodError = validatePeriod(from, to);
  const query: ReportingQuery = useMemo(() => ({
    from: from || undefined,
    to: to || undefined,
    type: type || undefined,
    state: state || undefined,
    cursor: cursor || undefined,
  }), [from, to, type, state, cursor]);

  const setQuery = useCallback((changes: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value) params.set(key, value); else params.delete(key);
    }
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }, [pathname, router, searchParams]);

  const selfUrl = useMemo(() => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("returnTo");
    const suffix = params.toString();
    return `${pathname}${suffix ? `?${suffix}` : ""}`;
  }, [pathname, searchParams]);

  const link: LinkBuilder = useCallback((path, extra) => {
    const [base, incoming = ""] = path.split("?");
    const fromPath = Object.fromEntries(new URLSearchParams(incoming).entries());
    return contextualHref(base, {
      from, to, type, status: state, cursor, view: "HISTORIAL", returnTo: selfUrl,
    }, { ...fromPath, ...extra });
  }, [from, to, type, state, cursor, selfUrl]);

  useEffect(() => {
    if (periodError) {
      setResponse(null);
      setFailure({ state: "ERROR_RECOVERABLE", code: "VALIDATION_ERROR", message: periodError, recoverable: true });
      return;
    }
    let alive = true;
    setResponse(null);   // LOADING explícito
    setFailure(null);
    const load = async () => {
      try {
        const value = await reportingApi.history(query);
        if (alive) setResponse(value);
      } catch (error) {
        if (alive) {
          setResponse(null);
          setFailure(classifyFailure(error));
        }
      }
    };
    void load();
    return () => { alive = false; };
  }, [query, periodError, reloadToken]);

  const failureBlock = useCallback(<T,>(): Block<T> | undefined => {
    if (!failure) return undefined;
    return {
      state: failure.state, data: null, completeness: "UNKNOWN", asOf: null,
      error: { code: failure.code, message: failure.message, recoverable: failure.recoverable },
    };
  }, [failure]);

  const filterForm = (
    <form className="report-filters" aria-label="Filtros del historial" onSubmit={(event) => event.preventDefault()}>
      <Field label="Desde" type="date" value={from} onChange={(event) => setQuery({ from: event.target.value, cursor: "" })} />
      <Field label="Hasta (exclusivo)" type="date" value={to} onChange={(event) => setQuery({ to: event.target.value, cursor: "" })} />
      <Field label="Tipo de hecho">
        <select value={type} onChange={(event) => setQuery({ type: event.target.value, cursor: "" })}>
          {finance ? FINANCE_TYPES.map((option) => <option key={option.id} value={option.id}>{option.label}</option>) : <>
            <option value="">Todos</option>
            {HISTORY_TYPES.map((option) => <option key={option} value={option}>{option}</option>)}
          </>}
        </select>
      </Field>
      <Field label="Estado">
        <select value={state} onChange={(event) => setQuery({ status: event.target.value, cursor: "" })}>
          <option value="">Todos</option>
          {HISTORY_STATES.map((option) => <option key={option} value={option}>{option}</option>)}
        </select>
      </Field>
      <Button type="button" onClick={() => setQuery({ from: null, to: null, type: null, status: null, cursor: null })}>
        Limpiar filtros
      </Button>
    </form>
  );

  return (
    <div className={finance ? "report-content history-embedded" : "content report-content"} data-testid="history-workspace">
      {!finance && <header className="page-header">
        <div>
          <p className="eyebrow">Reporting · H09</p>
          <h1 className="page-title">Historial operativo</h1>
          <p>Hechos autorizados de dominios propios, con orden estable y retorno contextual.</p>
        </div>
        <span className="muted">Generado: {formatInstant(response?.generatedAt ?? null)}</span>
      </header>}

      {finance ? <>
        <div className="owner-finance-history-toolbar">
          <label><Search size={17} aria-hidden="true" /><input type="search" value={search} onChange={(event) => setSearch(event.target.value)}
            aria-label="Buscar en los movimientos cargados" placeholder="Buscar en esta página" /></label>
          <Button type="button" variant="secondary" aria-haspopup="dialog" aria-label="Filtrar movimientos" onClick={() => setFiltersOpen(true)}>
            <SlidersHorizontal size={18} aria-hidden="true" />
          </Button>
        </div>
        <div className="owner-finance-history-types" aria-label="Tipos de movimiento">
          {FINANCE_TYPES.map((option) => <Button type="button" variant="secondary" key={option.id}
            aria-pressed={type === option.id} onClick={() => setQuery({ type: option.id, cursor: "" })}>{option.label}</Button>)}
        </div>
        {filtersOpen && <ModalSurface className="yk-sheet finance-review" labelId="finance-history-filters" initialFocus="#finance-history-filters" onDismiss={() => setFiltersOpen(false)}>
          <div className="finance-header"><h2 tabIndex={-1} id="finance-history-filters">Filtrar movimientos</h2>
            <Button type="button" variant="ghost" aria-label="Cerrar filtros de movimientos" onClick={() => setFiltersOpen(false)}><X size={20} aria-hidden="true" /></Button>
          </div>
          {filterForm}
        </ModalSurface>}
      </> : filterForm}

      {periodError && <ErrorState title="Error de período" message={periodError} />}
      {failure?.state === "DENIED" && <ErrorState title="Acceso denegado" message={`[${failure.code}] ${failure.message}`} />}

      <HistoryTable response={response} link={link} failureBlock={failureBlock} financeSearch={finance ? search : undefined}
        onCursor={(next) => setQuery({ cursor: next })}
        onRetry={() => setReloadToken((token) => token + 1)} />

      {!finance && <footer className="report-foot">
        <Link className="button ghost" href={safeReturnTo(returnTo, "/resumen")}>Volver al origen</Link>
        <Link className="button ghost" href={link("/resumen", { view: "RESUMEN" })}>Ir al resumen</Link>
      </footer>}
    </div>
  );
}
