"use client";

import Link from "next/link";
import { CalendarDays, ChevronRight, Plus, Search, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button, ErrorState, FilterControl, LoadingState, SearchField, SegmentedControl, StatusPill, SuccessState } from "@youngkingz/ui";
import { AgendaGrid } from "./AgendaGrid";
import { ModalSurface } from "@youngkingz/ui/interaction";
import { DayRail } from "@/components/DayRail";
import { BookingCalendar } from "@/features/booking/BookingControls";
import { pendingCheckoutAttempts } from "@/features/finance/useDurableOperation";
import type { AgendaCourse, AgendaItem, AgendaOperationalBlock, ProfessionalOption } from "./api";
import { reservationGroup, reservationState } from "./reservation-state";
import "./reception-agenda.css";

type Props = {
  from: string; to: string; today: string; items: AgendaItem[]; courses: AgendaCourse[];
  operationalBlocks?: AgendaOperationalBlock[];
  professionals: ProfessionalOption[];
  onFreeSlot?: (date: string, professionalId: string, minute: number) => void;
  loading: boolean; error: string; message: string; openingId: string | null;
  canCreate: boolean; canAttend: boolean; canReadAttendance: boolean; canAvailability: boolean; nextCursor: string | null; loadingMore: boolean;
  search: string; staffFilter: string; statusFilter: "ALL" | "CONFIRMED" | "CANCELLED" | "NO_SHOW";
  onSearch: (value: string) => void; onProfessional: (id: string) => void;
  onStatus: (value: Props["statusFilter"]) => void; onDate: (date: string) => void;
  onRange: (from: string, to: string) => void; onOpen: (id: string) => void;
  onCreate: () => void; onRetry: () => void; onMore: () => void;
  checkoutScope?: string;
  returnTo: string | null;
};

