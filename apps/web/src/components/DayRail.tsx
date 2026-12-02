"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

const fullDate = new Intl.DateTimeFormat("es-AR", { dateStyle: "full", timeZone: "UTC" });
const weekday = new Intl.DateTimeFormat("es-AR", { weekday: "short", timeZone: "UTC" });

export function shiftCivilDate(date: string, offset: number) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return date;
  const civil = new Date(`${date}T12:00:00Z`);
  if (!Number.isFinite(civil.getTime())) return date;
  civil.setUTCDate(civil.getUTCDate() + offset);
  return civil.toISOString().slice(0, 10);
}

export function DayRail({ anchor, selected, onSelect, onMove }: {
  anchor: string;
  selected?: string;
  onSelect: (day: string) => void;
  onMove?: (offset: number) => void;
}) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(anchor) || !Number.isFinite(Date.parse(`${anchor}T12:00:00Z`))) return null;
  const move = (by: number) => onMove ? onMove(by) : onSelect(shiftCivilDate(anchor, by));
  return <div className="agenda-day-rail" role="group" aria-label="Elegir día">
    <button className="store-icon" type="button" aria-label="Día anterior" onClick={() => move(-1)}><ChevronLeft size={18} aria-hidden="true" /></button>
    {[-2, -1, 0, 1, 2].map((offset) => {
      const date = shiftCivilDate(anchor, offset);
      const civil = new Date(`${date}T12:00:00Z`);
      return <button type="button" className="agenda-day" key={date} aria-label={fullDate.format(civil)}
        aria-pressed={date === selected} onClick={() => onSelect(date)}>
        <strong>{civil.getUTCDate()}</strong><small>{weekday.format(civil)}</small>
      </button>;
    })}
    <button className="store-icon" type="button" aria-label="Día siguiente" onClick={() => move(1)}><ChevronRight size={18} aria-hidden="true" /></button>
  </div>;
}
