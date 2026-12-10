"use client";

import Link from "next/link";
import { Bell, ChevronRight, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { Avatar, Badge, Button, SegmentedControl, useViewTransition } from "@youngkingz/ui";
import { ModalSurface } from "@youngkingz/ui/interaction";
import { api } from "@/lib/api/client";
import { StaffLogout } from "./AppShell";
import type { StaffAccess } from "./staff-navigation";
import "./staff-header.css";

type Notice = { label: string; detail: string; href: string };
type Person = { firstName: string; lastName: string | null };
type Business = { displayName: string; timezone: string };

/**
 * StaffHeader generalizado para todos los roles (Owner, Barber, Reception).
 * Muestra identidad de negocio centrada, rol, avatar, notificaciones y panel de cuenta.
 * Las secciones de avisos se activan según las capacidades de cada rol.
 */
export function StaffHeader({ access, panel, setPanel }: { access: StaffAccess; panel?: "account" | "notifications" | null; setPanel?: (p: "account" | "notifications" | null) => void }) {
  const [identity, setIdentity] = useState<{ person: Person; business: Business }>();
  const [identityError, setIdentityError] = useState(false);
  const [internalPanel, setInternalPanel] = useState<"account" | "notifications" | null>(null);
  const activePanel = panel !== undefined ? panel : internalPanel;
  const activeSetPanel = setPanel || setInternalPanel;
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
    if (activePanel !== "notifications" || !identity) return;
    let active = true;
    setNotices(null); setError("");
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: identity.business.timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    const capabilities = access.context.capabilities;
    void Promise.all([
      capabilities.includes("bookings.read") ? listAgenda({ fromDate: today, toDate: today, limit: 100 }) : null,
      capabilities.includes("attendance.read") ? listAttendances({ fromDate: today, toDate: today, limit: 100 }) : null,
      capabilities.includes("cash.open") || capabilities.includes("cash.close") ? financeApi.cashSessions() : null,
    ]).then(([agenda, attendances, sessions]) => {
      if (!active) return;
      const recorded = new Set(attendances?.items.map((item) => item.reservationId));
      const arrivals = agenda?.items.filter((item) => item.status === "CONFIRMED" && item.arrivedAt && !recorded.has(item.id)) ?? [];
      const next: Notice[] = [];
      if (arrivals.length) next.push({ label: `${arrivals.length} ${arrivals.length === 1 ? "cliente presente" : "clientes presentes"}`, detail: "Esperando atención", href: "/agenda" });
      const sessionItems = Array.isArray(sessions) ? sessions.items : (sessions as { items: { status: string }[] }).items;
      if (sessionItems && !sessionItems.some((session) => session.status === "OPEN")) next.push({ label: "Caja cerrada", detail: "Abrir caja para registrar efectivo", href: "/caja" });
      setNotices(next);
      setActivity((attendances?.items ?? []).map((item) => ({ label: item.contact.name ?? "Atención", detail: item.status === "COMPLETED" ? "Atención realizada" : "Atención registrada", href: `/attendance?atencion=${item.id}` })));
    }, () => { if (active) { setNotices([]); setError("No pudimos consultar todos los avisos. No se muestra un contador incompleto."); } });
    return () => { active = false; };
  }, [activePanel, identity, revision, access.context.capabilities]);

  const name = identity?.person.firstName ?? (identityError ? "Mi cuenta" : "…");
  const initials = identity ? `${identity.person.firstName[0] ?? ""}${identity.person.lastName?.[0] ?? ""}` : "";
  const roleLabel = access.context.role === "OWNER" ? "Dueño" : access.context.role === "RECEPTIONIST" ? "Recepción" : access.context.role === "BARBER" ? "Barbero" : "Equipo";
  const roleSub = access.context.role === "OWNER" ? "Dueño del negocio" : access.context.role === "RECEPTIONIST" ? "Recepción y caja" : access.context.role === "BARBER" ? "Atención profesional" : "Experiencia cliente";

  return (
    <>
      <header className="staff-header">
        <button type="button" className="staff-profile" aria-label={`Abrir perfil de ${name}`} aria-haspopup="dialog" onClick={() => activeSetPanel("account")}>
          <Avatar label={`Perfil de ${name}`} initials={initials} size="sm" /><span><strong>{name}</strong><small>{roleLabel}</small></span>
        </button>
        <div className="staff-business"><strong>{identity?.business.displayName ?? ""}</strong><small>{roleSub}</small></div>
        <button type="button" className="store-icon" aria-label="Abrir avisos y actividad" aria-haspopup="dialog" onClick={() => activeSetPanel("notifications")}><Bell size={21} />{notices && notices.length > 0 ? <Badge variant="warning">{notices.length}</Badge> : null}</button>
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
                {notices === null ? <p role="status">Consultando la jornada…</p> : error ? <p role="alert">{error}<Button variant="ghost" onClick={() => setRevision((value) => value + 1)}>Reintentar</Button></p> : null}
                {(["attention", "activity"] as const).map((view) => (
                  <div key={view} role="tabpanel" id={`${panelId}-${view}`} aria-labelledby={`${panelId}-${view}-tab`} hidden={perspective !== view} tabIndex={0}>
                    {notices !== null && !error && (
                      <nav aria-label={view === "attention" ? "Pendientes de la jornada" : "Actividad de la jornada"}>
                        {(view === "attention" ? notices : activity).map((notice, index) => (
                          <Link key={`${notice.href}-${index}`} href={notice.href} onClick={() => activeSetPanel(null)}>
                            <span><strong>{notice.label}</strong><small>{notice.detail}</small></span><ChevronRight size={18} />
                          </Link>
                        ))}
                        {(view === "attention" ? notices : activity).length === 0 && <p className="muted">{view === "attention" ? "Sin pendientes en las fuentes consultadas." : "Sin atenciones registradas hoy."}</p>}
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

function listAgenda(args: { fromDate: string; toDate: string; limit: number }) {
  return api<{ items: Array<{ id: string; status: string; arrivedAt: string | null; contact: { name: string } }> }>("/v1/bookings/agenda", { body: JSON.stringify(args), method: "POST" }).catch(() => ({ items: [] }));
}

function listAttendances(args: { fromDate: string; toDate: string; limit: number }) {
  return api<{ items: Array<{ id: string; status: string; reservationId: string; contact: { name: string } }> }>("/v1/attendances", { body: JSON.stringify(args), method: "POST" }).catch(() => ({ items: [] }));
}

const financeApi = {
  cashSessions: () => api<{ items: Array<{ status: string }> }>("/v1/cash/sessions").catch(() => ({ items: [] })),
};
