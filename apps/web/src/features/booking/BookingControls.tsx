"use client";

import { Check, ChevronLeft, ChevronRight, Clock3, Scissors, UserRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button, EmptyState, Field } from "@youngkingz/ui";
import { api, ApiError } from "@/lib/api/client";
import { shiftCivilDate } from "@/components/DayRail";
import { isWithinInclusive, todayIn } from "@/lib/civil-date";
import { localClock, publicStore, type BookingWindow, type Slot } from "@/features/public-store/api";
import "@/features/public-store/client-store.css";

// Presentación compartida por reserva guiada Client y revisión directa Staff.
export function BookingChoice({ label, detail, end, selected, onSelect, disabled }: {
  label: string; detail?: string; end?: string; selected: boolean; onSelect: () => void; disabled?: boolean;
}) {
  const Icon = end ? Scissors : UserRound;
  return <button className="booking-choice" type="button" aria-pressed={selected} disabled={disabled} onClick={onSelect}>
    <Icon size={20} aria-hidden="true" />
    <span><strong>{label}</strong>{detail && <small>{detail}</small>}</span>
    {end && <span className="booking-choice-price">{end}</span>}
    <span className="booking-check" aria-hidden="true">{selected && <Check size={14} />}</span>
  </button>;
}

export function BookingReviewRow<T extends string>({ step, label, value, disabled, onEdit }: {
  step: T; label: string; value: string; disabled: boolean; onEdit: (step: T) => void;
}) {
  return <div className="booking-review-row">
    <div><span>{label}</span><strong>{value}</strong></div>
    <Button type="button" variant="ghost" disabled={disabled} onClick={() => onEdit(step)} data-review-step={step} aria-label={`Editar ${label.toLowerCase()}`}>Editar</Button>
  </div>;
}

