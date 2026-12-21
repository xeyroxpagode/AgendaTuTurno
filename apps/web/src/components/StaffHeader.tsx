"use client";

import { internalPath } from "@/lib/commercial-routes";
import Link from "next/link";
import { Bell, ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Avatar, Badge, Button, SegmentedControl, useViewTransition } from "@youngkingz/ui";
import { ModalSurface } from "@youngkingz/ui/interaction";
import { api } from "@/lib/api/client";
import { StaffLogout } from "./AppShell";
import type { StaffAccess } from "./staff-navigation";
import { listAgenda } from "@/features/agenda/api";
import { listAttendances } from "@/features/attendance/api";
import { financeApi } from "@/features/finance/api";
import { pendingCheckoutAttempts } from "@/features/finance/useDurableOperation";
import { loadInventory } from "@/features/inventory/api";
import "./staff-header.css";

/**
 * REV-S08.01–05 · Aviso derivado de una fuente de dominio real.
 * `id` semántico (tipo+recurso+incidente) deduplica el badge; nunca hay
 * notificaciones inventadas ni tablas nuevas por estética.
 */
type Notice = { id: string; label: string; detail: string; href: string };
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
 * REV-S01.01/02 · Raíz: avatar+nombre+rol, negocio centrado y campana.
 * Detalle: regreso visible a la raíz sin repetir la identidad completa.
 * Las secciones de avisos se activan según las capacidades de cada rol.
 */
