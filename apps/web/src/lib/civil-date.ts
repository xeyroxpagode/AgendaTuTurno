/**
 * Contratos de fecha separados · REV-S04.04
 *
 * Toda fecha es una FECHA CIVIL "YYYY-MM-DD" del timezone del negocio:
 * nunca se construye un Date local con medianoche (evita DST y rollover).
 *
 * - StaffCivilDate: día de trabajo del equipo; puede consultar cualquier día
 *   dentro del negocio, incluso fuera de la ventana pública.
 * - ClientBookingWindow: ventana reservable del Client (inclusive) que
 *   publica el catálogo; fuera de ella no se reserva (H03 revalida en server).
 * - ReportingPeriod: período financiero con `to` EXCLUSIVO.
 */

export type CivilDate = string;
export type StaffCivilDate = CivilDate;
export type ClientBookingWindow = { firstDate: CivilDate; lastDate: CivilDate };
export type ReportingPeriod = { from: CivilDate; to: CivilDate };

const pattern = /^\d{4}-\d{2}-\d{2}$/;

/** Hoy como fecha civil del timezone indicado (nunca la medianoche del browser). */
export function todayIn(timeZone: string): CivilDate {
  try {
    return new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone }).format(new Date());
  } catch {
    return new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  }
}

/** Fecha válida y canónica: formato exacto y roundtrip calendario. */
export function isCivilDate(value: unknown): value is CivilDate {
  if (typeof value !== "string" || !pattern.test(value)) return false;
  const civil = new Date(`${value}T12:00:00Z`);
  return Number.isFinite(civil.getTime()) && civil.toISOString().slice(0, 10) === value;
}

/** Orden lexicográfico == orden cronológico para ISO civil. */
export function compareCivilDates(left: CivilDate, right: CivilDate): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

/** Aritmética puramente civil (UTC mediodía), inmune a DST/medianoche. */
export function shiftCivilDate(date: CivilDate, offset: number): CivilDate {
  if (!isCivilDate(date)) return date;
  const civil = new Date(`${date}T12:00:00Z`);
  civil.setUTCDate(civil.getUTCDate() + offset);
  return civil.toISOString().slice(0, 10);
}

export function isWithinInclusive(date: CivilDate, start: CivilDate, end: CivilDate): boolean {
  return compareCivilDates(date, start) >= 0 && compareCivilDates(date, end) <= 0;
}

/** El Client sólo reserva dentro de la ventana publicada. */
export function isWithinBookingWindow(date: CivilDate, window: ClientBookingWindow | null | undefined): boolean {
  return Boolean(window) && isWithinInclusive(date, window!.firstDate, window!.lastDate);
}

/** Período financiero: `to` es exclusivo (mismo criterio que la API). */
export function reportingPeriod(from: CivilDate, to: CivilDate): ReportingPeriod {
  if (!isCivilDate(from) || !isCivilDate(to)) throw new Error("ReportingPeriod requires civil dates");
  if (compareCivilDates(from, to) > 0) throw new Error("ReportingPeriod requires from <= to");
  return { from, to };
}

export function isWithinReportingPeriod(date: CivilDate, period: ReportingPeriod): boolean {
  return compareCivilDates(date, period.from) >= 0 && compareCivilDates(date, period.to) < 0;
}

/**
 * TP34 · REV-O01.01 · Períodos civiles canónicos (mitad abierta [from, to)):
 *  · TODAY: el día civil.
 *  · WEEK: semana calendario LUNES→domingo, en fecha civil del negocio.
 *  · MONTH: mes calendario completo.
 * La UI y la API reciben exactamente las mismas fechas; `today` debe venir
 * del timezone del negocio (todayIn), nunca de la medianoche del browser.
 */
export type PeriodPreset = "TODAY" | "WEEK" | "MONTH";
export function civilPeriod(preset: PeriodPreset, today: CivilDate): ReportingPeriod {
  if (!isCivilDate(today)) throw new Error("civilPeriod requires a civil date");
  if (preset === "TODAY") return { from: today, to: shiftCivilDate(today, 1) };
  if (preset === "WEEK") {
    const weekday = new Date(`${today}T12:00:00Z`).getUTCDay(); // 0 = domingo
    const from = shiftCivilDate(today, -((weekday + 6) % 7));
    return { from, to: shiftCivilDate(from, 7) };
  }
  const [year, month] = today.split("-").map(Number) as [number, number];
  const from = `${year}-${String(month).padStart(2, "0")}-01`;
  const to = month === 12 ? `${year + 1}-01-01` : `${year}-${String(month + 1).padStart(2, "0")}-01`;
  return { from, to };
}
