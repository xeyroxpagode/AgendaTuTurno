"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { SegmentedControl } from "@youngkingz/ui";
import { api } from "@/lib/api/client";
import { TeamWorkspace } from "./TeamWorkspace";
import { ScheduleTeamWorkspace } from "../schedules/ScheduleTeamWorkspace";
import { AgendaWorkspace } from "../agenda/AgendaWorkspace";

type View = "ADMIN" | "OPERATIONAL" | "AGENDA" | "PERSONAL";

export function TeamLanding() {
  const [view, setView] = useState<View>();
  const router = useRouter();
  useEffect(() => {
    api<{ capabilities: string[] }>("/v1/iam/context")
      .then((context) => {
        if (context.capabilities.includes("iam.staff.list")) setView("PERSONAL");
        else if (context.capabilities.includes("schedules.read")) setView("OPERATIONAL");
        else router.replace("/account");
      })
      .catch(() => router.replace("/account"));
  }, [router]);
  if (view === "PERSONAL" || view === "ADMIN" || view === "AGENDA") return <section className="c02-team-landing">
    <SegmentedControl label="Contexto de Equipo" value={view === "AGENDA" ? "AGENDA" : "PERSONAL"}
      onValueChange={(next) => setView(next as View)}
      options={[{ value: "AGENDA", label: "Agenda" }, { value: "PERSONAL", label: "Personal" }]} />
    {view === "AGENDA" ? <AgendaWorkspace /> : <TeamWorkspace />}
  </section>;
  if (view === "OPERATIONAL") return <ScheduleTeamWorkspace />;
  return <div className="content"><div className="skeleton" role="status" aria-label="Verificando acceso a Equipo" /></div>;
}
