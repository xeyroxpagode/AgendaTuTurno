import {
  Banknote, BriefcaseBusiness, CalendarClock, CalendarDays, CalendarX2,
  CircleHelp, ClipboardCheck, History, LayoutDashboard, MoreHorizontal,
  Package, ReceiptText, RotateCcw, ShieldCheck, UserRound, Users, Wallet,
} from "lucide-react";
import { canOpenStaffRoute } from "@/lib/staff-routes";
export { matchesRoute } from "@/lib/staff-routes";

export type StaffContext = { businessId: string; staffMemberId: string; roleAssignmentId: string; role: string; capabilities: string[] };
export type StaffAccess = { context: StaffContext; contextCount: number };
type Group = "overview" | "team" | "agenda" | "inventory" | "clients" | "money" | "more";
type StaffLink = { href: string; label: string; icon: React.ReactNode; group: Group };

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
  const links: StaffLink[] = [];
  function add(enabled: boolean, group: Group, href: string, label: string, Icon: typeof UserRound) {
    if (enabled && canOpenStaffRoute(href, context.role, context.capabilities)) {
      links.push({ group, href, label, icon: <Icon size={20} aria-hidden="true" /> });
    }
  }

  // Owner: Resumen, Equipo, Agenda, Atención, Disponibilidad, Inventario, Finanzas, Caja, Ventas, Cobro, Correcciones, Historial
  add(owner, "overview", "/resumen", "Resumen", LayoutDashboard);
  add(has("iam.staff.list") || has("professionals.read") || has("schedules.read"), owner ? "team" : "more", "/team", "Equipo", Users);
  add(has("economy.settlement.read"), owner ? "team" : "more", "/team/economia", "Economía del personal", Wallet);
  add(has("bookings.read") || has("bookings.self.read"), owner ? "team" : "agenda", "/agenda", "Agenda", CalendarDays);
  add(has("attendance.read"), owner ? "team" : "agenda", "/attendance", "Atención", ClipboardCheck);
  add(has("availability.read"), owner ? "team" : "agenda", "/availability", "Disponibilidad", CalendarClock);

  // Barber: Agenda, Atención, Insumos, Historial, Economía personal
  // Reception: Agenda, Cobro, Caja, Clientes, Pedidos, Inventario
  add(has("inventory.read"), "inventory", barber ? "/insumos" : "/inventario", barber ? "Insumos" : "Inventario", Package);
  add(has("orders.read"), "more", "/inventario/pedidos", "Pedidos", Package);

  add(true, "money", "/finanzas", owner ? "Finanzas" : "Obligaciones", Wallet);
  add(true, "money", "/caja", "Caja", Wallet);
  add(true, "money", "/ventas", "Ventas", ReceiptText);
  add(true, "money", "/cobro", "Cobro", Banknote);
  add(true, "money", "/cobro-incierto", "Cobro incierto", CircleHelp);
  add(true, "money", "/correcciones", "Correcciones", RotateCcw);
  add(owner || barber, owner ? "overview" : "more", "/historial", barber ? "Mi historial" : "Historial", History);
  add(has("clients.read"), context.role === "RECEPTIONIST" ? "clients" : "more", "/clients", "Clientes", Users);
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
  // Owner: Resumen, Equipo, Inventario, Finanzas
  // Barber: Agenda, Insumos y Más
  // Reception: Agenda, Caja, Inventario, Clientes
  const groups: Group[] = role === "OWNER"
    ? ["overview", "team", "inventory", "money"]
    : role === "BARBER"
    ? ["agenda", "inventory"]
    : ["agenda", "money", "inventory", "clients"];
  const more: StaffLink = { href: "/mas", label: "Más", icon: <MoreHorizontal size={20} aria-hidden="true" />, group: "more" };
  return [...groups.flatMap((group) => {
    const cash = group === "money" && role !== "OWNER" && links.find((link) => link.href === "/caja");
    const root = cash || links.find((link) => link.group === group);
    return root ? [root] : [];
  }), more];
}
