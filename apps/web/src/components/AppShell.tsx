"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import {
  createContext, useContext, useEffect, useLayoutEffect, useRef, useState,
  type ReactNode,
} from "react";
import { api, ApiError } from "@/lib/api/client";
import { createClient } from "@/lib/supabase/client";
import { BottomNavigation } from "./BottomNavigation";
import { StaffHeader } from "./StaffHeader";
import { matchesRoute, staffLinks, staffRoots, type StaffAccess, type StaffContext } from "./staff-navigation";

const AccessContext = createContext<StaffAccess | null>(null);

export function useStaffAccess() {
  return useContext(AccessContext);
}

export function StaffLogout() {
  const router = useRouter();
  async function logout() {
    await createClient().auth.signOut({ scope: "local" });
    router.replace("/login");
    router.refresh();
  }
  return <button className="button ghost" onClick={logout}><LogOut size={16} aria-hidden="true" />Cerrar sesión</button>;
}

type AccessState = { status: "loading" | "error" } | { status: "ready"; data: StaffAccess };

export function AppShell({ children }: { children: ReactNode }) {
  const [access, setAccess] = useState<AccessState>({ status: "loading" });
  const [revision, setRevision] = useState(0);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };
    Promise.all([
      api<StaffContext>("/v1/iam/context", options),
      api<unknown[]>("/v1/iam/contexts", options),
    ]).then(([context, contexts]) => {
      if (!controller.signal.aborted) setAccess({ status: "ready", data: { context, contextCount: contexts.length } });
    }).catch((error: unknown) => {
      if (controller.signal.aborted) return;
      if (error instanceof ApiError && error.status === 401) router.replace("/login?reason=expired");
      setAccess({ status: "error" });
    });
    return () => controller.abort();
  }, [revision, router]);

  useEffect(() => {
    const refresh = (event: StorageEvent) => {
      if (event.key !== "yk-context-revision") return;
      setAccess({ status: "loading" });
      setRevision((value) => value + 1);
      router.refresh();
    };
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, [router]);

  if (access.status !== "ready") {
    return <main className="content">
      {access.status === "loading"
        ? <p role="status">Verificando tu función…</p>
        : <><p role="alert">No pudimos verificar tu función.</p><button className="button secondary" onClick={() => {
          setAccess({ status: "loading" });
          setRevision((value) => value + 1);
        }}>Volver a intentar</button><Link className="button ghost" href="/login">Ir al ingreso</Link></>}
    </main>;
  }

  return <AccessContext.Provider value={access.data}>
    <StaffSurface key={revision} access={access.data} pathname={pathname}>{children}</StaffSurface>
  </AccessContext.Provider>;
}

