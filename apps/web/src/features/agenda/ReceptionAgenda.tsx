"use client";

import Link from "next/link";
import { CalendarDays, ChevronRight, Plus, Search, SlidersHorizontal, X } from "lucide-react";
import { useState } from "react";
import { AgendaRow, Button, EmptyState, ErrorState, FilterControl, LoadingState, StatusPill, SuccessState } from "@youngkingz/ui";
import { ModalSurface } from "@youngkingz/ui/interaction";
import { DayRail } from "@/components/DayRail";
import { BookingCalendar } from "@/features/booking/BookingControls";
import type { AgendaCourse, AgendaItem, ProfessionalOption } from "./api";
import "./reception-agenda.css";

type Props = {
  from: string; to: string; today: string; items: AgendaItem[]; courses: AgendaCourse[];
  professionals: ProfessionalOption[];
  loading: boolean; error: string; message: string; openingId: string | null;
  canCreate: boolean; canAttend: boolean; canReadAttendance: boolean; canAvailability: boolean; nextCursor: string | null; loadingMore: boolean;
  search: string; staffFilter: string; statusFilter: "ALL" | "CONFIRMED" | "CANCELLED" | "NO_SHOW";
  onSearch: (value: string) => void; onProfessional: (id: string) => void;
  onStatus: (value: Props["statusFilter"]) => void; onDate: (date: string) => void;
  onRange: (from: string, to: string) => void; onOpen: (id: string) => void;
  onCreate: () => void; onRetry: () => void; onMore: () => void;
};

