import { describe, expect, it } from "vitest";
import {
  civilPeriod, compareCivilDates, isCivilDate, isWithinBookingWindow, isWithinInclusive,
  isWithinReportingPeriod, reportingPeriod, shiftCivilDate, todayIn,
} from "../../../apps/web/src/lib/civil-date";

describe("contratos de fecha separados (REV-S04.04)", () => {
  it("sólo acepta fechas civiles canónicas", () => {
    expect(isCivilDate("2026-12-12")).toBe(true);
    expect(isCivilDate("2026-02-30")).toBe(false);
    expect(isCivilDate("2026-2-1")).toBe(false);
    expect(isCivilDate("12/12/2026")).toBe(false);
    expect(isCivilDate(20261212)).toBe(false);
  });

  it("aritmética civil cruza medianoche, mes y año sin corrimiento", () => {
    expect(shiftCivilDate("2026-12-31", 1)).toBe("2027-01-01");
    expect(shiftCivilDate("2026-01-01", -1)).toBe("2025-12-31");
    expect(shiftCivilDate("2028-02-28", 1)).toBe("2028-02-29");
    expect(shiftCivilDate("2026-10-17", 1)).toBe("2026-10-18");
    expect(shiftCivilDate("no-fecha", 1)).toBe("no-fecha");
  });

  it("booking window es inclusiva: fuera de ella el Client no reserva", () => {
    const window = { firstDate: "2026-12-12", lastDate: "2027-01-10" };
    expect(isWithinBookingWindow("2026-12-11", window)).toBe(false);
    expect(isWithinBookingWindow("2026-12-12", window)).toBe(true);
    expect(isWithinBookingWindow("2027-01-10", window)).toBe(true);
    expect(isWithinBookingWindow("2027-01-11", window)).toBe(false);
    expect(isWithinBookingWindow("2026-12-12", null)).toBe(false);
  });

  it("período financiero con `to` EXCLUSIVO", () => {
    const period = reportingPeriod("2026-12-01", "2026-12-12");
    expect(isWithinReportingPeriod("2026-12-01", period)).toBe(true);
    expect(isWithinReportingPeriod("2026-12-11", period)).toBe(true);
    expect(isWithinReportingPeriod("2026-12-12", period)).toBe(false);
    expect(isWithinReportingPeriod("2026-11-30", period)).toBe(false);
    expect(() => reportingPeriod("2026-12-12", "2026-12-01")).toThrow();
  });

  it("Staff puede elegir un día fuera de la ventana Client (contratos separados)", () => {
    const staffDay = "2027-03-01";
    const clientWindow = { firstDate: "2026-12-12", lastDate: "2027-01-10" };
    expect(isWithinBookingWindow(staffDay, clientWindow)).toBe(false);
    expect(isWithinInclusive(staffDay, "2026-01-01", "2027-12-31")).toBe(true);
  });

  it("todayIn usa el timezone indicado", () => {
    expect(isCivilDate(todayIn("America/Argentina/Buenos_Aires"))).toBe(true);
    expect(isCivilDate(todayIn("Not/AZone"))).toBe(true); // fallback local, nunca rompe
  });

  it("orden lexicográfico == cronológico", () => {
    expect(compareCivilDates("2026-12-11", "2026-12-12")).toBe(-1);
    expect(compareCivilDates("2026-12-12", "2026-12-12")).toBe(0);
    expect(compareCivilDates("2027-01-01", "2026-12-12")).toBe(1);
  });

  it("períodos Hoy/Semana/Mes: lunes a domingo, mes calendario y medianoche", () => {
    // Hoy: mitad abierta de un día.
    expect(civilPeriod("TODAY", "2026-12-12")).toEqual({ from: "2026-12-12", to: "2026-12-13" });
    // Semana: sábado 12 → lunes 7 .. lunes 14.
    expect(civilPeriod("WEEK", "2026-12-12")).toEqual({ from: "2026-12-07", to: "2026-12-14" });
    // Domingo pertenece a la semana que empezó el lunes anterior.
    expect(civilPeriod("WEEK", "2026-12-13")).toEqual({ from: "2026-12-07", to: "2026-12-14" });
    // Lunes es límite exacto.
    expect(civilPeriod("WEEK", "2026-12-14")).toEqual({ from: "2026-12-14", to: "2026-12-21" });
    // Semana que cruza de año.
    expect(civilPeriod("WEEK", "2027-01-01")).toEqual({ from: "2026-12-28", to: "2027-01-04" });
    // Mes: completo y corto, con cambio de año.
    expect(civilPeriod("MONTH", "2026-12-12")).toEqual({ from: "2026-12-01", to: "2027-01-01" });
    expect(civilPeriod("MONTH", "2026-02-10")).toEqual({ from: "2026-02-01", to: "2026-03-01" });
    expect(civilPeriod("MONTH", "2028-02-29")).toEqual({ from: "2028-02-01", to: "2028-03-01" });
    expect(() => civilPeriod("WEEK", "2026-13-01")).toThrow();
  });
});
