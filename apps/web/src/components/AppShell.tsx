"use client";

import Link from "next/link";
import { internalPath } from "@/lib/commercial-routes";
import { usePathname, useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import {
  createContext, useContext, useEffect, useLayoutEffect, useRef, useState,
  type ReactNode,
} from "react";
import { api, ApiError } from "@/lib/api/client";
import { canOpenStaffRoute, classifyRoute, staffRootFor } from "@/lib/staff-routes";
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

type AccessState = { status: "loading" | "error" | "forbidden" } | { status: "ready"; data: StaffAccess };

export function AppShell({ children }: { children: ReactNode }) {
  const [access, setAccess] = useState<AccessState>({ status: "loading" });
  const [revision, setRevision] = useState(0);
  const pathname = internalPath(usePathname());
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
      setAccess({ status: error instanceof ApiError && error.status === 403 ? "forbidden" : "error" });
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
    if (access.status === "forbidden") return <main className="content">
      <h1>Acceso restringido</h1>
      <p>La sesión actual no tiene acceso a este espacio del equipo.</p>
      <Link className="button secondary" href="/cliente/mis-cosas">Ir a mi cuenta de cliente</Link>
      <Link className="button ghost" href="/login">Ingresar como Staff</Link>
    </main>;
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
  const denied = !canOpenStaffRoute(pathname, access.context.role, access.context.capabilities);
  const router = useRouter();
  const contentRef = useRef<HTMLDivElement>(null);
  const priorRoot = useRef(rootIndex);
  const scrollByRoute = useRef(new Map<string, number>());
  const lastUrlByRoute = useRef(new Map<string, string>());
  const restoringScroll = useRef(false);
  const isLateralNav = access.context.role === "OWNER" || access.context.role === "BARBER";
  function restoreHref(href: string) {
    const path = internalPath(window.location.pathname);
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
      if (restoringScroll.current || internalPath(window.location.pathname) !== pathname) return;
      const url = pathname + window.location.search;
      lastUrlByRoute.current.set(pathname, url);
      scrollByRoute.current.set(url, window.scrollY);
    }
    window.addEventListener("scroll", remember, { passive: true });
    return () => window.removeEventListener("scroll", remember);
  }, [pathname]);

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

  const onRoot = roots.some((link) => link.href === pathname);
  const showRelated = access.context.role === "OWNER" && root?.group === "team" && related.length > 1;
  // REV-S01.02 · regreso del detalle: raíz exacta del manifest, no heurística de tabs.
  const manifestRoot = staffRootFor(pathname);
  const manifestRootLabel = links.find((link) => link.href === manifestRoot)?.label;
  return (
    <div className="app-shell staff-shell" data-role={access.context.role}
      data-lateral-nav={isLateralNav} data-root={onRoot}>
      <a href="#staff-content" className="staff-skip-link">Ir al contenido</a>
      {isLateralNav && (
        <aside className="staff-sidebar">
          <span className="brand-mark">AgendaTuTurno</span>
          <nav className="sidebar-nav" aria-label="Navegación del equipo">
            <ul>{roots.map((link) => (
              <li key={link.href}>
                <Link href={link.href} prefetch={false} scroll={false}
                  onNavigate={(event) => {
                    event.preventDefault();
                    router.push(restoreHref(link.href), { scroll: false });
                  }}
                  aria-current={root?.href === link.href ? "page" : undefined}>
                  {link.icon}<span>{link.label}</span>
                </Link>
              </li>
            ))}</ul>
          </nav>
        </aside>
      )}
      <div className="staff-workspace">
        {/* REV-S01.02 · variante de superficie: raíz (identidad) vs detalle (regreso). */}
        <StaffHeader access={access} variant={classifyRoute(pathname) === "STAFF_DETAIL" ? "detail" : "root"} rootHref={manifestRoot ?? undefined} rootLabel={manifestRootLabel} />
        <main className="shell-main" ref={contentRef} id="staff-content">
          {showRelated && <nav className="context-row" aria-label="Secciones de Equipo">
            <div className="context-segments">
              {related.map((link) => <Link href={link.href} key={link.href} prefetch={false}
                aria-current={current?.href === link.href ? "page" : undefined}>{link.label}</Link>)}
            </div>
          </nav>}
          {denied ? <section className="content" aria-labelledby="staff-route-denied">
            <h1 id="staff-route-denied">Acceso restringido</h1>
            <p>Tu función actual no tiene acceso a esta sección.</p>
            <Link className="button secondary" href={roots[0]?.href ?? "/mas"}>Volver a mi jornada</Link>
          </section> : children}
        </main>
        {onRoot && <div className="staff-bottom">
          <BottomNavigation items={roots} active={root?.href} label="Navegación del equipo" restoreHref={restoreHref} />
        </div>}
      </div>
    </div>
  );
}
