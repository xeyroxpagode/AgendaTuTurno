"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { StaffLogout, useStaffAccess } from "./AppShell";
import { staffLinks, staffRoots } from "./staff-navigation";
import "./staff-destinations.css";

const personalLinks = ["/account", "/context"];
const professionalLinks = ["/account/schedule", "/account/services", "/account/economia", "/absences", "/attendance"];

export function StaffMore() {
  const access = useStaffAccess();
  if (!access) return null;
  const links = staffLinks(access);
  if (access.context.role === "RECEPTIONIST") {
    const destinations = ["/clients", "/services", "/cursos", "/account"].flatMap((href) => links.filter((link) => link.href === href));
    const contextual = new Set(["/account/schedule", "/account/services", "/context", "/absences"]);
    const additional = links.filter((link) => link.group === "more" && !destinations.some((destination) => destination.href === link.href) && !contextual.has(link.href));
    return <section className="content staff-more reception-more" data-testid="reception-root-mas"><h1 className="page-title">Más</h1>
      <nav aria-label="Herramientas de recepción"><ul>{destinations.map((link) => <li key={link.href}><Link href={link.href} prefetch={false}><span>{link.label}</span><ChevronRight size={18} aria-hidden="true" /></Link></li>)}</ul></nav>
      {additional.length > 0 && <details><summary>Más herramientas</summary><nav aria-label="Responsabilidades delegadas">{additional.map((link) => <Link key={link.href} href={link.href} prefetch={false}><span>{link.label}</span><ChevronRight size={18} aria-hidden="true" /></Link>)}</nav></details>}
    </section>;
  }
  const tools = links.filter(({ group, href }) => group === "more" && href !== "/account/professional");
  const attendance = access.context.role === "BARBER" && links.find(({ href }) => href === "/attendance");
  if (attendance) tools.push({ ...attendance, label: "Mis atenciones" });
  const sections = [
    { id: "cuenta", title: "Cuenta y acceso", links: tools.filter(({ href }) => personalLinks.includes(href)) },
    { id: "profesional", title: "Actividad profesional", links: tools.filter(({ href }) => professionalLinks.includes(href)) },
    { id: "administracion", title: "Administración", links: tools.filter(({ href }) => !personalLinks.includes(href) && !professionalLinks.includes(href)) },
  ];
  return <div className="content staff-more">
    <h1 className="page-title">Más</h1>
    <nav className="staff-more-groups" aria-label="Herramientas y cuenta">
      {sections.filter((section) => section.links.length > 0).map((section) => (
        <section key={section.id} aria-labelledby={`staff-more-${section.id}`}>
          <h2 id={`staff-more-${section.id}`}>{section.title}</h2>
          <ul>{section.links.map((link) => (
            <li key={link.href}><Link href={link.href} prefetch={false}>{link.icon}<span>{link.label}</span><ChevronRight className="staff-more-arrow" size={16} aria-hidden="true" /></Link></li>
          ))}</ul>
        </section>
      ))}
    </nav>
    <StaffLogout />
  </div>;
}

export function StaffStart() {
  const access = useStaffAccess();
  const router = useRouter();
  useEffect(() => {
    if (!access) return;
    const [root] = staffRoots(staffLinks(access), access.context.role);
    router.replace(root?.href === "/mas" ? "/account" : root?.href ?? "/account");
  }, [access, router]);
  return <p className="content" role="status">Abriendo tu espacio de trabajo…</p>;
}