function StaffSurface({ access, pathname, children }: { access: StaffAccess; pathname: string; children: ReactNode }) {
  const links = staffLinks(access);
  const roots = staffRoots(links, access.context.role);
  const current = links.filter((link) => matchesRoute(pathname, link.href))
    .sort((left, right) => right.href.length - left.href.length)[0];
  const root = roots.find((link) => link.group === current?.group) ?? roots.at(-1);
  const rootIndex = roots.findIndex((link) => link.href === root?.href);
  const related = links.filter((link) => link.group === root?.group && link.group !== "more");
  const guarded = ["/team", "/services", "/availability", "/absences", "/attendance", "/context", "/cursos", "/account/economia"];
  const denied = guarded.some((prefix) => matchesRoute(pathname, prefix)
    && !links.some((link) => link.href === prefix))
    && !(matchesRoute(pathname, "/team") && current?.group === "team");
  const router = useRouter();
  const contentRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const priorRoot = useRef(rootIndex);
  const scrollByRoute = useRef(new Map<string, number>());
  const lastUrlByRoute = useRef(new Map<string, string>());
  const restoringScroll = useRef(false);
  const isLateralNav = access.context.role === "OWNER" || access.context.role === "BARBER";
  const [isMobile, setIsMobile] = useState(false);
  const [sharedPanel, setSharedPanel] = useState<"account" | "notifications" | null>(null);

  useEffect(() => {
    setIsMobile(window.innerWidth < 1024);
    const onResize = () => setIsMobile(window.innerWidth < 1024);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const useBottomNav = !isLateralNav || isMobile;

  function restoreHref(href: string) {
    const path = window.location.pathname;
    const url = path + window.location.search;
    lastUrlByRoute.current.set(path, url);
    scrollByRoute.current.set(url, window.scrollY);
    return lastUrlByRoute.current.get(href) ?? href;
  }

  useLayoutEffect(() => {
    const page = contentRef.current;
    if (!page) return;
    const key = pathname + window.location.search;
    const position = scrollByRoute.current.get(key) ?? 0;
    restoringScroll.current = true;
    const observer = new ResizeObserver(restore);
    const timer = window.setTimeout(finish, 2500);
    function finish() {
      restoringScroll.current = false;
      observer.disconnect();
      window.clearTimeout(timer);
    }
    function restore() {
      window.scrollTo({ top: position, behavior: "instant" });
      if (Math.abs(window.scrollY - position) < 2) finish();
    }
    observer.observe(page);
    restore();
    window.addEventListener("wheel", finish, { once: true, passive: true });
    window.addEventListener("touchmove", finish, { once: true, passive: true });
    return () => {
      finish();
      window.removeEventListener("wheel", finish);
      window.removeEventListener("touchmove", finish);
    };
  }, [pathname]);

  useEffect(() => {
    function remember() {
      if (restoringScroll.current || window.location.pathname !== pathname) return;
      const url = pathname + window.location.search;
      lastUrlByRoute.current.set(pathname, url);
      scrollByRoute.current.set(url, window.scrollY);
    }
    window.addEventListener("scroll", remember, { passive: true });
    return () => window.removeEventListener("scroll", remember);
  }, [pathname]);

  useEffect(() => {
    if (denied) router.replace("/account");
  }, [denied, router]);

  useLayoutEffect(() => {
    const previous = priorRoot.current;
    priorRoot.current = rootIndex;
    const element = contentRef.current;
    if (!element || previous === rootIndex || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const direction = rootIndex > previous ? 1 : -1;
    const motion = element.animate(
      [{ transform: `translateX(${direction * 32}px)`, opacity: .72 }, { transform: "translateX(0)", opacity: 1 }],
      { duration: 250, easing: "cubic-bezier(.22,.8,.25,1)" },
    );
    return () => motion.cancel();
  }, [rootIndex]);

  const roleLabel = access.context.role === "OWNER" ? "Dueño" : access.context.role === "RECEPTIONIST" ? "Recepción" : access.context.role === "BARBER" ? "Barbero" : "Equipo";
  const roleSub = access.context.role === "OWNER" ? "Dueño del negocio" : access.context.role === "RECEPTIONIST" ? "Recepción y caja" : access.context.role === "BARBER" ? "Atención profesional" : "Experiencia cliente";
  const initials = access.context.role === "OWNER" ? "D" : access.context.role === "RECEPTIONIST" ? "R" : access.context.role === "BARBER" ? "B" : "E";

  return <div className="app-shell staff-shell" data-role={access.context.role} data-lateral-nav={isLateralNav ? "true" : "false"}>
    <a href="#staff-content" className="staff-skip-link">Ir al contenido</a>

    {isLateralNav ? (
      <>
        {/* 1 ── NAVEGACIÓN LATERAL (Owner / Barber) */}
        <aside className="staff-sidebar" aria-label="Navegación principal">
          <div className="sidebar-brand">
            <span className="brand-mark">AT<span style={{ color: "var(--accent-text)" }}></span>T</span>
          </div>
          <nav className="sidebar-nav" aria-label="Secciones">
            <ul>
              {roots.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} prefetch={false}
                    aria-current={current?.href === link.href ? "page" : undefined}
                    className={current?.href === link.href ? "active" : undefined}>
                    {link.icon}
                    <span>{link.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="sidebar-foot">
            <Link href="/account" prefetch={false}>Mi cuenta</Link>
            {access.contextCount > 1 && <Link href="/context" prefetch={false}>Cambiar función</Link>}
            <StaffLogout />
          </div>
        </aside>

        <main className="shell-main" ref={contentRef} id="staff-content">
          {/* 2 ── FILA CONTEXTUAL (volver + título + acción) */}
          <nav className="context-row" aria-label={`Secciones de ${root?.label}`}>
            {access.context.role !== "RECEPTIONIST" && (root?.group === "team" || root?.group === "agenda") && related.length > 1 && (
              <div className="context-segments">
                {related.map((link) => <Link href={link.href} key={link.href} prefetch={false} aria-current={current?.href === link.href ? "page" : undefined}>{link.label}</Link>)}
              </div>
            )}
          </nav>
          {denied ? <p className="content" role="status">Abriendo tu cuenta…</p> : children}
        </main>

        {/* StaffHeader para Owner y Barber también */}
        <StaffHeader access={access} panel={sharedPanel} setPanel={setSharedPanel} />

        {/* Bottom navigation en mobile para Owner/Barber */}
        {isMobile && (
          <div ref={barRef} className="staff-bottom">
            <BottomNavigation items={roots} active={root?.href} label="Navegación del equipo" restoreHref={restoreHref} />
          </div>
        )}
      </>
    ) : (
      <>
        {/* 1 ── BARRA GLOBAL PERMANENTE (Reception) */}
        <header className="global-bar">
          <div className="global-bar-left">
            <button type="button" className="global-avatar" aria-label={`Abrir perfil de ${roleLabel}`} aria-haspopup="dialog" onClick={() => setSharedPanel("account")}>
              <span className="avatar-initials">{initials}</span>
            </button>
            <button type="button" className="global-context" onClick={() => setSharedPanel("account")}>
              <span className="context-name">{roleLabel}</span>
              <span className="context-role">{roleSub}</span>
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" className="flex-shrink-0" aria-hidden>
                <path d="M4 6.5L8 10.5l4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
          <div className="global-bar-right">
            <button type="button" className="global-icon" aria-label="Buscar" onClick={() => router.push("/agenda")}>
              <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden>
                <circle cx="10" cy="10" r="6.5" stroke="currentColor" strokeWidth="1.7" />
                <path d="M15 15L19 19" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
              </svg>
            </button>
            <button type="button" className="global-icon relative" aria-label="Avisos y actividad" onClick={() => setSharedPanel("notifications")}>
              <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden>
                <path d="M11 4C11 4 7 6.5 7 11v4l-1 2h10l-1-2v-4c0-4.5-4-7-4-7z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
                <path d="M9.5 17c0 .83.67 1.5 1.5 1.5s1.5-.67 1.5-1.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </header>

        {/* 2 ── FILA CONTEXTUAL (volver + título + acción) */}
        <nav className="context-row" aria-label={`Secciones de ${root?.label}`}>
          {access.context.role !== "RECEPTIONIST" && (root?.group === "team" || root?.group === "agenda") && related.length > 1 && (
            <div className="context-segments">
              {related.map((link) => <Link href={link.href} key={link.href} prefetch={false} aria-current={current?.href === link.href ? "page" : undefined}>{link.label}</Link>)}
            </div>
          )}
        </nav>

        <main className="shell-main" ref={contentRef} id="staff-content">
          {denied ? <p className="content" role="status">Abriendo tu cuenta…</p> : children}
        </main>

        {/* 3 ── BOTTOM NAVIGATION (Reception y mobile) */}
        <div ref={barRef} className="staff-bottom">
          <BottomNavigation items={roots} active={root?.href} label="Navegación del equipo" restoreHref={restoreHref} />
        </div>

        {access.context.role === "RECEPTIONIST" && <StaffHeader access={access} panel={sharedPanel} setPanel={setSharedPanel} />}
      </>
    )}
  </div>;
}
