"use client";

import { Suspense, useId, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ErrorState, LoadingState, SegmentedControl, useViewTransition } from "@youngkingz/ui";
import { useStaffAccess } from "@/components/AppShell";
import { AgendaWorkspace } from "../agenda/AgendaWorkspace";
import { ScheduleTeamWorkspace } from "../schedules/ScheduleTeamWorkspace";
import { TeamWorkspace } from "./TeamWorkspace";

const views = [
  { value: "agenda", label: "Agenda" },
  { value: "personal", label: "Personal" },
];
const viewOrder = views.map(({ value }) => value);

export function TeamLanding() {
  return <Suspense fallback={<LoadingState label="Cargando equipo…" />}><TeamSurface /></Suspense>;
}

function TeamSurface() {
  const context = useStaffAccess()?.context;
  const params = useSearchParams();
  const tabId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const canList = context?.capabilities.includes("iam.staff.list");
  const canAgenda = context?.capabilities.some((capability) => capability === "bookings.read" || capability === "bookings.self.read");
  const view = canAgenda && params.get("vista") === "agenda" ? "agenda" : "personal";
  const [visitedPersonal, setVisitedPersonal] = useState(view === "personal");
  useViewTransition(panel, view, viewOrder);

  function selectView(next: string) {
    if (next === view) return;
    if (next === "personal") setVisitedPersonal(true);
    const query = new URLSearchParams(window.location.search);
    query.set("vista", next);
    window.history.pushState(null, "", `/team?${query}`);
  }

  if (!context) return <LoadingState label="Cargando equipo…" />;
  if (!canList) return context.capabilities.includes("schedules.read")
    ? <ScheduleTeamWorkspace />
    : <ErrorState title="Equipo no disponible" message="Tu función no permite consultar el equipo." />;
  if (!canAgenda) return <TeamWorkspace />;

  return <section className="c02-team-landing" aria-label="Equipo">
    <header className="content team-surface-header">
      <h1 className="page-title">Equipo</h1>
      <SegmentedControl mode="tabs" label="Vistas de equipo" value={view} onValueChange={selectView}
        options={views.map((option) => ({ ...option, panelId: `${tabId}-${option.value}` }))} />
    </header>
    <div ref={panel} className="team-surface-panels">
      <div role="tabpanel" id={`${tabId}-agenda`} aria-labelledby={`${tabId}-agenda-tab`} hidden={view !== "agenda"}>
        {view === "agenda" && <AgendaWorkspace />}
      </div>
      <div role="tabpanel" id={`${tabId}-personal`} aria-labelledby={`${tabId}-personal-tab`} hidden={view !== "personal"}>
        {(view === "personal" || visitedPersonal) && <TeamWorkspace embedded />}
      </div>
    </div>
  </section>;
}
