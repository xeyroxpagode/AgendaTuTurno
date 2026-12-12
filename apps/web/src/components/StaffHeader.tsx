"use client";

import Link from "next/link";
import { Bell, ChevronRight, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { Avatar, Badge, Button, SegmentedControl, useViewTransition } from "@youngkingz/ui";
import { ModalSurface } from "@youngkingz/ui/interaction";
import { api } from "@/lib/api/client";
import { StaffLogout } from "./AppShell";
import type { StaffAccess } from "./staff-navigation";
import { listAgenda } from "@/features/agenda/api";
import { listAttendances } from "@/features/attendance/api";
import { financeApi } from "@/features/finance/api";
import "./staff-header.css";

type Notice = { label: string; detail: string; href: string };
type Person = { firstName: string; lastName: string | null };
type Business = { displayName: string; timezone: string };

async function arrivedReservations(date: string) {
  const arrived = [];
  let cursor: string | null = null;
  do {
    const page = await listAgenda({ fromDate: date, toDate: date, status: "CONFIRMED", limit: 100, cursor: cursor ?? undefined });
    arrived.push(...page.items.filter((item) => item.arrivedAt && !item.attendanceId));
    cursor = page.nextCursor;
  } while (cursor);
  return arrived;
}

/**
 * StaffHeader generalizado para todos los roles (Owner, Barber, Reception).
 * Muestra identidad de negocio centrada, rol, avatar, notificaciones y panel de cuenta.
 * Las secciones de avisos se activan según las capacidades de cada rol.
 */
export function StaffHeader({ access }: { access: StaffAccess }) {
  const [identity, setIdentity] = useState<{ person: Person; business: Business }>();
  const [identityError, setIdentityError] = useState(false);
  const [activePanel, activeSetPanel] = useState<"account" | "notifications" | null>(null);
  const [perspective, setPerspective] = useState("attention");
  const [notices, setNotices] = useState<Notice[] | null>(null);
  const [activity, setActivity] = useState<Notice[]>([]);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const panelId = useId();
  const panels = useRef<HTMLDivElement>(null);
  useViewTransition(panels, perspective, ["attention", "activity"]);
  const has = (capability: string) => access.context.capabilities.includes(capability);

  useEffect(() => {
    const controller = new AbortController();
    void Promise.all([
      api<Person>("/v1/iam/me", { signal: controller.signal }),
      api<Business>("/v1/businesses/current", { signal: controller.signal }),
    ]).then(
      ([person, business]) => { if (!controller.signal.aborted) setIdentity({ person, business }); },
      () => { if (!controller.signal.aborted) setIdentityError(true); },
    );
    return () => controller.abort();
  }, [access.context.businessId, access.context.roleAssignmentId]);

  useEffect(() => {
    if (!identity) return;
    let active = true;
    setNotices(null); setError("");
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: identity.business.timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    const capabilities = access.context.capabilities;

    const agendaPromise = (capabilities.includes("bookings.read") || capabilities.includes("bookings.self.read"))
      ? arrivedReservations(today)
      : Promise.resolve(null);
    const attendancesPromise = capabilities.includes("attendance.read")
      ? listAttendances({ fromDate: today, toDate: today, limit: 20 })
      : Promise.resolve(null);
    const cashPromise = capabilities.includes("cash.open") || capabilities.includes("cash.close")
      ? financeApi.cashSessions({ status: "OPEN", limit: 1 })
      : Promise.resolve(null);

    void Promise.allSettled([agendaPromise, attendancesPromise, cashPromise])
      .then(([agendaResult, attendanceResult, cashResult]) => {
        if (!active) return;
        const agenda = agendaResult.status === "fulfilled" ? agendaResult.value : null;
        const attendances = attendanceResult.status === "fulfilled" ? attendanceResult.value : null;
        const sessions = cashResult.status === "fulfilled" ? cashResult.value : null;
        const next: Notice[] = [];
        if (agenda?.length) next.push({ label: `${agenda.length} ${agenda.length === 1 ? "cliente presente" : "clientes presentes"}`, detail: "Revisá los turnos con llegada registrada", href: "/agenda" });
        if (sessions?.length === 0) next.push({ label: "Caja cerrada", detail: "Abrir caja para registrar efectivo", href: "/caja" });
        setNotices(next);
        setActivity((attendances?.items ?? []).map((item) => ({ label: item.contact.name ?? "Atención", detail: item.status === "COMPLETED" ? "Atención realizada" : "Atención registrada", href: `/attendance?atencion=${item.id}` })));
        if ([agendaResult, attendanceResult, cashResult].some((result) => result.status === "rejected")) {
          setError("Algunas fuentes de la jornada no respondieron.");
        }
      });
    return () => { active = false; };
  }, [identity, revision, access.context.capabilities]);

  const name = identity?.person.firstName ?? (identityError ? "Mi cuenta" : "…");
  const initials = identity ? `${identity.person.firstName[0] ?? ""}${identity.person.lastName?.[0] ?? ""}` : "";
  const roleLabel = access.context.role === "OWNER" ? "Dueño" : access.context.role === "RECEPTIONIST" ? "Recepción" : access.context.role === "BARBER" ? "Barbero" : "Equipo";
  return (
    <>
      <header className="staff-header">
        <button type="button" className="staff-profile" aria-haspopup="dialog" onClick={() => activeSetPanel("account")}>
          <span aria-hidden="true"><Avatar label={`Perfil de ${name}`} initials={initials} size="sm" /></span>
          <span><span className="sr-only">Abrir perfil de </span><strong>{name}</strong><small>{roleLabel}</small></span>
        </button>
        <div className="staff-business"><strong>{identity?.business.displayName ?? ""}</strong></div>
        <button type="button" className="store-icon" aria-label={`Abrir avisos y actividad${!error && notices?.length ? `, ${notices.length} avisos` : ""}`} aria-haspopup="dialog"
          onClick={() => { activeSetPanel("notifications"); setRevision((value) => value + 1); }}>
          <Bell size={21} aria-hidden="true" />
          {!error && notices && notices.length > 0 ? <Badge variant="warning">{notices.length}</Badge> : null}
        </button>
      </header>
      {activePanel && (
        <ModalSurface className="staff-header-panel yk-sheet" labelId="staff-header-panel-title" initialFocus="#staff-header-panel-title" onDismiss={() => activeSetPanel(null)}>
          <header><h2 id="staff-header-panel-title" tabIndex={-1}>{activePanel === "account" ? name : "Avisos y actividad"}</h2><button type="button" className="store-icon" aria-label="Cerrar panel" onClick={() => activeSetPanel(null)}><X size={20} /></button></header>
          {activePanel === "account" ? (
            <nav aria-label="Cuenta"><Link href="/account" onClick={() => activeSetPanel(null)}>Mi cuenta<ChevronRight size={18} /></Link>
              {has("schedules.self.read") && <Link href="/account/schedule" onClick={() => activeSetPanel(null)}>Mi horario<ChevronRight size={18} /></Link>}
              {has("staff-services.self.read") && <Link href="/account/services" onClick={() => activeSetPanel(null)}>Mis servicios<ChevronRight size={18} /></Link>}
              {has("absence.read") && <Link href="/absences" onClick={() => activeSetPanel(null)}>Ausencias<ChevronRight size={18} /></Link>}
              {access.contextCount > 1 && <Link href="/context" onClick={() => activeSetPanel(null)}>Cambiar función<ChevronRight size={18} /></Link>}
              <StaffLogout />
            </nav>
          ) : (
            <>
              <SegmentedControl mode="tabs" label="Avisos y actividad" value={perspective} onValueChange={setPerspective} options={[{ value: "attention", label: "Requiere atención", panelId: `${panelId}-attention` }, { value: "activity", label: "Actividad", panelId: `${panelId}-activity` }]} />
              <div ref={panels}>
                {identityError ? <p role="alert">No pudimos consultar el negocio activo.</p> : notices === null ? <p role="status">Consultando la jornada…</p> : error ? <p role="alert">{error}<Button variant="ghost" onClick={() => setRevision((value) => value + 1)}>Reintentar</Button></p> : null}
                {(["attention", "activity"] as const).map((view) => (
                  <div key={view} role="tabpanel" id={`${panelId}-${view}`} aria-labelledby={`${panelId}-${view}-tab`} hidden={perspective !== view} tabIndex={0}>
                    {notices !== null && (
                      <nav aria-label={view === "attention" ? "Pendientes de la jornada" : "Actividad de la jornada"}>
                        {(view === "attention" ? notices : activity).map((notice, index) => (
                          <Link key={`${notice.href}-${index}`} href={notice.href} onClick={() => activeSetPanel(null)}>
                            <span><strong>{notice.label}</strong><small>{notice.detail}</small></span><ChevronRight size={18} />
                          </Link>
                        ))}
                        {!error && (view === "attention" ? notices : activity).length === 0 && <p className="muted">{view === "attention" ? "Sin pendientes en las fuentes consultadas." : "Sin atenciones registradas hoy."}</p>}
                      </nav>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </ModalSurface>
      )}
    </>
  );
}
