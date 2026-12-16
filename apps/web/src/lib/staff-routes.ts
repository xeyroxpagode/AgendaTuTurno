/**
 * Manifest de rutas Staff · REV-S07.02 / PRO-02.
 *
 * Este archivo es la ÚNICA política de superficies Staff de la web. Una ruta
 * privada que no figure aquí se DENIEGA (deny-by-default), nunca se permite
 * por omisión. La entrada Staff es una URL directa e independiente (/login);
 * la raíz pública es siempre comercial.
 */
export function matchesRoute(pathname: string, root: string) {
  return pathname === root || pathname.startsWith(`${root}/`);
}

/**
 * Raíces Staff conocidas (grupo de rutas `(staff)` del App Router).
 * `staffRoots` es el universo completo: cualquier ruta bajo estas raíces es
 * privada y pasa por guard de servidor.
 */
export const staffRoots = [
  "/absences", "/account", "/agenda", "/attendance", "/availability", "/caja", "/clients", "/cobro",
  "/cobro-incierto", "/context", "/correcciones", "/cursos", "/finanzas", "/historial", "/inicio-equipo",
  "/insumos", "/inventario", "/mas", "/resumen", "/services", "/team", "/ventas",
] as const;

export function isStaffRoute(pathname: string) {
  return !matchesRoute(pathname, "/cursos/publicos") && staffRoots.some((root) => matchesRoute(pathname, root));
}

/**
 * Política capability → ruta. TODA raíz Staff debe tener entrada explícita.
 * - Una raíz sin entrada queda denegada (deny-by-default).
 * - Una capability desconocida o ausente en el contexto queda denegada.
 */
const routeCapabilities: ReadonlyArray<readonly [string, readonly string[]]> = [
  ["/absences", ["absence.read"]],
  ["/account", ["iam.self.read"]],
  ["/account/economia", ["economy.self.read"]],
  ["/account/professional", ["professionals.self.read"]],
  ["/account/schedule", ["schedules.self.read"]],
  ["/account/services", ["staff-services.self.read"]],
  ["/agenda", ["bookings.read", "bookings.self.read"]],
  ["/attendance", ["attendance.read"]],
  ["/availability", ["availability.read"]],
  ["/caja", ["cash.open", "cash.close"]],
  ["/clients", ["clients.read"]],
  ["/cobro", ["checkout.create", "money.create"]],
  ["/cobro-incierto", ["operations.resolve", "cash.open", "cash.close", "sales.create", "checkout.create", "money.create", "obligations.manage", "obligations.pay"]],
  ["/context", ["iam.contexts.list"]],
  ["/correcciones", ["corrections.create", "money.refund"]],
  ["/cursos", ["courses.read"]],
  ["/finanzas", ["obligations.manage", "obligations.pay"]],
  ["/historial", ["attendance.read", "inventory.read"]],
  ["/inicio-equipo", ["iam.self.read"]],
  ["/insumos", ["inventory.read"]],
  ["/inventario", ["inventory.read"]],
  ["/inventario/pedidos", ["orders.read"]],
  ["/mas", ["iam.self.read"]],
  ["/resumen", ["iam.self.read"]],
  ["/services", ["catalog.read"]],
  ["/team", ["iam.staff.list", "schedules.read"]],
  ["/team/economia", ["economy.settlement.read"]],
  ["/team/professionals", ["professionals.read", "iam.staff.list", "schedules.read"]],
  ["/ventas", ["sales.create"]],
];

/**
 * REV-S06.01 · Clasificación de superficie por ruta:
 *  - PUBLIC: comercio público (tienda, catálogo, reservas, cursos publicados).
 *  - CLIENT: cuenta y gestión privadas del Cliente.
 *  - STAFF_ROOT: raíz de navegación del equipo (entrada del manifest).
 *  - STAFF_DETAIL: detalle/tarea/modal dentro de una raíz Staff.
 *  - UNKNOWN: sin política explícita; el guard Staff la DENIEGA.
 */
export type RouteKind = "PUBLIC" | "CLIENT" | "STAFF_ROOT" | "STAFF_DETAIL" | "UNKNOWN";

const PUBLIC_ROOTS = [
  "/login", "/recover", "/reset-password", "/activate", "/auth", "/health",
  "/barberias", "/mis-reservas", "/reservar", "/productos", "/pedidos", "/catalogo",
  "/cursos/publicos", "/",
] as const;

const CLIENT_ROOTS = ["/cliente"] as const;

export function classifyRoute(pathname: string): RouteKind {
  if (isStaffRoute(pathname)) {
    const root = staffRoots.find((candidate) => matchesRoute(pathname, candidate));
    return root === pathname ? "STAFF_ROOT" : "STAFF_DETAIL";
  }
  if (CLIENT_ROOTS.some((root) => matchesRoute(pathname, root))) return "CLIENT";
  if (PUBLIC_ROOTS.some((root) => (root === "/" ? pathname === "/" : matchesRoute(pathname, root)))) return "PUBLIC";
  return "UNKNOWN";
}

/** Raíz Staff más específica que contiene la ruta (o null si no es Staff). */
export function staffRootFor(pathname: string): string | null {
  const matches = staffRoots.filter((root) => matchesRoute(pathname, root)).sort((left, right) => right.length - left.length);
  return matches[0] ?? null;
}

export function canOpenStaffRoute(pathname: string, role: string, capabilities: readonly string[]) {
  // Reglas de rol explícitas y acotadas.
  if (matchesRoute(pathname, "/resumen")) return role === "OWNER";
  if (matchesRoute(pathname, "/historial")) {
    return role === "OWNER" || (role === "BARBER" && ["attendance.read", "inventory.read"].some((capability) => capabilities.includes(capability)));
  }
  if (role === "OWNER" && matchesRoute(pathname, "/finanzas")) return true;
  // Preferir la entrada más específica (raíz más larga) que coincida.
  const match = routeCapabilities
    .filter(([root]) => matchesRoute(pathname, root))
    .sort((left, right) => right[0].length - left[0].length)[0];
  // Deny-by-default: sin política explícita, la ruta privada no se abre.
  if (!match) return false;
  return match[1].some((capability) => capabilities.includes(capability));
}
