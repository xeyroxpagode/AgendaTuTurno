"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useLayoutEffect, useRef } from "react";

const monthAndYear = new Intl.DateTimeFormat("es-AR", { month: "long", year: "numeric", timeZone: "UTC" });
const weekday = new Intl.DateTimeFormat("es-AR", { weekday: "short", timeZone: "UTC" });

export function shiftCivilDate(date: string, offset: number) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return date;
  const civil = new Date(`${date}T12:00:00Z`);
  if (!Number.isFinite(civil.getTime()) || civil.toISOString().slice(0, 10) !== date) return date;
  civil.setUTCDate(civil.getUTCDate() + offset);
  return civil.toISOString().slice(0, 10);
}

function isValidAnchor(anchor: string) {
  return shiftCivilDate(anchor, 1) !== anchor;
}

export function DayRail({ anchor, selected, onSelect, onMove }: {
  anchor: string;
  selected?: string;
  onSelect: (day: string) => void;
  onMove?: (offset: number) => void;
}) {
  const railRef = useRef<HTMLDivElement>(null);
  const focusDate = useRef<string | null>(null);
  const move = (by: number) => onMove ? onMove(by) : onSelect(shiftCivilDate(anchor, by));

  useLayoutEffect(() => {
    if (!focusDate.current) return;
    const date = focusDate.current;
    railRef.current?.querySelector<HTMLButtonElement>(`[data-day="${date}"]`)?.focus();
    focusDate.current = null;
  }, [anchor, selected]);

  if (!isValidAnchor(anchor)) {
    return null;
  }

  return (
    <div className="agenda-day-rail" role="group" aria-label="Elegir día">
      <button className="store-icon" type="button" aria-label="Día anterior" onClick={() => move(-1)}><ChevronLeft size={18} aria-hidden="true" /></button>
      <div className="agenda-day-rail-inner" ref={railRef}>
        {[-2, -1, 0, 1, 2].map((offset) => {
          const date = shiftCivilDate(anchor, offset);
          const civil = new Date(`${date}T12:00:00Z`);
          const isSelected = date === selected;
          return (
            <button
              type="button"
              key={date}
              className={`agenda-day${isSelected ? " is-selected" : ""}`}
              data-day={date}
              aria-pressed={isSelected}
              onClick={() => onSelect(date)}
              onKeyDown={(event) => {
                if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
                event.preventDefault();
                const target = shiftCivilDate(date, event.key === "ArrowLeft" ? -1 : 1);
                const button = railRef.current?.querySelector<HTMLButtonElement>(`[data-day="${target}"]`);
                if (button?.getClientRects().length) button.focus();
                else {
                  focusDate.current = target;
                  onSelect(target);
                }
              }}
            >
              <strong>{civil.getUTCDate()}</strong>{" "}<small>{weekday.format(civil)}</small>
              <span className="sr-only">{`, ${monthAndYear.format(civil)}`}</span>
            </button>
          );
        })}
      </div>
      <button className="store-icon" type="button" aria-label="Día siguiente" onClick={() => move(1)}><ChevronRight size={18} aria-hidden="true" /></button>
    </div>
  );
}