const fullDay = (value: string) => new Intl.DateTimeFormat("es-AR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${value}T12:00:00Z`));
const clock = (value: string, timeZone?: string) => new Intl.DateTimeFormat("es-AR", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", ...(timeZone ? { timeZone } : {}) }).format(new Date(value));

/** Composición transferida de Reception/surfaces/AgendaSurface.tsx; sin store fixture. */
export function ReceptionAgenda(props: Props) {
  const [panel, setPanel] = useState<"calendar" | "filters" | null>(null);
  const [searchOpen, setSearchOpen] = useState(Boolean(props.search));
  const query = props.search.trim().toLocaleLowerCase("es-AR");
  const items = props.items.filter((item) => `${item.customerName ?? ""} ${item.serviceNames.join(" ")}`.toLocaleLowerCase("es-AR").includes(query));
  const active = (item: AgendaItem) => item.status === "CONFIRMED" && item.attendanceKnown && !item.attendanceId;
  const groups = [
    { id: "present", label: "Presentes", items: items.filter((item) => active(item) && item.arrivedAt) },
    { id: "next", label: "Próximos turnos", items: items.filter((item) => active(item) && !item.arrivedAt) },
    ...(!items.every((item) => item.attendanceKnown) ? [{ id: "unknown", label: "Estado de atención por consultar", items: items.filter((item) => item.status === "CONFIRMED" && !item.attendanceKnown) }] : []),
  ];
  const history = items.filter((item) => item.status !== "CONFIRMED" || item.attendanceId);
  const filterCount = Number(Boolean(props.staffFilter)) + Number(props.statusFilter !== "ALL") + Number(props.from !== props.to);

  function row(item: AgendaItem) {
    const status = item.status === "CANCELLED" ? "CANCELLED" : item.status === "NO_SHOW" ? "NO_SHOW"
      : item.attendanceStatus === "COMPLETED" ? "ATTENDED" : item.attendanceStatus === "PARTIAL" ? "CONFIRMED"
      : item.attendanceStatus === "INTERRUPTED" ? "CONFIRMED" : item.attendanceId ? "CONFIRMED" : item.arrivedAt ? "CONFIRMED" : "CONFIRMED";
    return <AgendaRow key={item.id} time={clock(item.startsAt, item.businessTimezone)} customer={item.customerName ?? "Invitado"} service={item.serviceNames.join(" · ")} status={status} onSelect={() => props.onOpen(item.id)} />;
  }

  return <section className="reception-agenda" aria-label="Agenda" data-testid="reception-root-agenda">
    <header className="reception-day-heading"><div><h1>{props.from === props.today && props.to === props.today ? "Hoy" : "Agenda"}</h1>
      <button type="button" className="reception-date-trigger" onClick={() => setPanel("calendar")} aria-haspopup="dialog"><span>{fullDay(props.from)}{props.to !== props.from && ` – ${fullDay(props.to)}`}</span><CalendarDays size={16} aria-hidden="true" /></button></div>
      {props.canCreate && <Button onClick={props.onCreate}><Plus size={17} aria-hidden="true" />Nuevo turno</Button>}
    </header>
    <div className="reception-day-tools"><DayRail anchor={props.from} selected={props.from === props.to ? props.from : undefined} onSelect={props.onDate} />
      <div className="reception-agenda-tools">
        {props.from !== props.today && <Button variant="ghost" onClick={() => props.onDate(props.today)}>Hoy</Button>}
        <button type="button" className="store-icon" aria-label="Buscar en los turnos cargados" aria-expanded={searchOpen} onClick={() => { if (searchOpen) props.onSearch(""); setSearchOpen((value) => !value); }}><Search size={18} /></button>
        <button type="button" className="store-icon" aria-label={filterCount ? `Filtros, ${filterCount} activos` : "Filtros de agenda"} aria-haspopup="dialog" onClick={() => setPanel("filters")}><SlidersHorizontal size={18} />{filterCount > 0 && <span>{filterCount}</span>}</button>
      </div>
    </div>
    {searchOpen && <label className="reception-search"><Search size={18} aria-hidden="true" /><input type="search" aria-label="Buscar cliente o servicio en los turnos cargados" placeholder="Cliente o servicio" value={props.search} onChange={(event) => props.onSearch(event.target.value)} /></label>}
    {searchOpen && props.nextCursor && <p className="muted">La búsqueda incluye los turnos cargados. Cargá más turnos para ampliar los resultados.</p>}
    {props.error && <ErrorState title="Error de agenda" message={props.error} onRetry={props.onRetry} />}
    {props.message && <SuccessState title="Operación registrada" message={props.message} />}
    {props.loading ? <LoadingState label="Cargando jornada…" />
      : !props.error && <>
        <div className="reception-day-groups">{groups.map((group) => <section key={group.id} className="reception-turn-group" aria-label={group.label}>
          <h2>{group.label}<span>{group.items.length}</span></h2>
          {group.items.length ? group.items.map(row) : <p className="reception-group-empty">{group.id === "present" ? "Sin clientes en espera." : query ? "Sin resultados." : "Sin próximos turnos."}</p>}
        </section>)}</div>
        {history.length > 0 && <details className="reception-day-history"><summary>Actividad de la jornada <span>{history.length}</span></summary>{history.map(row)}</details>}
        {props.nextCursor && <Button variant="ghost" loading={props.loadingMore} onClick={props.onMore}>Ver más turnos</Button>}
        {props.courses.length > 0 && <section className="reception-turn-group"><h2>Cursos</h2><ul>{props.courses.map((course) => <li key={course.id} className="reception-course"><time>{clock(course.startsAt)}–{clock(course.endsAt)}</time><strong>{course.title}</strong></li>)}</ul></section>}
      </>}
    <div className="reception-day-secondary">
      {props.canAttend && <Link href="/attendance?walkIn=1" className="button ghost">Atención sin turno</Link>}
      {props.canReadAttendance && <Link href="/attendance" className="button ghost">Atenciones</Link>}{props.canAvailability && <Link href="/availability" className="button ghost">Horarios y ausencias</Link>}
    </div>
    {panel && <ModalSurface labelId="reception-date-title" initialFocus="#reception-date-title" className="reception-picker yk-sheet" onDismiss={() => setPanel(null)}>
      <header><h2 id="reception-date-title" tabIndex={-1}>{panel === "calendar" ? "Elegir fecha" : "Filtrar agenda"}</h2><button type="button" className="store-icon" aria-label="Cerrar selector" onClick={() => setPanel(null)}><X size={20} /></button></header>
      {panel === "calendar" ? <BookingCalendar today={props.today} allowPast date={props.from} onDate={(date) => { props.onDate(date); setPanel(null); }} />
        : <div className="reception-filters">
          <label>Desde<input type="date" value={props.from} max={props.to} onChange={(event) => { if (event.target.value) props.onRange(event.target.value, props.to); }} /></label>
          <label>Hasta<input type="date" value={props.to} min={props.from} onChange={(event) => { if (event.target.value) props.onRange(props.from, event.target.value); }} /></label>
          <FilterControl label="Estado de los turnos" options={[{ value: "ALL", label: "Todos" }, { value: "CONFIRMED", label: "Confirmados" }, { value: "CANCELLED", label: "Cancelados" }, { value: "NO_SHOW", label: "Ausentes" }]} value={[props.statusFilter]} onChange={(values) => props.onStatus((values[0] ?? "ALL") as Props["statusFilter"])} />
          <label>Profesional<select value={props.staffFilter} onChange={(event) => props.onProfessional(event.target.value)}><option value="">Todos</option>{props.professionals.map((person) => <option key={person.staffMemberId} value={person.staffMemberId}>{person.displayName}</option>)}</select></label>
          <Button onClick={() => setPanel(null)}>Ver jornada</Button>
        </div>}
    </ModalSurface>}
  </section>;
}
