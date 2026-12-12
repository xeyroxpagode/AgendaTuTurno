"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import { EmptyState, ErrorState, LoadingState } from "@youngkingz/ui";
import { weekdays, type StaffWeeklySchedule } from "@youngkingz/contracts/schedules";
import { PersonalWorkspaceHeader } from "@/features/account/PersonalWorkspaceHeader";
import { useStaffAccess } from "@/components/AppShell";
import { getMySchedule } from "./api";
import "./my-schedule.css";

const weekdayNames = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

export function MyScheduleWorkspace() {
  const canReadAbsence = useStaffAccess()?.context.capabilities.includes("absence.read");
  const [schedule, setSchedule] = useState<StaffWeeklySchedule>();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    getMySchedule(controller.signal).then((data) => {
      if (!controller.signal.aborted) setSchedule(data);
    }).catch(() => {
      if (!controller.signal.aborted) setLoadError("No pudimos cargar tu horario.");
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [attempt]);

  return <section className="content account-content personal-workspace my-schedule">
    <PersonalWorkspaceHeader title="Mi horario">
      {schedule && <p>Horario habitual · {schedule.timezone}</p>}
    </PersonalWorkspaceHeader>
    {loading ? <LoadingState label="Cargando tu horario…" /> : loadError ? <ErrorState title="Error de horario" message={loadError} onRetry={() => {
      setLoading(true);
      setLoadError("");
      setAttempt((value) => value + 1);
    }} /> : schedule?.hasSchedule ? <ol className="personal-workspace-stack my-schedule-days" aria-label="Horario semanal">
      {weekdays.map((day, index) => <li key={day} className="personal-workspace-row my-schedule-day">
        <strong>{weekdayNames[index]}</strong>
        {schedule.week[day].length ? <div><ul aria-label="Bloques de trabajo">{schedule.week[day].map(({ start, end }) =>
          <li key={start}>{start}–{end}</li>)}</ul>
          {schedule.week[day].slice(1).map(({ start }, gap) => {
            const previous = schedule.week[day][gap];
            return previous && previous.end !== start ? <small key={start}>Descanso {previous.end}–{start}</small> : null;
          })}
        </div> : <span className="muted">No trabaja</span>}
      </li>)}
    </ol> : <EmptyState title="Sin horario configurado" detail="El negocio administra tu horario semanal." />}
    {canReadAbsence && <Link className="personal-workspace-link button ghost" href="/absences?origen=horario">
      Ver ausencias y cambios<ChevronRight size={18} aria-hidden="true" />
    </Link>}
  </section>;
}
