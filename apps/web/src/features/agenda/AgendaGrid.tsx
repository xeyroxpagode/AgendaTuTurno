"use client";

import { useMemo } from "react";
import { Plus } from "lucide-react";
import type { AgendaCourse, AgendaItem, AgendaOperationalBlock, ProfessionalOption } from "./api";
import { reservationState } from "./reservation-state";
import "./agenda-grid.css";

/**
 * TP21 · REV-O07.01–05 · Grilla horaria Owner/Reception.
 *
 * Proyección del MISMO dataset que la lista (items/filtros/permisos):
 *  · eje de horas en el timezone del negocio y columnas por profesional;
 *  · bloques con altura según duración REAL y marca de rango ocupado (buffers);
 *  · cursos y ausencias aplicadas se muestran como ocupación real;
 *  · scroll local (nunca overflow global);
 *  · SIN drag & drop ni reserva automática: abrir turno = misma ficha;
 *    tocar espacio libre = precarga fecha/profesional en Nuevo turno y el
 *    backend revalida disponibilidad antes de confirmar.
 */

const PX_PER_MINUTE = 1.1;
const FLOOR_START = 7 * 60;
const CEIL_END = 23 * 60;

function clockOf(iso: string, timezone: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date(iso));
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "0";
  return { date: `${get("year")}-${get("month")}-${get("day")}`, minute: Number(get("hour")) * 60 + Number(get("minute")) };
}

/** Minuto local del bloque dentro del día; un bloque que cruza medianoche se recorta al eje. */
function spanOn(iso: string, date: string, timezone: string): number {
  const { date: localDate, minute } = clockOf(iso, timezone);
  if (localDate === date) return minute;
  if (localDate < date) return FLOOR_START; // empezó antes del día mostrado
  return CEIL_END; // termina después del día mostrado
}

const hourLabel = (minute: number) => `${String(Math.floor(minute / 60)).padStart(2, "0")}:00`;