export function StaffHeader({ access, variant = "root", rootHref, rootLabel }: {
  access: StaffAccess; variant?: "root" | "detail"; rootHref?: string; rootLabel?: string;
}) {
  const pathname = internalPath(usePathname());
  const [identity, setIdentity] = useState<{ person: Person; business: Business }>();
  const [identityError, setIdentityError] = useState(false);
  const [activePanel, activeSetPanel] = useState<"account" | "notifications" | null>(null);
  const [perspective, setPerspective] = useState("attention");
  const [notices, setNotices] = useState<Notice[] | null>(null);
  const [activity, setActivity] = useState<Notice[] | null>(null);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const panelId = useId();
  const panels = useRef<HTMLDivElement>(null);
  useViewTransition(panels, perspective, ["attention", "activity"]);
  const has = (capability: string) => access.context.capabilities.includes(capability);
  const capabilitiesKey = access.context.capabilities.join("|");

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

  // REV-S08.01–04 · Pendientes accionables derivados de fuentes reales,
  // deduplicados por id semántico; un error de fuente NO es cero.
  useEffect(() => {
    if (!identity) return;
    const controller = new AbortController();
    const { signal } = controller;
    setNotices(null); setError("");
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: identity.business.timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    const capabilities = access.context.capabilities;

    const sources: Array<() => Promise<Notice[]>> = [];
    if (capabilities.includes("bookings.read") || capabilities.includes("bookings.self.read")) {
      sources.push(async () => {
        const arrived = await arrivedReservations(today);
        return arrived.map((item) => ({ id: `BOOKING_ARRIVED:${item.id}`, label: "Cliente presente", detail: `${item.customerName ?? "Turno"} · llegada registrada`, href: "/agenda" }));
      });
    }
    if (capabilities.includes("cash.open") || capabilities.includes("cash.close")) {
      sources.push(async () => {
        const sessions = await financeApi.cashSessions({ status: "OPEN", limit: 1 });
        return sessions.length === 0 ? [{ id: "CASH_CLOSED", label: "Caja cerrada", detail: "Abrir caja para registrar efectivo", href: "/caja" }] : [];
      });
    }
    // En la propia superficie de inventario el workspace muestra ese estado:
    // no se repite la lectura ni se duplica el aviso.
    if (capabilities.includes("inventory.read") && !pathname.startsWith("/inventario") && !pathname.startsWith("/insumos")) {
      sources.push(async () => {
        const snapshot = await loadInventory(true);
        const deficit = snapshot.items.filter((item) => item.shortage > 0);
        return deficit.length ? [{
          id: `STOCK_SHORTAGE:${deficit.map((item) => item.sku).sort().join(",")}`,
          label: `${deficit.length} artículo${deficit.length === 1 ? "" : "s"} con stock en déficit`,
          detail: "Revisá el inventario antes de vender",
          href: "/inventario",
        }] : [];
      });
    }
    if (capabilities.includes("cash.open") || capabilities.includes("checkout.create")) {
      try {
        const pending = pendingCheckoutAttempts(`${access.context.businessId}:${access.context.roleAssignmentId}`);
        if (pending.length) sources.push(async () => [{
          id: `CHECKOUT_PENDING:${pending.map((attempt) => attempt.id).sort().join(",")}`,
          label: "Cobro pendiente de confirmación",
          detail: "Resolvé el intento original antes de reintentar",
          href: "/caja",
        }]);
      } catch { /* storage no disponible: sin aviso, no se degrada a cero */ }
    }

    void Promise.allSettled(sources.map((load) => load())).then((results) => {
      if (signal.aborted) return;
      const deduped = new Map<string, Notice>();
      for (const result of results) if (result.status === "fulfilled") for (const notice of result.value) deduped.set(notice.id, notice);
      setNotices([...deduped.values()]);
      setError(results.some((result) => result.status === "rejected") ? "Algunas fuentes de la jornada no respondieron." : "");
    });
    return () => controller.abort();
  }, [identity, revision, access.context.businessId, access.context.roleAssignmentId, capabilitiesKey]);

  // REV-S08.01 · Actividad se consulta sólo al abrir su pestaña (hechos registrados).
  useEffect(() => {
    if (!identity || perspective !== "activity" || activity !== null) return;
    if (!access.context.capabilities.includes("attendance.read")) { setActivity([]); return; }
    const controller = new AbortController();
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: identity.business.timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    listAttendances({ fromDate: today, toDate: today, limit: 20 }).then(
      (page) => { if (!controller.signal.aborted) setActivity(page.items.map((item) => ({ id: `ATTENDANCE:${item.id}`, label: item.contact.name ?? "Atención", detail: item.status === "COMPLETED" ? "Atención realizada" : "Atención registrada", href: `/attendance?atencion=${item.id}` }))); },
      () => { if (!controller.signal.aborted) setError("No pudimos cargar la actividad de hoy."); },
    );
    return () => controller.abort();
  }, [identity, perspective, activity, capabilitiesKey]);

  const name = identity?.person.firstName ?? (identityError ? "Mi cuenta" : "…");
  const initials = identity ? `${identity.person.firstName[0] ?? ""}${identity.person.lastName?.[0] ?? ""}` : "…";
  const roleLabel = access.context.role === "OWNER" ? "Dueño" : access.context.role === "RECEPTIONIST" ? "Recepción" : access.context.role === "BARBER" ? "Barbero" : "Equipo";
  const businessName = identity?.business.displayName ?? (identityError ? "Negocio activo" : "");
  return (
    <>
      <header className="staff-header" data-variant={variant}>
        {variant === "detail"
          ? <Link href={rootHref ?? "/inicio-equipo"} className="staff-back" aria-label={`Volver a ${rootLabel ?? "la sección principal"}`}><ChevronLeft size={20} aria-hidden="true" /></Link>
          : <button type="button" className="staff-profile" aria-haspopup="dialog" onClick={() => activeSetPanel("account")}>
            <span aria-hidden="true"><Avatar label={`Perfil de ${name}`} initials={initials} size="sm" /></span>
            <span><span className="sr-only">Abrir perfil de </span><strong>{name}</strong><small>{roleLabel}</small></span>
          </button>}
        <div className="staff-business"><strong>{variant === "detail" ? (rootLabel ?? businessName) : businessName}</strong></div>
        <button type="button" className="store-icon"
          aria-label={`Abrir avisos y actividad${error ? ", estado desconocido" : notices?.length ? `, ${notices.length} avisos` : ""}`}
          aria-haspopup="dialog"
          onClick={() => { activeSetPanel("notifications"); setActivity(null); setRevision((value) => value + 1); }}>
          <Bell size={21} aria-hidden="true" />
          {/* REV-S08.04 · badge = pendientes reales deduplicados; error se muestra desconocido, nunca 0. */}
          {error ? <Badge variant="danger">!<span className="sr-only">Avisos sin confirmar</span></Badge>
            : notices && notices.length > 0 ? <Badge variant="warning">{notices.length}</Badge> : null}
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
              {(has("media.manage") || has("media.self.manage")) && <Link href="/account/presentacion" onClick={() => activeSetPanel(null)}>{has("media.manage") ? "Presentación" : "Mi portfolio"}<ChevronRight size={18} /></Link>}
              {access.contextCount > 1 && <Link href="/context" onClick={() => activeSetPanel(null)}>Cambiar función<ChevronRight size={18} /></Link>}
              <StaffLogout />
            </nav>
          ) : (
            <>
              <SegmentedControl mode="tabs" label="Avisos y actividad" value={perspective} onValueChange={setPerspective} options={[{ value: "attention", label: "Requiere atención", panelId: `${panelId}-attention` }, { value: "activity", label: "Actividad", panelId: `${panelId}-activity` }]} />
              <div ref={panels}>
                {identityError ? <p role="alert">No pudimos consultar el negocio activo.</p> : notices === null ? <p role="status">Consultando la jornada…</p> : error ? <p role="alert">{error}<Button variant="ghost" onClick={() => setRevision((value) => value + 1)}>Reintentar</Button></p> : null}
                {(["attention", "activity"] as const).map((view) => {
                  const rows = view === "attention" ? notices : activity;
                  return (
                    <div key={view} role="tabpanel" id={`${panelId}-${view}`} aria-labelledby={`${panelId}-${view}-tab`} hidden={perspective !== view} tabIndex={0}>
                      {rows !== null && (
                        <nav aria-label={view === "attention" ? "Pendientes de la jornada" : "Actividad de la jornada"}>
                          {rows.map((notice) => (
                            <Link key={notice.id} href={notice.href} onClick={() => activeSetPanel(null)}>
                              <span><strong>{notice.label}</strong><small>{notice.detail}</small></span><ChevronRight size={18} />
                            </Link>
                          ))}
                          {rows.length === 0 && <p className="muted">{view === "attention" ? "Sin pendientes en las fuentes consultadas." : "Sin atenciones registradas hoy."}</p>}
                        </nav>
                      )}
                      {view === "activity" && rows === null && <p role="status">Cargando actividad…</p>}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </ModalSurface>
      )}
    </>
  );
}
