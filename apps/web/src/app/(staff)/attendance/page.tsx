import { AttendanceWorkspace } from "@/features/attendance/AttendanceWorkspace";
import { Suspense } from "react";

export default function AttendancePage() {
  return <Suspense fallback={<p role="status">Abriendo atenciones…</p>}><AttendanceWorkspace /></Suspense>;
}
