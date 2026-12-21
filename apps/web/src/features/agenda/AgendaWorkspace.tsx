"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight, Plus, Search, SlidersHorizontal, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button, EmptyState, EntityRow, ErrorState, LoadingState, SegmentedControl, StatusPill, SuccessState } from "@youngkingz/ui";
import { ModalSurface } from "@youngkingz/ui/interaction";
import { ApiError } from "@/lib/api/client";
import { useStaffAccess } from "@/components/AppShell";
import { DayRail, shiftCivilDate } from "@/components/DayRail";
import {
  confirmNoShow, getAgendaReservation,
  listAgenda, listAgendaProfessionals, overrideCancelReservation,
  overrideRescheduleReservation, reassignReservation, registerArrival,
  type AgendaCourse, type AgendaDetail, type AgendaItem, type AgendaOperationalBlock, type ProfessionalOption,
} from "./api";
import { BookingDirect } from "@/features/booking/BookingDirect";
import { AgendaGrid } from "./AgendaGrid";
import { ReceptionAgenda } from "./ReceptionAgenda";
import { ReceptionReservationDetail } from "./ReceptionReservationDetail";
import { GuestRecoveryCase } from "./GuestRecoveryCase";
import { reservationGroup, reservationState } from "./reservation-state";
import "./agenda.css";

type DateRange = { from: string; to: string };

const DAY_MS = 86_400_000;

function todayLocal(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

/** Los días civiles se manipulan en UTC para evitar desfases por zona
 *  horaria del navegador o por horario de verano. */
function dayValue(date: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return Number.NaN;
  const [year, month, day] = date.split("-").map(Number);
  return Date.UTC(year!, month! - 1, day!);
}

function timeIn(iso: string, timeZone?: string): string {
  return new Intl.DateTimeFormat("es-AR", {
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    ...(timeZone ? { timeZone } : {}),
  }).format(new Date(iso));
}

function dayLabel(from: string, to: string): string {
  if (!Number.isFinite(dayValue(from)) || !Number.isFinite(dayValue(to))) return "Fecha por definir";
  const format = new Intl.DateTimeFormat("es-AR", { weekday: "long", day: "numeric", month: "long" });
  const single = (value: string) => format.format(new Date(`${value}T12:00:00`));
  return from === to ? single(from) : `${single(from)} – ${single(to)}`;
}

function localDateIn(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit",
  }).format(new Date(iso));
}

/** Capa de presentación: ningún código máquina se muestra al usuario. */
const eventLabel = (type: string): string => ({
  RESERVATION_CONFIRMED: "Confirmada", ARRIVAL_REGISTERED: "Llegada registrada",
  NO_SHOW_CONFIRMED: "No se presentó", RESERVATION_CANCELLED: "Cancelada",
  RESERVATION_RESCHEDULED: "Reprogramada", RESERVATION_REASSIGNED: "Profesional cambiado",
  RESERVATION_ACCOUNT_ASSOCIATED: "Cliente identificado",
} as Record<string, string>)[type] ?? "Actualización de la reserva";

const principalLabel = (type: string): string => ({
  CLIENT: "Cliente", STAFF: "Equipo", OWNER: "Dueño", SYSTEM: "Sistema", RECEPTIONIST: "Recepción",
} as Record<string, string>)[type] ?? "Equipo";

const statusTone = (status: string): "neutral" | "positive" | "warning" | "danger" => {
  if (status === "CONFIRMED") return "positive";
  if (status === "NO_SHOW") return "warning";
  if (status === "CANCELLED") return "danger";
  return "neutral";
};

const statusLabel = (status: string): string => {
  if (status === "CONFIRMED") return "Confirmada";
  if (status === "NO_SHOW") return "No se presentó";
  if (status === "CANCELLED") return "Cancelada";
  if (status === "PENDING") return "Pendiente de confirmación";
  return "En revisión";
};

