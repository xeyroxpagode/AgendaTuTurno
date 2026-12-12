import type { AgendaItem } from "./api";

export function reservationGroup(item: AgendaItem) {
  if (item.status !== "CONFIRMED") return "finished";
  if (item.attendanceStatus === "IN_PROGRESS") return "present";
  if (item.attendanceId) return "finished";
  if (!item.arrivedAt) return "upcoming";
  return item.attendanceKnown ? "present" : "unknown";
}

export function reservationState(item: Pick<AgendaItem, "status" | "arrivedAt" | "attendanceStatus">) {
  if (item.status === "CANCELLED") return { label: "Cancelada", tone: "danger" } as const;
  if (item.status === "NO_SHOW") return { label: "No se presentó", tone: "warning" } as const;

  switch (item.attendanceStatus) {
    case "COMPLETED": return { label: "Atendida", tone: "positive" } as const;
    case "PARTIAL": return { label: "Atención parcial", tone: "warning" } as const;
    case "INTERRUPTED": return { label: "Interrumpida", tone: "warning" } as const;
    case "IN_PROGRESS": return { label: "En atención", tone: "neutral" } as const;
  }

  if (item.arrivedAt) return { label: "Presente", tone: "positive" } as const;
  if (item.status === "CONFIRMED") return { label: "Confirmada", tone: "neutral" } as const;
  return { label: "En revisión", tone: "neutral" } as const;
}
