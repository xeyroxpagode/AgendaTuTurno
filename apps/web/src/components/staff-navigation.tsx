import {
  Banknote, BriefcaseBusiness, CalendarClock, CalendarDays, CalendarX2,
  CircleHelp, ClipboardCheck, History, LayoutDashboard, MoreHorizontal,
  Package, ReceiptText, RotateCcw, ShieldCheck, UserRound, Users, Wallet,
} from "lucide-react";

export type StaffContext = { businessId: string; roleAssignmentId: string; role: string; capabilities: string[] };
export type StaffAccess = { context: StaffContext; contextCount: number };
type Group = "overview" | "team" | "agenda" | "inventory" | "money" | "more";
type StaffLink = { href: string; label: string; icon: React.ReactNode; group: Group };

export function matchesRoute(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function roleName(role: string) {
  if (role === "OWNER") return "Dueño";
  if (role === "RECEPTIONIST") return "Recepción";
  if (role === "BARBER") return "Barbero";
  return "Equipo";
}

export function staffLinks({ context, contextCount }: StaffAccess): StaffLink[] {
  const has = (capability: string) => context.capabilities.includes(capability);
  const owner = context.role === "OWNER";
  const barber = context.role === "BARBER";
  const cash = has("cash.open") || has("cash.close");
  const sales = has("sales.create");
  const checkout = has("checkout.create");
  const links: StaffLink[] = [];
  function add(enabled: boolean, group: Group, href: string, label: string, Icon: typeof UserRound) {
    if (enabled) links.push({ group, href, label, icon: <Icon size={20} aria-hidden="true" /> });
  }
  add(owner, "overview", "/resumen", "Resumen", LayoutDashboard);
  add(has("iam.staff.list") || has("professionals.read") || has("schedules.read"), owner ? "team" : "more", "/team", "Equipo", Users);
  add(has("economy.settlement.read"), owner ? "team" : "more", "/team/economia", "Economía del personal", Wallet);
  add(has("bookings.read") || has("bookings.self.read"), owner ? "team" : "agenda", "/agenda", "Agenda", CalendarDays);
  add(has("attendance.read"), owner ? "team" : "agenda", "/attendance", "Atención", ClipboardCheck);
  add(has("availability.read"), owner ? "team" : "agenda", "/availability", "Disponibilidad", CalendarClock);
  add(has("inventory.read"), "inventory", barber ? "/insumos" : "/inventario", barber ? "Insumos" : "Inventario", Package);
  add(has("obligations.manage") || has("obligations.pay"), "money", "/finanzas", owner ? "Finanzas" : "Obligaciones", Wallet);
  add(cash, "money", "/caja", "Caja", Wallet);
  add(sales, "money", "/ventas", "Ventas", ReceiptText);
  add(checkout, "money", "/cobro", "Cobro", Banknote);
  add(cash || sales || checkout, "money", "/cobro-incierto", "Cobro incierto", CircleHelp);
  add(has("corrections.create") || has("money.refund"), "money", "/correcciones", "Correcciones", RotateCcw);
  add(owner, "overview", "/historial", "Historial", History);
  add(has("clients.read"), "more", "/clients", "Clientes", Users);
  add(has("absence.read"), "more", "/absences", "Ausencias", CalendarX2);
  add(has("catalog.read"), "more", "/services", "Servicios", BriefcaseBusiness);
  add(has("courses.read"), "more", "/cursos", "Cursos", CalendarDays);
  add(true, "more", "/account", "Mi cuenta", UserRound);
  add(has("schedules.self.read"), "more", "/account/schedule", "Mi horario", CalendarClock);
  add(has("staff-services.self.read"), "more", "/account/services", "Mis servicios", BriefcaseBusiness);
  add(barber && has("economy.self.read"), "more", "/account/economia", "Mi economía", Wallet);
  add(contextCount > 1, "more", "/context", "Cambiar función", ShieldCheck);
  return links;
}

export function staffRoots(links: StaffLink[], role: string) {
  const groups: Group[] = role === "OWNER"
    ? ["overview", "team", "inventory", "money"]
    : ["agenda", "money", "inventory"];
  const more: StaffLink = { href: "/mas", label: "Más", icon: <MoreHorizontal size={20} aria-hidden="true" />, group: "more" };
  return [...groups.flatMap((group) => {
    const cash = group === "money" && role !== "OWNER" && links.find((link) => link.href === "/caja");
    const root = cash || links.find((link) => link.group === group);
    return root ? [root] : [];
  }), more];
}