function BarberReservations({ items, openingId, showNext, searching, multipleDays, onOpen, onClear }: {
  items: AgendaItem[]; openingId: string | null; showNext: boolean; searching: boolean; multipleDays: boolean;
  onOpen: (id: string) => void; onClear: () => void;
}) {
  const ordered = [...items].sort((left, right) => left.startsAt.localeCompare(right.startsAt));
  const active = ordered.filter((item) => reservationGroup(item) !== "finished");
  const history = ordered.filter((item) => reservationGroup(item) === "finished");
  const next = showNext ? active.find((item) => !item.arrivedAt && Date.parse(item.startsAt) >= Date.now()) : undefined;
  const remaining = active.filter((item) => item.id !== next?.id);

  function serviceLine(item: AgendaItem) {
    const minutes = Math.round((Date.parse(item.endsAt) - Date.parse(item.startsAt)) / 60_000);
    return [item.serviceNames.join(" · "), minutes > 0 ? `${minutes} min` : ""].filter(Boolean).join(" · ");
  }

  function row(item: AgendaItem) {
    const state = reservationState(item);
    return <li key={item.id}>
      <button type="button" className="barber-agenda-row" aria-haspopup="dialog" aria-busy={openingId === item.id || undefined} onClick={() => onOpen(item.id)}>
        <time dateTime={item.startsAt}>{timeIn(item.startsAt, item.businessTimezone)}{multipleDays && <small>{dayLabel(item.localDate, item.localDate)}</small>}</time>
        <span className="barber-agenda-contact"><strong>{item.customerName ?? "Cliente"}</strong><small>{serviceLine(item)}</small></span>
        <StatusPill tone={state.tone}>{state.label}</StatusPill>
        <ChevronRight size={16} aria-hidden="true" />
      </button>
    </li>;
  }

  return <>
    {next && <button type="button" className="barber-agenda-next" aria-haspopup="dialog" aria-busy={openingId === next.id || undefined} onClick={() => onOpen(next.id)}>
      <span>Próxima reserva</span>
      <time dateTime={next.startsAt}>{timeIn(next.startsAt, next.businessTimezone)}</time>
      <span className="barber-agenda-contact"><strong>{next.customerName ?? "Cliente"}</strong><small>{serviceLine(next)}</small></span>
      <ChevronRight size={18} aria-hidden="true" />
    </button>}
    {remaining.length > 0 && <section className="barber-agenda-bookings">
      <h2>{remaining.length} {remaining.length === 1 ? "reserva" : "reservas"}{next && " restantes"}</h2>
      <ul>{remaining.map(row)}</ul>
    </section>}
    {visibleEmpty()}
    {history.length > 0 && <details className="barber-agenda-bookings">
      <summary>Actividad de la jornada <span>{history.length}</span></summary>
      <ul>{history.map(row)}</ul>
    </details>}
  </>;

  function visibleEmpty() {
    if (next || remaining.length) return null;
    if (history.length) return <p className="barber-agenda-empty">Sin reservas activas para la fecha elegida.</p>;
    return <EmptyState title={searching ? "Sin resultados" : "Sin reservas"} detail={searching ? "Probá con otro nombre, servicio u horario." : "No hay reservas para las fechas y filtros elegidos."}
      action={searching ? <Button variant="ghost" onClick={onClear}>Limpiar búsqueda</Button> : undefined} />;
  }
}

