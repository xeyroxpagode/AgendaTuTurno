"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import {
  createContext, useContext, useEffect, useLayoutEffect, useRef, useState,
  type PointerEvent, type ReactNode,
} from "react";
import { api, ApiError } from "@/lib/api/client";
import { createClient } from "@/lib/supabase/client";
import { BottomNavigation } from "./BottomNavigation";
import { StaffHeader } from "./StaffHeader";
import { matchesRoute, roleName, staffLinks, staffRoots, type StaffAccess, type StaffContext } from "./staff-navigation";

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
  const swipe = useRef<{ pointer: number; x: number; y: number; started: number; horizontal: boolean } | null>(null);
  const scrollByRoute = useRef(new Map<string, number>());
  const lastUrlByRoute = useRef(new Map<string, string>());
  const restoringScroll = useRef(false);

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

  function beginSwipe(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "touch" || !event.isPrimary || pathname !== root?.href || !(event.target instanceof Element)) return;
    if (event.clientX < 24 || event.clientX > document.documentElement.clientWidth - 24) return;
    if (event.target.closest("a, button, input, select, textarea, summary, label, [role=button], [role=tab], [role=dialog], [contenteditable], [data-no-root-swipe]")) return;
    for (let element: Element | null = event.target; element && element !== event.currentTarget; element = element.parentElement) {
      if (element.scrollWidth > element.clientWidth && /auto|scroll/.test(getComputedStyle(element).overflowX)) return;
    }
    swipe.current = { pointer: event.pointerId, x: event.clientX, y: event.clientY, started: event.timeStamp, horizontal: false };
  }

  function moveSwipe(event: PointerEvent<HTMLDivElement>) {
    const gesture = swipe.current;
    if (gesture?.pointer !== event.pointerId) return;
    const x = event.clientX - gesture.x;
    const y = event.clientY - gesture.y;
    if (!gesture.horizontal) {
      if (Math.hypot(x, y) < 12) return;
      if (Math.abs(x) < Math.abs(y) * 1.5) { swipe.current = null; return; }
      gesture.horizontal = true;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const atEdge = !roots[rootIndex + (x < 0 ? 1 : -1)];
    const offset = Math.max(-32, Math.min(32, x * (atEdge ? .07 : .28)));
    barRef.current?.style.setProperty("--nav-drag", `${-offset}px`);
    event.currentTarget.style.setProperty("--route-drag", `${offset}px`);
  }

  function endSwipe(event: PointerEvent<HTMLDivElement>) {
    const gesture = swipe.current;
    if (gesture?.pointer !== event.pointerId) return;
    swipe.current = null;
    barRef.current?.style.removeProperty("--nav-drag");
    event.currentTarget.style.removeProperty("--route-drag");
    if (event.type !== "pointerup" || !gesture.horizontal) return;
    const x = event.clientX - gesture.x;
    const y = event.clientY - gesture.y;
    const speed = Math.abs(x) / Math.max(1, event.timeStamp - gesture.started);
    if (Math.abs(x) < (speed > .55 ? 36 : 64) || Math.abs(x) < Math.abs(y) * 1.5) return;
    const next = roots[rootIndex + (x < 0 ? 1 : -1)];
    if (next) barRef.current?.querySelector<HTMLAnchorElement>(`a[data-nav-href="${next.href}"]`)?.click();
  }

  return <div className="app-shell staff-shell" data-role={access.context.role}>
    <a href="#staff-content" className="staff-skip-link">Ir al contenido</a>
    <aside className="sidebar">
      <Link href={roots[0]?.href ?? "/account"} className="brand-mark" aria-label="Inicio del equipo"><span className="prime-mark" aria-hidden="true" /></Link>
      <nav className="nav" aria-label="Navegación del equipo">
        {roots.map((link) => <Link key={link.href} href={link.href} prefetch={false} scroll={false}
          onNavigate={(event) => {
            if (link.href === pathname) return;
            event.preventDefault();
            router.replace(restoreHref(link.href), { scroll: false });
          }}
          className={root?.href === link.href ? "active" : undefined}
          aria-current={root?.href === link.href ? "page" : undefined}>{link.icon}<span>{link.label}</span></Link>)}
      </nav>
      <div className="sidebar-foot"><StaffLogout /></div>
    </aside>
    <main className="shell-main">
      {access.context.role === "RECEPTIONIST" ? <StaffHeader access={access} /> : <header className="topbar">
        {access.contextCount > 1
          ? <Link href="/context" prefetch={false} className="context-chip"><span className="context-dot" />{roleName(access.context.role)}<span className="context-change">Cambiar función</span></Link>
          : <span className="context-chip"><span className="context-dot" />{roleName(access.context.role)}</span>}
      </header>}
      {access.context.role !== "RECEPTIONIST" && (root?.group === "team" || root?.group === "agenda") && related.length > 1 && <nav className="staff-section-nav yk-segments" aria-label={`Secciones de ${root.label}`}>
        {related.map((link) => <Link href={link.href} key={link.href} prefetch={false} aria-current={current?.href === link.href ? "page" : undefined}>{link.label}</Link>)}
      </nav>}
      <div ref={contentRef} id="staff-content" tabIndex={-1} className="staff-route" onPointerDown={beginSwipe} onPointerMove={moveSwipe}
        onPointerUp={endSwipe} onPointerCancel={endSwipe} onLostPointerCapture={endSwipe}>
        {denied ? <p className="content" role="status">Abriendo tu cuenta…</p> : children}
      </div>
    </main>
    <div ref={barRef} className="staff-bottom"><BottomNavigation items={roots} active={root?.href} label="Navegación del equipo" restoreHref={restoreHref} /></div>
  </div>;
}