const fullDay = (value: string) => new Intl.DateTimeFormat("es-AR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${value}T12:00:00Z`));
const clock = (value: string, timeZone?: string) => new Intl.DateTimeFormat("es-AR", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", ...(timeZone ? { timeZone } : {}) }).format(new Date(value));

/** Composición transferida de Reception/surfaces/AgendaSurface.tsx; sin store fixture. */
export function ReceptionAgenda(props: Props) {
  const [panel, setPanel] = useState<"calendar" | "filters" | null>(null);
  // TP39 · REV-R01.01 · Lista/Grilla sobre el MISMO dataset (Día único y profesionales disponibles).
  const [mode, setMode] = useState<"list" | "grid">("list");
  const gridAvailable = props.from === props.to && props.professionals.length > 0;
  const [searchOpen, setSearchOpen] = useState(Boolean(props.search));
  const [resumeCheckout, setResumeCheckout] = useState(false);
  const searchInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (searchOpen) searchInput.current?.focus();
  }, [searchOpen]);
  useEffect(() => {
    const scope = props.checkoutScope;
    if (!scope) return;
    const refreshPending = () => {
      try {
        setResumeCheckout(pendingCheckoutAttempts(scope).length > 0);
      } catch { setResumeCheckout(false); }
    };
    refreshPending();
    window.addEventListener("focus", refreshPending);
    return () => window.removeEventListener("focus", refreshPending);
  }, [props.checkoutScope]);
  const query = props.search.trim().toLocaleLowerCase("es-AR");
  const items = props.items.filter((item) => `${item.customerName ?? ""} ${item.serviceNames.join(" ")}`.toLocaleLowerCase("es-AR").includes(query));
  const byGroup = new Map<string, AgendaItem[]>();
  for (const item of items) {
    const group = reservationGroup(item);
    const grouped = byGroup.get(group) ?? [];
    grouped.push(item);
    byGroup.set(group, grouped);
  }
  const groups = [
    { id: "present", label: "Presentes", items: byGroup.get("present") ?? [] },
    { id: "upcoming", label: "Próximos turnos", items: byGroup.get("upcoming") ?? [] },
    ...(byGroup.has("unknown") ? [{ id: "unknown", label: "Estado de atención por consultar", items: byGroup.get("unknown") ?? [] }] : []),
  ];
  const history = byGroup.get("finished") ?? [];
  const filterCount = Number(Boolean(props.staffFilter)) + Number(props.statusFilter !== "ALL") + Number(props.from !== props.to);
  // REV-S03.03 · Draft separado de applied: abrir el panel no cambia la consulta;
  // cerrar sin aplicar descarta; "Ver jornada" confirma todo junto.
  const [draft, setDraft] = useState({ from: props.from, to: props.to, status: props.statusFilter, staff: props.staffFilter });
  const openFilters = () => {
    setDraft({ from: props.from, to: props.to, status: props.statusFilter, staff: props.staffFilter });
    setPanel("filters");
  };
  const applyFilters = () => {
    if (draft.from !== props.from || draft.to !== props.to) props.onRange(draft.from, draft.to);
    if (draft.status !== props.statusFilter) props.onStatus(draft.status);
    if (draft.staff !== props.staffFilter) props.onProfessional(draft.staff);
    setPanel(null);
  };
  const appliedChips = [
    props.from !== props.to ? { id: "range", label: `${props.from} → ${props.to}`, clear: () => props.onRange(props.today, props.today) } : null,
    props.statusFilter !== "ALL" ? { id: "status", label: `Estado: ${props.statusFilter === "CONFIRMED" ? "Confirmados" : props.statusFilter === "CANCELLED" ? "Cancelados" : "Ausentes"}`, clear: () => props.onStatus("ALL") } : null,
    props.staffFilter ? { id: "staff", label: `Profesional: ${props.professionals.find((person) => person.staffMemberId === props.staffFilter)?.displayName ?? "Elegido"}`, clear: () => props.onProfessional("") } : null,
  ].filter(Boolean) as Array<{ id: string; label: string; clear: () => void }>;

  function row(item: AgendaItem) {
    const state = reservationState(item);
    const professional = props.professionals.find((entry) => entry.staffMemberId === item.staffMemberId);
    return <li key={item.id}>
      <button type="button" className="reception-turn" aria-haspopup="dialog" aria-busy={props.openingId === item.id || undefined} onClick={() => props.onOpen(item.id)}>
        <time dateTime={item.startsAt}>{clock(item.startsAt, item.businessTimezone)}{props.from !== props.to && <small>{fullDay(item.localDate)}</small>}</time>
        <span className="reception-turn-main"><strong>{item.customerName ?? "Invitado"}</strong><small>{[...item.serviceNames, professional?.displayName ?? "Profesional asignado"].join(" · ")}</small></span>
        <StatusPill tone={state.tone}>{state.label}</StatusPill>
        <ChevronRight size={16} aria-hidden="true" />
      </button>
    </li>;
  }

  return <section className="reception-agenda" aria-label="Agenda" data-testid="reception-root-agenda">
    {props.returnTo?.startsWith("/clients?") && <Link href={props.returnTo} className="button ghost">Volver a la ficha</Link>}
    <header className="reception-day-heading"><div><h1>{props.from === props.today && props.to === props.today ? "Hoy" : "Agenda"}</h1>
      <button type="button" className="reception-date-trigger" onClick={() => setPanel("calendar")} aria-haspopup="dialog"><span>{fullDay(props.from)}{props.to !== props.from && ` – ${fullDay(props.to)}`}</span><CalendarDays size={16} aria-hidden="true" /></button></div>
      {props.canCreate && <Button onClick={props.onCreate}><Plus size={17} aria-hidden="true" />Nuevo turno</Button>}
    </header>
    <div className="reception-day-tools"><DayRail anchor={props.from} selected={props.from === props.to ? props.from : undefined} today={props.today} onSelect={props.onDate} />
      <div className="reception-agenda-tools">
        {props.from !== props.today && <Button variant="ghost" onClick={() => props.onDate(props.today)}>Hoy</Button>}
        <button type="button" className="store-icon" aria-label="Buscar en los turnos cargados" aria-expanded={searchOpen} onClick={() => { if (searchOpen) props.onSearch(""); setSearchOpen((value) => !value); }}><Search size={18} /></button>
        <button type="button" className="store-icon" aria-label={filterCount ? `Filtros, ${filterCount} activos` : "Filtros de agenda"} aria-haspopup="dialog" onClick={openFilters}><SlidersHorizontal size={18} />{filterCount > 0 && <span>{filterCount}</span>}</button>
      </div>
    </div>
    {appliedChips.length > 0 && <div className="reception-applied-filters" aria-label="Filtros aplicados">
      {appliedChips.map((chip) => <span key={chip.id} className="reception-filter-chip">{chip.label}
        <button type="button" aria-label={`Quitar filtro ${chip.label}`} onClick={chip.clear}><X size={14} aria-hidden="true" /></button>
      </span>)}
    </div>}
    {searchOpen && <SearchField label="Buscar cliente o servicio en los turnos cargados" placeholder="Cliente o servicio" value={props.search} onChange={props.onSearch} onClear={() => props.onSearch("")} inputRef={searchInput} className="reception-search" />}
    {searchOpen && props.nextCursor && <p className="muted">La búsqueda incluye los turnos cargados. Cargá más turnos para ampliar los resultados.</p>}
    {props.error && <ErrorState title="Error de agenda" message={props.error} onRetry={props.onRetry} />}
    {props.message && <SuccessState title="Operación registrada" message={props.message} />}
    {props.checkoutScope && resumeCheckout && <aside className="reception-cash-resume" aria-label="Cobro pendiente de confirmar">
      <div><strong>Cobro interrumpido</strong><p>Consultá el estado del cobro en Caja antes de continuar.</p></div>
      <Link href="/caja" className="button secondary">Retomar cobro</Link>
    </aside>}
    {gridAvailable && <div className="reception-view-toggle">
      <SegmentedControl mode="tabs" label="Vista de la agenda" value={mode} onValueChange={(value) => setMode(value === "grid" ? "grid" : "list")}
        options={[{ value: "list", label: "Lista", panelId: "reception-view-list" }, { value: "grid", label: "Grilla", panelId: "reception-view-grid" }]} />
    </div>}
    {mode === "grid" && gridAvailable && !props.loading ? <AgendaGrid
      date={props.from}
      timezone={props.items[0]?.businessTimezone}
      items={props.items}
      professionals={props.professionals}
      courses={props.courses.filter((course) => course.localDate === props.from)}
      operationalBlocks={(props.operationalBlocks ?? []).filter((block) => block.localDate === props.from)}
      onOpen={props.onOpen}
      onFreeSlot={(date, professionalId, minute) => props.onFreeSlot?.(date, professionalId, minute)}
    /> : props.loading ? <LoadingState label="Cargando jornada…" />
      : !props.error && <>
        <div className="reception-day-groups">{groups.map((group) => <section key={group.id} className="reception-turn-group" aria-label={group.label}>
          <h2>{group.label}<span>{group.items.length}</span></h2>
          {group.items.length ? <ul>{group.items.map(row)}</ul> : <p className="reception-group-empty">{group.id === "present" ? "Sin clientes en espera." : query ? "Sin resultados." : "Sin próximos turnos."}</p>}
        </section>)}</div>
        {history.length > 0 && <details className="reception-day-history"><summary>Actividad de la jornada <span>{history.length}</span></summary><ul>{history.map(row)}</ul></details>}
        {props.nextCursor && <Button variant="ghost" loading={props.loadingMore} onClick={props.onMore}>Ver más turnos</Button>}
        {props.courses.length > 0 && <section className="reception-turn-group"><h2>Cursos</h2><ul>{props.courses.map((course) => <li key={course.id} className="reception-course"><time>{clock(course.startsAt)}–{clock(course.endsAt)}</time><strong>{course.title}</strong></li>)}</ul></section>}
      </>}
    <div className="reception-day-secondary">
      {/* REV-R01.04 · el walk-in vive en el selector del turno unificado; Atenciones
          y Horarios siguen accesibles aquí y en Más (no se rompe ningún destino). */}
      {props.canReadAttendance && <Link href="/attendance" className="button ghost">Atenciones</Link>}{props.canAvailability && <Link href="/availability" className="button ghost">Horarios y ausencias</Link>}
    </div>
    {panel && <ModalSurface labelId="reception-date-title" initialFocus="#reception-date-title" className="reception-picker yk-sheet" onDismiss={() => setPanel(null)}>
      <header><h2 id="reception-date-title" tabIndex={-1}>{panel === "calendar" ? "Elegir fecha" : "Filtrar agenda"}</h2><button type="button" className="store-icon" aria-label="Cerrar selector" onClick={() => setPanel(null)}><X size={20} /></button></header>
      {panel === "calendar" ? <BookingCalendar today={props.today} allowPast date={props.from} onDate={(date) => { props.onDate(date); setPanel(null); }} />
        : <div className="reception-filters">
          <label>Desde<input type="date" value={draft.from} max={draft.to} onChange={(event) => { if (event.target.value) setDraft((current) => ({ ...current, from: event.target.value })); }} /></label>
          <label>Hasta<input type="date" value={draft.to} min={draft.from} onChange={(event) => { if (event.target.value) setDraft((current) => ({ ...current, to: event.target.value })); }} /></label>
          <FilterControl label="Estado de los turnos" options={[{ value: "ALL", label: "Todos" }, { value: "CONFIRMED", label: "Confirmados" }, { value: "CANCELLED", label: "Cancelados" }, { value: "NO_SHOW", label: "Ausentes" }]} value={[draft.status]}
            onChange={(values) => setDraft((current) => {
              // FilterControl es multiselección: este filtro es excluyente, gana el último valor elegido.
              const last = values.at(-1);
              return { ...current, status: (!last || last === "ALL") ? "ALL" : last as Props["statusFilter"] };
            })} />
          <label>Profesional<select value={draft.staff} onChange={(event) => setDraft((current) => ({ ...current, staff: event.target.value }))}><option value="">Todos</option>{props.professionals.map((person) => <option key={person.staffMemberId} value={person.staffMemberId}>{person.displayName}</option>)}</select></label>
          <div className="reception-filter-actions">
            <Button variant="ghost" onClick={() => setDraft({ from: props.today, to: props.today, status: "ALL", staff: "" })}>Limpiar</Button>
            <Button onClick={applyFilters}>Ver jornada</Button>
          </div>
        </div>}
    </ModalSurface>}
  </section>;
}
