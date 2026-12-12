"use client";

import { useStaffAccess } from "@/components/AppShell";
import { BarberHistory } from "@/features/attendance/BarberHistory";
import { HistoryWorkspace } from "./HistoryWorkspace";

export function StaffHistory() {
  return useStaffAccess()?.context.role === "BARBER" ? <BarberHistory /> : <HistoryWorkspace />;
}
