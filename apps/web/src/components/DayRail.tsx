"use client";

import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Popover } from "@youngkingz/ui";
import { BookingCalendar } from "@/features/booking/BookingControls";
import { isCivilDate, shiftCivilDate } from "@/lib/civil-date";

// Compatibilidad de consumidores históricos (AgendaWorkspace importa desde aquí).
export { shiftCivilDate } from "@/lib/civil-date";

/**
 * REV-S04.01–05 · Rail de días compartido por agendas Staff y reporting.
 *
 * - Desplazamiento horizontal real (touch/trackpad) con scroll-snap.
 * - La fecha de HOY es distinguible de la seleccionada.
 * - El scroll NUNCA selecciona ni consulta: sólo la selección explícita
 *   (click, teclado o calendario) dispara la carga en el consumidor.
 * - Mes/año visible con calendario mensual; elegir fecha reubica el rail.
 * - La selección se mantiene en el viewport sin mover la página.
 */

const monthAndYear = new Intl.DateTimeFormat("es-AR", { month: "long", year: "numeric", timeZone: "UTC" });
const weekday = new Intl.DateTimeFormat("es-AR", { weekday: "short", timeZone: "UTC" });
const civilToday = () => new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());

function isValidAnchor(anchor: string) {
  return isCivilDate(anchor);
}

export function DayRail({ anchor, selected, today, minDate, maxDate, onSelect, onMove }: {
  anchor: string;
  selected?: string;
  today?: string;
  minDate?: string;
  maxDate?: string;
  onSelect: (day: string) => void;
  onMove?: (offset: number) => void;
}) {
  const railRef = useRef<HTMLDivElement>(null);
  const calendarTrigger = useRef<HTMLButtonElement>(null);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const focusDate = useRef<string | null>(null);
  const localToday = today ?? civilToday();
  const active = selected ?? anchor;
  const canSelect = (value: string) => (!minDate || value >= minDate) && (!maxDate || value <= maxDate);
  const move = (by: number) => {
    const target = shiftCivilDate(anchor, by);
    if (!canSelect(target)) return;
    if (onMove) onMove(by);
    else onSelect(target);
  };

  useLayoutEffect(() => {
    if (!focusDate.current) return;
    const date = focusDate.current;
    railRef.current?.querySelector<HTMLButtonElement>(`[data-day="${date}"]`)?.focus();
    focusDate.current = null;
  }, [anchor, selected]);

  // Mantener la selección visible moviendo SOLO el rail (nunca la página).
  useEffect(() => {
    const rail = railRef.current;
    const button = rail?.querySelector<HTMLElement>(`[data-day="${active}"]`);
    if (!rail || !button) return;
    const railBox = rail.getBoundingClientRect();
    const box = button.getBoundingClientRect();
    if (box.left < railBox.left) rail.scrollLeft -= railBox.left - box.left;
    else if (box.right > railBox.right) rail.scrollLeft += box.right - railBox.right;
  }, [active, anchor]);

  if (!isValidAnchor(anchor)) return null;

  const anchorCivil = new Date(`${anchor}T12:00:00Z`);
  return (
    <div className="agenda-day-rail" role="group" aria-label="Elegir día">
      <button className="store-icon" type="button" aria-label="Día anterior" disabled={!canSelect(shiftCivilDate(anchor, -1))} onClick={() => move(-1)}><ChevronLeft size={18} aria-hidden="true" /></button>
      <div className="agenda-day-rail-window">
        <button ref={calendarTrigger} type="button" className="agenda-month-trigger" aria-haspopup="dialog" aria-expanded={calendarOpen}
          onClick={() => setCalendarOpen((value) => !value)}>
          <CalendarDays size={15} aria-hidden="true" />
          <span>{monthAndYear.format(anchorCivil)}</span>
        </button>
        <div className="agenda-day-rail-inner" ref={railRef} tabIndex={-1}>
          {Array.from({ length: 29 }, (_, index) => index - 14).map((offset) => {
            const date = shiftCivilDate(anchor, offset);
            if (!canSelect(date)) return null;
            const civil = new Date(`${date}T12:00:00Z`);
            const isSelected = date === active;
            const isToday = date === localToday;
            return (
              <button
                type="button"
                key={date}
                className={`agenda-day${isSelected ? " is-selected" : ""}${isToday ? " is-today" : ""}`}
                data-day={date}
                data-today={isToday || undefined}
                aria-pressed={isSelected}
                onClick={() => onSelect(date)}
                onKeyDown={(event) => {
                  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
                  event.preventDefault();
                  const target = shiftCivilDate(date, event.key === "ArrowLeft" ? -1 : 1);
                  if (!canSelect(target)) return;
                  const button = railRef.current?.querySelector<HTMLButtonElement>(`[data-day="${target}"]`);
                  if (button?.getClientRects().length) button.focus();
                  else {
                    focusDate.current = target;
                    onSelect(target);
                  }
                }}
              >
                <strong>{civil.getUTCDate()}</strong>{" "}<small>{weekday.format(civil)}</small>
                <span className="sr-only">{`, ${monthAndYear.format(civil)}${isToday ? ", hoy" : ""}`}</span>
              </button>
            );
          })}
        </div>
      </div>
      <button className="store-icon" type="button" aria-label="Día siguiente" disabled={!canSelect(shiftCivilDate(anchor, 1))} onClick={() => move(1)}><ChevronRight size={18} aria-hidden="true" /></button>
      {active !== localToday && canSelect(localToday) && <button type="button" className="agenda-today" onClick={() => onSelect(localToday)}>Hoy</button>}
      <Popover open={calendarOpen} anchor={calendarTrigger.current} onClose={() => setCalendarOpen(false)} label="Elegir fecha">
        <BookingCalendar today={localToday} firstDate={minDate} lastDate={maxDate} date={active} allowPast onDate={(date) => { setCalendarOpen(false); onSelect(date); }} />
      </Popover>
    </div>
  );
}
