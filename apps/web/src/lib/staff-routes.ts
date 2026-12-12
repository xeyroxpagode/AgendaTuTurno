export function matchesRoute(pathname: string, root: string) {
  return pathname === root || pathname.startsWith(`${root}/`);
}

const staffRoots = [
  "/absences", "/account", "/agenda", "/attendance", "/availability", "/caja", "/clients", "/cobro",
  "/cobro-incierto", "/context", "/correcciones", "/cursos", "/finanzas", "/historial", "/inicio-equipo",
  "/insumos", "/inventario", "/mas", "/resumen", "/services", "/team", "/ventas",
] as const;

export function isStaffRoute(pathname: string) {
  return !matchesRoute(pathname, "/cursos/publicos") && staffRoots.some((root) => matchesRoute(pathname, root));
}

const routeCapabilities = [
  ["/account/economia", ["economy.self.read"]],
  ["/account/professional", ["professionals.self.read"]],
  ["/account/schedule", ["schedules.self.read"]],
  ["/account/services", ["staff-services.self.read"]],
  ["/inventario/pedidos", ["orders.read"]],
  ["/team/economia", ["economy.settlement.read"]],
  ["/team/professionals", ["professionals.read", "iam.staff.list", "schedules.read"]],
  ["/team", ["iam.staff.list", "schedules.read"]],
  ["/agenda", ["bookings.read", "bookings.self.read"]],
  ["/attendance", ["attendance.read"]],
  ["/availability", ["availability.read"]],
  ["/absences", ["absence.read"]],
  ["/clients", ["clients.read"]],
  ["/cursos", ["courses.read"]],
  ["/services", ["catalog.read"]],
  ["/insumos", ["inventory.read"]],
  ["/inventario", ["inventory.read"]],
  ["/finanzas", ["obligations.manage", "obligations.pay"]],
  ["/caja", ["cash.open", "cash.close"]],
  ["/ventas", ["sales.create"]],
  ["/cobro", ["checkout.create", "money.create"]],
  ["/cobro-incierto", ["operations.resolve", "cash.open", "cash.close", "sales.create", "checkout.create", "money.create", "obligations.manage", "obligations.pay"]],
  ["/correcciones", ["corrections.create", "money.refund"]],
] as const;

export function canOpenStaffRoute(pathname: string, role: string, capabilities: readonly string[]) {
  if (matchesRoute(pathname, "/resumen")) return role === "OWNER";
  if (matchesRoute(pathname, "/historial")) {
    return role === "OWNER" || (role === "BARBER" && ["attendance.read", "inventory.read"].some((capability) => capabilities.includes(capability)));
  }
  if (role === "OWNER" && matchesRoute(pathname, "/finanzas")) return true;
  const match = routeCapabilities.find(([root]) => matchesRoute(pathname, root));
  return match ? match[1].some((capability) => capabilities.includes(capability)) : true;
}