export function AgendaGrid({ date, timezone, items, professionals, courses, operationalBlocks, onOpen, onFreeSlot }: {
  date: string;
  timezone?: string;
  items: AgendaItem[];
  professionals: ProfessionalOption[];
  courses: AgendaCourse[];
  operationalBlocks: AgendaOperationalBlock[];
  onOpen: (id: string) => void;
  onFreeSlot: (date: string, professionalId: string, minute: number) => void;
}) {
  const tz = timezone || items[0]?.businessTimezone || courses[0]?.localDate && "America/Argentina/Buenos_Aires" || "America/Argentina/Buenos_Aires";

  const columns = useMemo(() => {
    const seen = new Map<string, string>();
    for (const professional of professionals) seen.set(professional.staffMemberId, professional.displayName);
    for (const item of items) if (!seen.has(item.staffMemberId)) seen.set(item.staffMemberId, "Profesional");
    for (const course of courses) if (!seen.has(course.staffMemberId)) seen.set(course.staffMemberId, "Profesional");
    for (const block of operationalBlocks) if (!seen.has(block.staffMemberId)) seen.set(block.staffMemberId, "Profesional");
    return [...seen.entries()].map(([id, name]) => ({ id, name }));
  }, [professionals, items, courses, operationalBlocks]);

  const { axisStart, axisEnd } = useMemo(() => {
    const minutes: number[] = [];
    for (const item of items) { minutes.push(spanOn(item.occupiedStartsAt ?? item.startsAt, date, tz), spanOn(item.occupiedEndsAt ?? item.endsAt, date, tz)); }
    for (const course of courses) { minutes.push(spanOn(course.startsAt, date, tz), spanOn(course.endsAt, date, tz)); }
    for (const block of operationalBlocks) { minutes.push(spanOn(block.startsAt, date, tz), spanOn(block.endsAt, date, tz)); }
    const start = Math.max(FLOOR_START, Math.floor(Math.min(9 * 60, ...minutes.filter(Number.isFinite)) / 60) * 60);
    const end = Math.min(CEIL_END, Math.ceil(Math.max(18 * 60, ...minutes.filter(Number.isFinite)) / 60) * 60);
    return { axisStart: minutes.length ? start : 9 * 60, axisEnd: minutes.length ? Math.max(end, start + 60) : 19 * 60 };
  }, [items, courses, operationalBlocks, date, tz]);

  const height = (axisEnd - axisStart) * PX_PER_MINUTE;
  const top = (minute: number) => (minute - axisStart) * PX_PER_MINUTE;
  const hours = Array.from({ length: Math.floor((axisEnd - axisStart) / 60) + 1 }, (_, index) => axisStart + index * 60);

  function blockStyle(startMinute: number, endMinute: number) {
    return { top: `${top(Math.max(axisStart, startMinute))}px`, height: `${Math.max(24, (Math.max(endMinute, startMinute + 10) - Math.max(axisStart, startMinute)) * PX_PER_MINUTE)}px` };
  }

  return <div className="agenda-grid" data-testid="agenda-grid">
    <div className="agenda-grid-scroll">
      <div className="agenda-grid-body" style={{ gridTemplateColumns: `56px repeat(${columns.length}, minmax(132px, 1fr))`, height: `${height + 44}px` }}>
        <div className="agenda-grid-corner" aria-hidden="true" />
        {columns.map((column) => <div key={column.id} className="agenda-grid-head" title={column.name}>{column.name}</div>)}

        <div className="agenda-grid-axis" aria-hidden="true">
          {hours.map((minute) => <span key={minute} style={{ top: `${top(minute)}px` }}>{hourLabel(minute)}</span>)}
        </div>

        {columns.map((column) => {
          const reservations = items.filter((item) => item.staffMemberId === column.id);
          const columnCourses = courses.filter((course) => course.staffMemberId === column.id);
          const columnBlocks = operationalBlocks.filter((block) => block.staffMemberId === column.id);
          return <div key={column.id} className="agenda-grid-column" aria-label={`Agenda de ${column.name}`} style={{ height: `${height}px` }}>
            {hours.map((minute) => <button key={minute} type="button" className="agenda-grid-slot" style={{ top: `${top(minute)}px`, height: `${60 * PX_PER_MINUTE}px` }}
              aria-label={`Nuevo turno el ${date} a las ${hourLabel(minute)} con ${column.name}`}
              onClick={() => onFreeSlot(date, column.id, minute)}>
              <Plus size={13} aria-hidden="true" />
            </button>)}

            {columnBlocks.map((block) => <div key={`absence-${block.id}`} className="agenda-grid-block agenda-grid-absence" style={blockStyle(spanOn(block.startsAt, date, tz), spanOn(block.endsAt, date, tz))}>
              <span>Ausencia</span>
            </div>)}
            {columnCourses.map((course) => <div key={`course-${course.id}`} className="agenda-grid-block agenda-grid-course" style={blockStyle(spanOn(course.startsAt, date, tz), spanOn(course.endsAt, date, tz))}>
              <span>Curso · {course.title}</span>
            </div>)}
            {reservations.map((item) => {
              const state = reservationState(item);
              const visibleStart = spanOn(item.startsAt, date, tz);
              const visibleEnd = spanOn(item.endsAt, date, tz);
              const occupiedStart = spanOn(item.occupiedStartsAt ?? item.startsAt, date, tz);
              const occupiedEnd = spanOn(item.occupiedEndsAt ?? item.endsAt, date, tz);
              return <div key={item.id} className="agenda-grid-block-wrap" style={blockStyle(occupiedStart, occupiedEnd)}>
                {(occupiedStart < visibleStart || occupiedEnd > visibleEnd) && <span className="agenda-grid-buffer" aria-hidden="true"
                  style={{ top: `${(visibleStart - occupiedStart) * PX_PER_MINUTE}px`, bottom: `${(occupiedEnd - visibleEnd) * PX_PER_MINUTE}px` }} />}
                <button type="button" className={`agenda-grid-block agenda-grid-reservation is-${state.tone}`}
                  style={{ top: `${(visibleStart - occupiedStart) * PX_PER_MINUTE}px`, height: `${Math.max(24, (visibleEnd - visibleStart) * PX_PER_MINUTE)}px` }}
                  onClick={() => onOpen(item.id)}
                  aria-label={`${state.label}: ${item.customerName ?? "Turno"} a las ${hourLabel(visibleStart)}, ${item.serviceNames.join(", ") || "sin servicios"}`}>
                  <strong>{hourLabel(visibleStart)} {item.customerName ?? "Turno"}</strong>
                  <small>{item.serviceNames.join(" · ") || state.label}</small>
                </button>
              </div>;
            })}
          </div>;
        })}
      </div>
    </div>
  </div>;
}
