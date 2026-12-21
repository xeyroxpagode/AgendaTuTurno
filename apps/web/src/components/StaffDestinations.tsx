"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useStaffAccess } from "./AppShell";
import { staffLinks, staffRoots } from "./staff-navigation";
import "./staff-destinations.css";

const personalLinks = ["/account", "/context"];
const professionalLinks = ["/account/schedule", "/account/services", "/account/economia", "/absences", "/attendance"];

export function StaffMore() {
  const access = useStaffAccess();
  if (!access) return null;
  const links = staffLinks(access);
  const role = access.context.role;

  if (role === "RECEPTIONIST") {
    const destinations = ["/clients", "/services", "/cursos", "/account"].flatMap((href) => links.filter((link) => link.href === href));
    const contextual = new Set(["/account/schedule", "/account/services", "/context", "/absences"]);
    const additional = links.filter((link) => link.group === "more" && !destinations.some((destination) => destination.href === link.href) && !contextual.has(link.href));
    return (
      <section className="content staff-more reception-more" data-testid="reception-root-mas">
        <h1 className="page-title">Más</h1>
        <nav aria-label="Herramientas de recepción">
          <ul>{destinations.map((link) => <li key={link.href}><Link href={link.href} prefetch={false}><span>{link.label}</span><ChevronRight size={18} aria-hidden="true" /></Link></li>)}</ul>
        </nav>
        {additional.length > 0 && (
          <details>
            <summary>Más herramientas</summary>
            <nav aria-label="Responsabilidades delegadas">
              {additional.map((link) => <Link key={link.href} href={link.href} prefetch={false}><span>{link.label}</span><ChevronRight size={18} aria-hidden="true" /></Link>)}
            </nav>
          </details>
        )}
      </section>
    );
  }

  if (role === "BARBER") {
    const main = [
      { href: "/account", title: "Mi perfil", detail: "Identidad y datos personales" },
      { href: "/account/schedule", title: "Mi horario", detail: "Semana y excepciones" },
      { href: "/absences", title: "Ausencias y cambios", detail: "Solicitudes e impacto" },
      { href: "/historial", title: "Mi historial", detail: "Atenciones y movimientos" },
    ].flatMap((entry) => {
      const link = links.find((candidate) => candidate.href === entry.href);
      return link ? [{ ...link, ...entry }] : [];
    });
    const barberRootHrefs = new Set(staffRoots(links, role).map((link) => link.href));
    const extra = links.filter((link) => !barberRootHrefs.has(link.href) && !main.some((entry) => entry.href === link.href));
    return (
      <section className="content staff-more barber-more">
        <h1 className="page-title">Más</h1>
        <nav className="staff-more-groups" aria-label="Herramientas del barbero">
          <ul>{main.map((link) => <li key={link.href}>
            <Link href={link.href} prefetch={false}>
              {link.icon}<span><strong>{link.title}</strong><small>{link.detail}</small></span>
              <ChevronRight className="staff-more-arrow" size={18} aria-hidden="true" />
            </Link>
          </li>)}</ul>
          {extra.length > 0 && <details>
            <summary>Más herramientas</summary>
            <ul>{extra.map((link) => <li key={link.href}>
              <Link href={link.href} prefetch={false}>{link.icon}<span>{link.label}</span><ChevronRight className="staff-more-arrow" size={16} aria-hidden="true" /></Link>
            </li>)}</ul>
          </details>}
        </nav>
      </section>
    );
  }

  // Todo destino que no es raíz debe seguir alcanzable desde "Más": filtrar por
  // grupo dejaba Caja/Ventas/Cobro/etc. sin entrada en la IA de raíces.
  const rootHrefs = new Set(staffRoots(links, role).map((link) => link.href));
  const tools = links.filter(({ href }) => !rootHrefs.has(href) && href !== "/account/professional");
  // TP36 · REV-O09.01 · agrupación por responsabilidad: cuenta personal,
  // operación del negocio y configuración/accesos; cada destino una sola vez.
  const sections = [
    { id: "cuenta", title: "Cuenta personal", links: tools.filter(({ href }) => personalLinks.includes(href)) },
    { id: "operacion", title: "Operación", links: tools.filter(({ href }) => ["/agenda", "/attendance", "/clients", "/caja", "/ventas", "/cobro"].includes(href)) },
    { id: "profesional", title: "Actividad profesional", links: tools.filter(({ href }) => professionalLinks.includes(href)) },
    { id: "configuracion", title: "Configuración y accesos", links: tools.filter(({ href }) => !personalLinks.includes(href) && !professionalLinks.includes(href) && !["/agenda", "/attendance", "/clients", "/caja", "/ventas", "/cobro"].includes(href)) },
  ];
  return (
    <div className="content staff-more">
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
    </div>
  );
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