export function AgendaWorkspace() {
  const context = useStaffAccess()?.context;
  const capabilities = context?.capabilities;
  const isBarber = context?.role === "BARBER";
  const isReception = context?.role === "RECEPTIONIST";
  const [range, setRange] = useState<DateRange>({ from: todayLocal(), to: todayLocal() });
  const [courseOccupancy, setCourseOccupancy] = useState<AgendaCourse[]>([]);
  const [operationalBlocks, setOperationalBlocks] = useState<AgendaOperationalBlock[]>([]);
  // TP21 · REV-O07.01 · vista por URL validada; la grilla sólo existe para Owner/Reception.
  const initialVista = typeof window === "undefined" ? "list" : new URLSearchParams(window.location.search).get("vista") === "grid" ? "grid" : "list";
  const [viewMode, setViewMode] = useState<"list" | "grid">(initialVista);
  const [preset, setPreset] = useState<{ date: string; professional: string } | null>(null);
  const [items, setItems] = useState<AgendaItem[]>([]);
  const [professionals, setProfessionals] = useState<ProfessionalOption[]>([]);
  const [staffFilter, setStaffFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "CONFIRMED" | "CANCELLED" | "NO_SHOW">("ALL");
  const [selected, setSelected] = useState<AgendaDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [creating, setCreating] = useState(false);
  const [reason, setReason] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  const [rescheduleReason, setRescheduleReason] = useState("");
  const [reassignTarget, setReassignTarget] = useState("");
  const [reassignReason, setReassignReason] = useState("");
  const [hydrated, setHydrated] = useState(false);
  const [search, setSearch] = useState("");
  const [returnTo, setReturnTo] = useState<string | null>(null);
  const pageToken = useRef(0);
  const detailToken = useRef(0);
  const [rescheduleForm, setRescheduleForm] = useState({ localDate: "", visibleStart: "", staffMemberId: "" });
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);

  const can = useCallback((capability: string) => capabilities?.includes(capability) ?? false, [capabilities]);
  const sharedScope = can("bookings.read");
  const canCreate = can("bookings.create");
  const canReschedule = can("bookings.override.reschedule");
  const canCancel = can("bookings.override.cancel");
  const canArrival = can("bookings.arrival") || can("bookings.self.arrival");
  const canNoShow = can("bookings.no_show") || can("bookings.self.no_show");
  const arrivalScoped = can("bookings.self.arrival") && !can("bookings.arrival");
  const noShowScoped = can("bookings.self.no_show") && !can("bookings.no_show");

  const load = useCallback(async () => {
    if (!hydrated) return;
    const token = ++pageToken.current;
    setLoading(true);
    setError("");
    try {
      const agenda = await listAgenda({ fromDate: range.from, toDate: range.to, status: statusFilter, staffMemberId: staffFilter || undefined, limit: 100 });
      if (token !== pageToken.current) return;
      setItems(agenda.items);
      setNextCursor(agenda.nextCursor ?? null);
      setCourseOccupancy(agenda.courseOccupancy ?? []);
      setOperationalBlocks(agenda.operationalBlocks ?? []);
    } catch (cause) {
      if (token === pageToken.current) setError(cause instanceof Error ? cause.message : "No se pudo cargar la agenda.");
    } finally {
      if (token === pageToken.current) setLoading(false);
    }
  }, [hydrated, range.from, range.to, statusFilter, staffFilter]);

  useEffect(() => { void load(); }, [load]);

  /** El cursor existe en el contrato; descartarlo hacía desaparecer turnos
   *  cuando el rango superaba el page size. */
  async function loadMore() {
    if (!nextCursor || loadingMore) return;
    const token = pageToken.current;
    setLoadingMore(true);
    setError("");
    try {
      const page = await listAgenda({
        fromDate: range.from, toDate: range.to, status: statusFilter,
        staffMemberId: staffFilter || undefined, limit: 100, cursor: nextCursor,
      });
      if (token !== pageToken.current) return;
      setItems((current) => [...current, ...page.items]);
      setNextCursor(page.nextCursor ?? null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudieron cargar más turnos.");
    } finally {
      setLoadingMore(false);
    }
  }

  useEffect(() => {
    if (!sharedScope) return;
    listAgendaProfessionals().then(setProfessionals).catch(() => undefined);
  }, [sharedScope]);

  const openReservation = useCallback(async (id: string) => {
    const token = ++detailToken.current;
    setOpeningId(id);
    setDetailLoading(true);
    setError("");
    try {
      const detail = await getAgendaReservation(id);
      if (token !== detailToken.current) return;
      setSelected(detail);
      setRescheduleForm({
        localDate: localDateIn(detail.reservation.startsAt, detail.reservation.businessTimezone),
        visibleStart: timeIn(detail.reservation.startsAt, detail.reservation.businessTimezone),
        staffMemberId: detail.reservation.staffMemberId,
      });
      setCancelReason("");
      setRescheduleReason("");
      setReassignTarget("");
      setReassignReason("");
      setReason("");
    } catch (cause) {
      if (token === detailToken.current) setError(cause instanceof Error ? cause.message : "No se pudo abrir la reserva.");
    } finally {
      if (token === detailToken.current) {
        setDetailLoading(false);
        setOpeningId(null);
      }
    }
  }, []);

  // Continuidad de trabajo: rango, filtros y reserva abierta viven en la URL.
  // Así sobreviven a reload, back y al retorno desde /attendance?reservation=…
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const from = params.get("from");
    const to = params.get("to");
    if (from && shiftCivilDate(from, 1) !== from) {
      setRange({ from, to: to && to >= from && shiftCivilDate(to, 1) !== to ? to : from });
    }
    const origin = params.get("returnTo");
    if (origin && (/^\/resumen(?:\?|$)/.test(origin) || /^\/clients\?ficha=[\da-f-]{36}&vista=turnos$/i.test(origin))) setReturnTo(origin);
    const status = params.get("status");
    if (status === "CONFIRMED" || status === "CANCELLED" || status === "NO_SHOW") setStatusFilter(status);
    const professional = params.get("professional");
    if (professional) setStaffFilter(professional);
    const reservation = params.get("reservation");
    if (reservation) void openReservation(reservation);
    setHydrated(true);
  }, [openReservation]);

  useEffect(() => {
    if (!hydrated) return;
    const params = new URLSearchParams(window.location.search);
    params.set("from", range.from);
    params.set("to", range.to);
    if (statusFilter !== "ALL") params.set("status", statusFilter); else params.delete("status");
    if (staffFilter) params.set("professional", staffFilter); else params.delete("professional");
    if (selected) params.set("reservation", selected.reservation.id); else if (!detailLoading) params.delete("reservation");
    window.history.replaceState(null, "", `${window.location.pathname}?${params.toString()}`);
  }, [hydrated, range.from, range.to, statusFilter, staffFilter, selected, detailLoading]);

  function closeDetail() {
    if (busy) return;
    detailToken.current++;
    setSelected(null);
    setOpeningId(null);
    setDetailLoading(false);
  }

  async function run(action: () => Promise<unknown>, success: string) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await action();
      setMessage(success);
      // Lista y detalle son independientes: no hay espera secuencial innecesaria.
      await Promise.all([load(), selected ? openReservation(selected.reservation.id) : Promise.resolve()]);
    } catch (cause) {
      const code = cause instanceof ApiError ? cause.code : "";
      if (code === "SLOT_CONFLICT") setError("El horario ya está ocupado: elegí otro profesional u otra hora.");
      else if (code === "STALE_REVISION") setError("La reserva cambió en otra sesión. Recargá el detalle antes de operar.");
      else if (code === "BOOKING_ALREADY_CANCELLED") setError("La reserva ya no está activa.");
      else if (code === "BOOKING_NO_SHOW_WINDOW_NOT_OPEN") setError("Todavía no transcurrió la hora del turno.");
      else if (code === "PROFESSIONAL_NOT_ELIGIBLE") setError("Ese profesional no puede atender todos los servicios de la reserva.");
      else if (code === "FORBIDDEN") setError("No tenés autoridad sobre esta reserva.");
      else setError(cause instanceof Error ? cause.message : "No se pudo completar la operación.");
    } finally {
      setBusy(false);
    }
  }

  const today = todayLocal();
  const dayCount = Math.max(1, Math.round((dayValue(range.to) - dayValue(range.from)) / DAY_MS) + 1);
  const visible = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("es-AR");
    if (!query) return items;
    return items.filter((item) => `${item.customerName ?? ""} ${item.serviceNames.join(" ")} ${timeIn(item.startsAt, item.businessTimezone)}`.toLocaleLowerCase("es-AR").includes(query));
  }, [items, search]);

  const grouped = useMemo(() => {
    const byStaff = new Map<string, AgendaItem[]>();
    for (const item of visible) {
      const list = byStaff.get(item.staffMemberId) ?? [];
      list.push(item);
      byStaff.set(item.staffMemberId, list);
    }
    return [...byStaff.entries()];
  }, [visible]);

  const nameOf = useCallback((staffMemberId: string) => {
    const found = professionals.find((professional) => professional.staffMemberId === staffMemberId);
    return found?.displayName ?? (isBarber && !sharedScope ? "Vos" : "Profesional asignado");
  }, [professionals, isBarber, sharedScope]);
  const activeFilterCount = Number(dayCount > 1) + Number(statusFilter !== "ALL") + Number(Boolean(staffFilter));
  const changeDay = (date: string) => setRange({ from: date, to: date });
  const shiftRange = (offset: number) => setRange(({ from, to }) => ({ from: shiftCivilDate(from, offset), to: shiftCivilDate(to, offset) }));
  const agendaReturn = `/agenda?${new URLSearchParams({ from: range.from, to: range.to, ...(statusFilter !== "ALL" ? { status: statusFilter } : {}), ...(staffFilter ? { professional: staffFilter } : {}) })}`;
  const attendanceUrl = (params: Record<string, string>) => `/attendance?${new URLSearchParams({ ...params, returnTo: agendaReturn })}`;

  return (
    <div className={`content agenda-content${isReception ? " reception-agenda-page" : ""}`} data-agenda-role={context?.role}>
      {isReception ? <>
        <ReceptionAgenda from={range.from} to={range.to} today={today} items={items} courses={courseOccupancy}
          operationalBlocks={operationalBlocks}
          onFreeSlot={(date, professionalId) => { setPreset({ date, professional: professionalId }); setCreating(true); setMessage(""); setError(""); }}
          returnTo={returnTo}
          professionals={professionals} loading={loading} error={error} message={message} openingId={openingId}
          checkoutScope={context && can("checkout.create") ? `${context.businessId}:${context.roleAssignmentId}` : undefined}
          canCreate={canCreate} canAttend={can("attendance.register")} canReadAttendance={can("attendance.read")} canAvailability={can("availability.read")}
          nextCursor={nextCursor} loadingMore={loadingMore} search={search} staffFilter={staffFilter} statusFilter={statusFilter}
          onSearch={setSearch} onProfessional={setStaffFilter} onStatus={setStatusFilter} onDate={(date) => setRange({ from: date, to: date })}
          onRange={(from, to) => setRange({ from, to })} onOpen={(id) => void openReservation(id)}
          onCreate={() => { setCreating(true); setMessage(""); setError(""); }} onRetry={() => void load()} onMore={() => void loadMore()} />
        {creating && canCreate && <ModalSurface className="reception-booking-dialog yk-sheet" labelId="direct-booking-label" onDismiss={() => setCreating(false)}>
          <span id="direct-booking-label" className="sr-only">Nuevo turno</span>
          <BookingDirect initialDate={range.from} initialProfessional={staffFilter}
            onCreated={() => { setCreating(false); setMessage("Turno confirmado."); void load(); }} onClose={() => setCreating(false)} />
        </ModalSurface>}
      </> : <>
      <header className="page-header">
        <div>
          {returnTo && <Link className="button ghost" href={returnTo}><ChevronLeft size={16} aria-hidden="true" />{returnTo.startsWith("/clients?") ? "Volver a la ficha" : "Volver al resumen"}</Link>}
          <h1 className="page-title">Agenda</h1>
          {!isBarber && <p className="agenda-glance">
            <strong>{dayLabel(range.from, range.to)}</strong>
            {!loading && !error && items.length > 0 && <span className="prime-metric">{items.filter((item) => item.status === "CONFIRMED").length} confirmados</span>}
          </p>}
        </div>
        <div className="inline agenda-entry-actions">
        {!isBarber && can("attendance.register") && <Link className="button secondary" href="/attendance?walkIn=1">Atender sin turno</Link>}
        {!isBarber && canCreate && (
          <Button
            onClick={() => { setCreating((value) => !value); setMessage(""); setError(""); }}
            disabled={busy}
            aria-expanded={creating}
            aria-controls="agenda-nuevo-turno"
          >
            {creating ? "Cerrar" : "Crear turno"}
          </Button>
        )}
        </div>
      </header>

      {!selected && error && <ErrorState title="Error de agenda" message={error} onRetry={() => void load()} />}
      {!selected && message && <SuccessState title="Operación registrada" message={message} />}

      <div className="agenda-toolbar agenda-date-tools" role="group" aria-label="Filtros de la agenda">
        {/* TP37 · REV-B01.01 · el Barber usa el mismo rail de días (fecha + selección + Hoy). */}
        <DayRail anchor={range.from} selected={dayCount === 1 ? range.from : undefined} today={today} onSelect={changeDay} onMove={shiftRange} />
        <div className="agenda-find">
          <label className="agenda-search"><Search size={17} aria-hidden="true" /><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar cliente o servicio" aria-label="Buscar en los turnos cargados" /></label>
          {range.from !== today || range.to !== today ? <Button variant="ghost" onClick={() => setRange({ from: today, to: today })}>Hoy</Button> : null}
          <Button variant="secondary" className="agenda-filter-trigger" aria-haspopup="dialog" aria-label={activeFilterCount ? `Filtros de agenda, ${activeFilterCount} activos` : "Filtros de agenda"} onClick={() => setFiltersOpen(true)}>
            <SlidersHorizontal size={17} aria-hidden="true" /> <span>Filtros{activeFilterCount > 0 && ` (${activeFilterCount})`}</span>
          </Button>
          {isBarber && canCreate && <Button aria-label="Crear turno" aria-expanded={creating} aria-controls="agenda-nuevo-turno" onClick={() => setCreating((value) => !value)}><Plus size={17} aria-hidden="true" /></Button>}
        </div>
        {filtersOpen && <ModalSurface className="agenda-filter-dialog yk-sheet" labelId="agenda-filter-title" initialFocus="#agenda-filter-title" onDismiss={() => setFiltersOpen(false)}>
          <header>
            <h2 id="agenda-filter-title" tabIndex={-1}>Filtros de agenda</h2>
            <Button variant="ghost" aria-label="Cerrar filtros" onClick={() => setFiltersOpen(false)}><X size={18} aria-hidden="true" /></Button>
          </header>
          <div className="agenda-filter-fields">
            <label className="agenda-date">Desde<input type="date" value={range.from} max={range.to} onChange={(event) => {
              if (event.target.value) setRange((value) => ({ ...value, from: event.target.value }));
            }} /></label>
            <label className="agenda-date">Hasta<input type="date" value={range.to} min={range.from} onChange={(event) => {
              if (event.target.value) setRange((value) => ({ ...value, to: event.target.value }));
            }} /></label>
            <label className="agenda-date">Estado
              <select aria-label="Filtro de estado" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}>
                <option value="ALL">Todos</option>
                <option value="CONFIRMED">Confirmadas</option>
                <option value="NO_SHOW">No se presentaron</option>
                <option value="CANCELLED">Canceladas</option>
              </select>
            </label>
            {sharedScope && (
              <label className="agenda-date">Profesional
                <select aria-label="Filtro de profesional" value={staffFilter} onChange={(event) => setStaffFilter(event.target.value)}>
                  <option value="">Todos</option>
                  {professionals.map((professional) => (
                    <option key={professional.staffMemberId} value={professional.staffMemberId}>{professional.displayName}</option>
                  ))}
                </select>
              </label>
            )}
          </div>
          <footer><Button onClick={() => setFiltersOpen(false)}>Ver turnos</Button></footer>
        </ModalSurface>}
      </div>

      {/* TP21 · REV-O07.01/05 · alternar lista/grilla sólo con datos suficientes. */}
      {!isBarber && <div className="agenda-view-toggle">
        <SegmentedControl mode="tabs" label="Vista de la agenda" value={viewMode}
          onValueChange={(value) => {
            const next = value === "grid" ? "grid" : "list";
            setViewMode(next);
            const params = new URLSearchParams(window.location.search);
            if (next === "grid") params.set("vista", "grid"); else params.delete("vista");
            const suffix = params.toString();
            window.history.replaceState(null, "", `${window.location.pathname}${suffix ? `?${suffix}` : ""}`);
          }}
          options={[
            { value: "list", label: "Lista", panelId: "agenda-view-list" },
            { value: "grid", label: "Grilla", panelId: "agenda-view-grid", disabled: dayCount > 1 || professionals.length === 0 },
          ]} />
        {dayCount > 1 && <p className="muted">Elegí un solo día para ver la grilla.</p>}
      </div>}

      <div id="agenda-nuevo-turno">
      {creating && (canCreate || can("attendance.register")) && (
        <BookingDirect
          key={`${preset?.date ?? ""}:${preset?.professional ?? ""}`}
          initialDate={preset?.date ?? range.from}
          initialProfessional={preset?.professional ?? staffFilter}
          onCreated={() => { setCreating(false); setPreset(null); setMessage(""); setError(""); load(); }}
          onClose={() => { setCreating(false); setPreset(null); }}
        />
      )}
      </div>

      {loading ? (
        <LoadingState label="Cargando agenda…" />
      ) : error && !items.length ? null : !isBarber && viewMode === "grid" && dayCount === 1 ? (
        <AgendaGrid
          date={range.from}
          timezone={items[0]?.businessTimezone}
          items={items}
          professionals={professionals}
          courses={courseOccupancy.filter((course) => course.localDate === range.from)}
          operationalBlocks={operationalBlocks.filter((block) => block.localDate === range.from)}
          onOpen={(id) => void openReservation(id)}
          onFreeSlot={(date, professionalId) => { setPreset({ date, professional: professionalId }); setCreating(true); setMessage(""); setError(""); }}
        />
      ) : isBarber ? (
        <BarberReservations items={visible} openingId={openingId} showNext={dayCount === 1 && !search.trim() && !error} searching={Boolean(search.trim())} multipleDays={dayCount > 1} onOpen={(id) => void openReservation(id)} onClear={() => setSearch("")} />
      ) : items.length === 0 ? (
        <EmptyState
          title="Sin turnos en el período"
          detail={dayCount === 1 ? "No hay reservas para la fecha seleccionada." : "No hay reservas en el rango de fechas elegido."}
          action={canCreate ? <Button onClick={() => setCreating(true)}>Crear turno</Button> : undefined}
        />
      ) : !grouped.length ? (
        <EmptyState title="Sin resultados" detail="Probá con otro nombre o servicio." action={<Button variant="ghost" onClick={() => setSearch("")}>Limpiar búsqueda</Button>} />
      ) : (
        <div className="agenda-groups">
          {grouped.map(([staffMemberId, group]) => (
            <section className="agenda-group" key={staffMemberId} aria-label={`Turnos de ${nameOf(staffMemberId)}`}>
              <h2>{nameOf(staffMemberId)}</h2>
              {group.map((item) => (
                <EntityRow key={item.id} label={item.customerName ?? "Cliente"} subtitle={`${item.serviceNames.join(" · ")}`} trailing={<StatusPill tone={statusTone(item.status)}>{item.status === "CONFIRMED" && item.arrivedAt ? "Presente" : statusLabel(item.status)}</StatusPill>} onSelect={() => void openReservation(item.id)} />
              ))}
            </section>
          ))}
        </div>
      )}
      {nextCursor && !loading && (
        <div className="agenda-more">
          <Button className="ghost" loading={loadingMore} disabled={busy} onClick={() => void loadMore()}>
            {loadingMore ? "Cargando…" : "Ver más turnos"}
          </Button>
        </div>
      )}

      {!loading && courseOccupancy.length > 0 && (
        <section className="agenda-group" aria-label="Ocupación por cursos">
          <h2>Ocupación por cursos</h2>
          <ul className="agenda-list">{courseOccupancy.map((course) => (
            <li className="agenda-item" key={course.id}>
              <span className="agenda-time">{timeIn(course.startsAt)} – {timeIn(course.endsAt)}</span>
              <span className="agenda-main"><strong>{course.title}</strong><span className="muted">{nameOf(course.staffMemberId)} · {course.localDate}</span></span>
            </li>
          ))}</ul>
        </section>
      )}
      {isBarber && can("attendance.register") && <div className="barber-agenda-actions">
        {/* REV-B01.04 · Nuevo turno compartido: profesional propio derivado en servidor. */}
        <Button onClick={() => setCreating((value) => !value)} aria-expanded={creating} aria-controls="agenda-nuevo-turno">Nuevo turno</Button>
        <Link className="button ghost barber-agenda-walkin" href={attendanceUrl({ walkIn: "1" })}><Plus size={16} aria-hidden="true" />Registrar atención presencial</Link>
      </div>}
      </>}

      {detailLoading && <span className="sr-only" role="status">Abriendo reserva…</span>}

      {selected && isReception && <ReceptionReservationDetail key={selected.reservation.id} detail={selected} onClose={closeDetail} onChanged={async () => { await Promise.all([load(), openReservation(selected.reservation.id)]); }} />}
      {selected && !isReception && (
        <ModalSurface className="agenda-detail yk-sheet" labelId="agenda-detail-title" initialFocus="#agenda-detail-title" onDismiss={closeDetail}>
          <header className="agenda-detail-head">
            <div>
              <span className="prime-eyebrow">Reserva</span>
              <h2 tabIndex={-1} id="agenda-detail-title">{selected.reservation.customerName ?? "Cliente"}</h2>
              <p className="muted agenda-detail-time">
                {dayLabel(selected.reservation.localDate, selected.reservation.localDate)} · {timeIn(selected.reservation.startsAt, selected.reservation.businessTimezone)}–{timeIn(selected.reservation.endsAt, selected.reservation.businessTimezone)}
              </p>
            </div>
            <div className="inline">
              <StatusPill tone={statusTone(selected.reservation.status)}>{statusLabel(selected.reservation.status)}</StatusPill>
              {selected.reservation.arrivedAt && <StatusPill tone="positive">Llegó {timeIn(selected.reservation.arrivedAt, selected.reservation.businessTimezone)}</StatusPill>}
              <Button className="ghost" onClick={closeDetail} disabled={busy} aria-label="Cerrar detalle">Cerrar</Button>
            </div>
          </header>
          {error && <ErrorState title="Error de reserva" message={error} />}
          {message && <SuccessState title="Operación registrada" message={message} />}

          <div className="agenda-detail-grid">
            <div>
              <h3 className="prime-section-title">Servicios</h3>
              <ul className="agenda-services">
                {selected.items.map((item) => (
                  <li key={item.position}><span>{item.serviceName}</span><span className="muted">{item.durationMinutes} min</span></li>
                ))}
              </ul>
              <h3 className="prime-section-title">Contacto</h3>
              <p className="muted">{selected.reservation.contact.name ?? "Cliente"} · {selected.reservation.contact.phone ?? "—"}</p>
              <p className="muted">Profesional: {nameOf(selected.reservation.staffMemberId)}</p>
            </div>
            <div>
              <h3 className="prime-section-title">Historial</h3>
              <ul className="agenda-history">
                {selected.events.map((event) => (
                  <li key={event.sequence}>
                    <span className="agenda-event-type">{eventLabel(event.eventType)}</span>
                    <span className="muted">{timeIn(event.occurredAt, selected.reservation.businessTimezone)} · {principalLabel(event.principalType)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {context && can("bookings.guest_access.recover") && selected.reservation.ownerType === "GUEST" &&
            <GuestRecoveryCase key={`${context.roleAssignmentId}:${selected.reservation.id}`} businessId={context.businessId} roleAssignmentId={context.roleAssignmentId} reservationId={selected.reservation.id} />}

          {canArrival && selected.reservation.status === "CONFIRMED" && !selected.reservation.arrivedAt && (
            <div className="agenda-actions">
              <Button loading={busy} onClick={() => run(async () => {
                await registerArrival(selected.reservation.id, selected.reservation.revision);
              }, "Llegada registrada.")}>
                {busy ? "Registrando…" : "Registrar llegada"}
              </Button>
            </div>
          )}

          {selected.reservation.attendanceId && can("attendance.read") && <Link className="button secondary" href={attendanceUrl({ atencion: selected.reservation.attendanceId })}>Ver atención</Link>}
          {/* TP18 · REV-B02.01: la atención NO exige llegada (Barber no la registra como paso obligatorio). */}
          {can("attendance.register") && selected.reservation.status === "CONFIRMED" && !selected.reservation.attendanceId && (
            <Link className="button secondary" href={attendanceUrl({ reservation: selected.reservation.id })}>Registrar atención de este turno</Link>
          )}

          {canNoShow && selected.reservation.status === "CONFIRMED" && (
            <div className="agenda-actions">
              <label className="agenda-reason">Motivo
                <input value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Opcional" />
              </label>
              <Button className="danger" loading={busy} onClick={() => run(async () => {
                await confirmNoShow(selected.reservation.id, selected.reservation.revision, reason.trim() || undefined);
                setReason("");
              }, "Inasistencia confirmada.")}>
                {busy ? "Confirmando…" : "Confirmar inasistencia"}
              </Button>
              {noShowScoped && <span className="muted">Sólo sobre tus propias reservas.</span>}
            </div>
          )}

          {canCancel && selected.reservation.status === "CONFIRMED" && (
            <div className="agenda-actions">
              <label className="agenda-reason">Motivo de la cancelación
                <input value={cancelReason} onChange={(event) => setCancelReason(event.target.value)} placeholder="Qué ocurrió" />
              </label>
              <Button
                className="danger"
                loading={busy}
                disabled={cancelReason.trim().length < 3}
                onClick={() => run(async () => {
                  await overrideCancelReservation(selected.reservation.id, selected.reservation.revision, cancelReason.trim());
                  setCancelReason("");
                }, "Reserva cancelada.")}
              >
                Cancelar reserva
              </Button>
            </div>
          )}

          {canReschedule && selected.reservation.status === "CONFIRMED" && (
            <section className="agenda-reschedule" aria-label="Reprogramar reserva">
              <p className="prime-section-title">Reprogramar</p>
              <p className="prime-quiet">
                Actual: {dayLabel(selected.reservation.localDate, selected.reservation.localDate)} · {timeIn(selected.reservation.startsAt, selected.reservation.businessTimezone)}
              </p>
              <div className="agenda-actions">
                <label className="agenda-reason">Nueva fecha
                  <input type="date" value={rescheduleForm.localDate} onChange={(event) => setRescheduleForm((value) => ({ ...value, localDate: event.target.value }))} />
                </label>
                <label className="agenda-reason">Nueva hora
                  <input type="time" value={rescheduleForm.visibleStart} onChange={(event) => setRescheduleForm((value) => ({ ...value, visibleStart: event.target.value }))} />
                </label>
                <label className="agenda-reason">Motivo
                  <input value={rescheduleReason} onChange={(event) => setRescheduleReason(event.target.value)} placeholder="Por qué se mueve" />
                </label>
                <Button
                  loading={busy}
                  disabled={
                    busy || rescheduleReason.trim().length < 3 ||
                    !rescheduleForm.localDate || !rescheduleForm.visibleStart ||
                    (rescheduleForm.localDate === localDateIn(selected.reservation.startsAt, selected.reservation.businessTimezone) &&
                     rescheduleForm.visibleStart === timeIn(selected.reservation.startsAt, selected.reservation.businessTimezone))
                  }
                  onClick={() => run(async () => {
                    await overrideRescheduleReservation(selected.reservation.id, {
                      expectedRevision: selected.reservation.revision,
                      localDate: rescheduleForm.localDate,
                      visibleStart: rescheduleForm.visibleStart,
                      reason: rescheduleReason.trim(),
                    });
                    setRescheduleReason("");
                  }, "Reserva reprogramada.")}
                >
                  Reprogramar
                </Button>
              </div>
              {sharedScope && professionals.length > 0 && (
                <div className="agenda-actions">
                  <label className="agenda-reason">Cambiar profesional
                    <select value={reassignTarget} onChange={(event) => setReassignTarget(event.target.value)}>
                      <option value="">Elegí profesional</option>
                      {professionals.filter((professional) => professional.staffMemberId !== selected.reservation.staffMemberId).map((professional) => (
                        <option key={professional.staffMemberId} value={professional.staffMemberId}>{professional.displayName}</option>
                      ))}
                    </select>
                  </label>
                  <label className="agenda-reason">Motivo
                    <input value={reassignReason} onChange={(event) => setReassignReason(event.target.value)} placeholder="Opcional" />
                  </label>
                  <Button
                    className="ghost"
                    loading={busy}
                    disabled={busy || !reassignTarget}
                    onClick={() => run(async () => {
                      await reassignReservation(selected.reservation.id, selected.reservation.revision, reassignTarget, reassignReason.trim() || "Reasignación de profesional");
                      setReassignTarget("");
                      setReassignReason("");
                    }, "Reserva reasignada.")}
                  >
                    Confirmar cambio
                  </Button>
                </div>
              )}
            </section>
          )}

          {arrivalScoped && selected.reservation.staffMemberId !== "" && (
            <p className="muted">Tu alcance cubre sólo las reservas asignadas a vos.</p>
          )}
        </ModalSurface>
      )}
    </div>
  );
}