export function BookingAvailability({ businessId, draft, bookingWindow, onDate, onSlot, authority = "public" }: {
  businessId: string;
  draft: { date: string; professional: string; serviceIds: string[]; timezone: string; slot: Slot | null };
  bookingWindow?: BookingWindow;
  authority?: "public" | "staff";
  onDate: (date: string) => void; onSlot: (slot: Slot, timezone: string, date?: string) => void;
}) {
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [timezone, setTimezone] = useState(draft.timezone);
  const [error, setError] = useState("");
  const [invalidDate, setInvalidDate] = useState(false);
  const [bounds, setBounds] = useState({ firstDate: bookingWindow?.firstDate, lastDate: bookingWindow?.lastDate });
  const [retry, setRetry] = useState(0);
  const [next, setNext] = useState<{ kind: "loading" | "empty" | "error" } | { kind: "result"; date: string; slot: Slot; timezone: string }>();
  const nextRequest = useRef<AbortController>(null);
  const { date, professional, serviceIds } = draft;
  // REV-S04.04 · fecha civil del negocio, no medianoche del browser.
  const today = bounds.firstDate ?? todayIn(draft.timezone || "UTC");

  useEffect(() => {
    setNext(undefined);
    return () => { nextRequest.current?.abort(); };
  }, [businessId, date, professional, serviceIds]);

  async function findNext() {
    if (!bounds.lastDate || !serviceIds.length) return;
    nextRequest.current?.abort();
    const controller = new AbortController();
    nextRequest.current = controller;
    setNext({ kind: "loading" });
    const preference = professional === "ANY" ? { type: "ANY" as const } : { type: "SPECIFIC" as const, staffMemberId: professional };
    try {
      let start = date && date >= today ? shiftCivilDate(date, 1) : today;
      while (start <= bounds.lastDate && !controller.signal.aborted) {
        const through = [shiftCivilDate(start, 2), bounds.lastDate].sort()[0]!;
        const result = await publicStore.availability(businessId, serviceIds, preference, start, controller.signal, through);
        if (controller.signal.aborted) return;
        const found = result.days.find((day) => day.slots.length > 0);
        if (found?.slots[0]) {
          setNext({ kind: "result", date: found.date, slot: found.slots[0], timezone: result.business.timezone });
          return;
        }
        start = shiftCivilDate(through, 1);
      }
      if (!controller.signal.aborted) setNext({ kind: "empty" });
    } catch {
      if (!controller.signal.aborted) setNext({ kind: "error" });
    }
  }

  useEffect(() => {
    setSlots(null);
    setError("");
    setInvalidDate(false);
    if (!date || !serviceIds.length) return;
    // Fuera de la ventana reservable no se dispara la consulta (H03 revalida en server).
    if (bounds.lastDate && !isWithinInclusive(date, bounds.firstDate ?? date, bounds.lastDate)) {
      setInvalidDate(true);
      setError("Elegí una fecha dentro del período de reservas de la barbería.");
      return;
    }
    const controller = new AbortController();
    const preference = professional === "ANY" ? { type: "ANY" as const } : { type: "SPECIFIC" as const, staffMemberId: professional };
    const request = authority === "staff"
      ? api<{ business: { timezone: string }; days: { date: string; slots: Slot[] }[] }>("/v1/staff/availability/search", { method: "POST", signal: controller.signal, body: JSON.stringify({ serviceIds, professionalPreference: preference, fromDate: date, throughDate: date }) })
      : publicStore.availability(businessId, serviceIds, preference, date, controller.signal);
    void request.then(
      (response) => {
        if (controller.signal.aborted) return;
        setTimezone(response.business.timezone);
        setSlots(response.days.find((day) => day.date === date)?.slots ?? []);
      },
      (cause: unknown) => {
        if (controller.signal.aborted) return;
        if (cause instanceof ApiError && cause.code === "OUTSIDE_BOOKING_HORIZON") {
          const details = cause.details as { firstDate?: string; lastDate?: string } | undefined;
          if (details?.firstDate && details.lastDate) setBounds({ firstDate: details.firstDate, lastDate: details.lastDate });
          setInvalidDate(true);
          setError("Elegí una fecha dentro del período de reservas de la barbería.");
        } else setError(cause instanceof Error ? cause.message : "No pudimos cargar los horarios.");
      },
    );
    return () => controller.abort();
  }, [businessId, date, serviceIds, professional, retry, authority, bounds.firstDate, bounds.lastDate]);

  return <div className="booking-availability">
    <BookingCalendar today={today} lastDate={bounds.lastDate} date={date} onDate={onDate} />
    {!date && <p className="muted">Elegí una fecha para consultar los horarios.</p>}
    {date && !slots && !error && <p role="status">Buscando horarios…</p>}
    {error && <div className="notice error" role="alert">{error} {!invalidDate && <Button type="button" variant="ghost" onClick={() => setRetry((count) => count + 1)}>Reintentar</Button>}</div>}
    {slots?.length === 0 && <EmptyState title="Sin horarios disponibles" detail="Elegí otra fecha o probá con otro profesional." />}
    {authority === "public" && bounds.lastDate && (!date || date < bounds.lastDate) && !slots?.length && (
      <div className="booking-next-availability">
        {next?.kind === "result" ? <Button variant="secondary" onClick={() => onSlot(next.slot, next.timezone, next.date)}>
          Próximo horario: {new Intl.DateTimeFormat("es-AR", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${next.date}T12:00:00Z`))} · {localClock(next.slot.start, next.timezone)}
        </Button> : <Button variant="secondary" loading={next?.kind === "loading"} onClick={() => void findNext()}>Buscar próxima disponibilidad</Button>}
        {next?.kind === "empty" && <p role="status">No encontramos horarios dentro del período de reservas.</p>}
        {next?.kind === "error" && <p role="alert">No pudimos consultar los próximos horarios. Volvé a intentar.</p>}
      </div>
    )}
    {Boolean(slots?.length) && <div className="booking-slots" role="group" aria-label="Horarios disponibles">
      {slots?.map((slot) => <button key={slot.start} type="button" aria-pressed={draft.slot?.start === slot.start} onClick={() => onSlot(slot, timezone)}>
        <Clock3 size={15} aria-hidden="true" />{localClock(slot.start, timezone)}
      </button>)}
    </div>}
  </div>;
}

export function BookingCalendar({ today, firstDate, lastDate, date, onDate, allowPast = false }: { today: string; firstDate?: string; lastDate?: string; date: string; onDate: (date: string) => void; allowPast?: boolean }) {
  const [month, setMonth] = useState((date || today).slice(0, 7));
  useEffect(() => {
    if (date) setMonth(date.slice(0, 7));
  }, [date]);
  const [year, monthNumber] = month.split("-").map(Number);
  const start = new Date(Date.UTC(year!, monthNumber! - 1, 1));
  const padding = (start.getUTCDay() + 6) % 7;
  const dayCount = new Date(Date.UTC(year!, monthNumber!, 0)).getUTCDate();
  const monthLabel = new Intl.DateTimeFormat("es-AR", { month: "long", year: "numeric", timeZone: "UTC" }).format(start);
  const lowerBound = firstDate ?? (allowPast ? undefined : today);
  const dateDisabled = (value: string) => Boolean((lowerBound && value < lowerBound) || (lastDate && value > lastDate));
  const dayLabel = new Intl.DateTimeFormat("es-AR", { dateStyle: "full", timeZone: "UTC" });
  function shift(amount: number) {
    setMonth(new Date(Date.UTC(year!, monthNumber! - 1 + amount, 1)).toISOString().slice(0, 7));
  }
  return <div className="booking-calendar">
    <div className="booking-calendar-header">
      <button className="store-icon" type="button" aria-label="Mes anterior" disabled={Boolean(lowerBound && month <= lowerBound.slice(0, 7))} onClick={() => shift(-1)}><ChevronLeft size={18} /></button>
      <strong aria-live="polite">{monthLabel.charAt(0).toLocaleUpperCase("es-AR") + monthLabel.slice(1)}</strong>
      <button className="store-icon" type="button" aria-label="Mes siguiente" disabled={Boolean(lastDate && month >= lastDate.slice(0, 7))} onClick={() => shift(1)}><ChevronRight size={18} /></button>
    </div>
    <div className="booking-calendar-days" role="group" aria-label={`Fechas de ${monthLabel}`}>
      {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((day) => <span key={day} aria-hidden="true">{day}</span>)}
      {Array.from({ length: padding }, (_, index) => <i key={`pad-${index}`} aria-hidden="true" />)}
      {Array.from({ length: dayCount }, (_, index) => {
        const day = index + 1;
        const value = `${month}-${String(day).padStart(2, "0")}`;
        return <button key={value} type="button" aria-label={dayLabel.format(new Date(`${value}T12:00:00Z`))}
          aria-pressed={date === value} disabled={dateDisabled(value)} onClick={() => onDate(value)}>{day}</button>;
      })}
    </div>
    <details className="booking-calendar-jump">
      <summary>Ir a una fecha</summary>
      <Field label="Fecha" type="date" min={lowerBound} max={lastDate} value={date} onChange={(event) => {
        const value = event.target.value;
        if (!value || dateDisabled(value)) return;
        setMonth(value.slice(0, 7));
        onDate(value);
      }} />
    </details>
  </div>;
}
