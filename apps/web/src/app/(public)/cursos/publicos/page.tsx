import Link from "next/link";
import { ArrowLeft, ArrowRight, CalendarDays } from "lucide-react";
import { EmptyState } from "@youngkingz/ui";
import { coursesApi, type PublicCourseBusiness, type PublicCourses } from "@/features/courses/api";
import { businessHref } from "@/features/public-store/api";
import "@/features/public-store/client-store.css";

const contactLabel: Record<string, string> = { PHONE: "Teléfono", EMAIL: "Correo", WHATSAPP: "WhatsApp" };

function contactHref(channel: string, value: string) {
  if (channel === "EMAIL" && /^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(value)) return `mailto:${value}`;
  const phone = value.replace(/[\s().-]/g, "");
  if (!/^\+?[0-9]{6,15}$/.test(phone)) return undefined;
  if (channel === "PHONE") return `tel:${phone}`;
  if (channel === "WHATSAPP" && phone.startsWith("+")) return `https://wa.me/${phone.slice(1)}`;
}

export default async function PublicCoursesPage({ searchParams }: { searchParams: Promise<{ businessId?: string; curso?: string }> }) {
  const { businessId, curso } = await searchParams;
  let catalog: PublicCourses | null = null;
  let businesses: PublicCourseBusiness[] = [];
  let error: string | null = null;

  try {
    if (businessId) catalog = await coursesApi.publicList(businessId);
    else businesses = await coursesApi.publicBusinesses();
  } catch (cause) {
    error = cause instanceof Error ? cause.message : "No se pudieron cargar los cursos.";
  }

  const selected = curso ? catalog?.courses.find((course) => course.id === curso) : undefined;
  return (
    <main className="store-content store-courses">
      <header className="store-page-heading">
        <Link className="button ghost" href={curso && catalog ? businessHref("/cursos/publicos", catalog.business.id) : businessHref("/", catalog?.business.id ?? "", { tienda: "1" })}>
          <ArrowLeft size={18} aria-hidden="true" /> {curso ? "Volver a cursos" : "Volver al inicio"}
        </Link>
        <h1>{selected?.title ?? "Cursos"}</h1>
        {catalog && <p className="muted">{catalog.business.name}</p>}
      </header>

      {error && <p role="alert" className="notice error">{error}</p>}
      {!error && !curso && (catalog ? catalog.courses.length === 0 : businesses.length === 0) &&
        <EmptyState title="No hay cursos publicados" detail={catalog ? "Podés consultar los cursos de otras barberías." : "Las barberías con cursos publicados aparecerán acá."} />}
      {!error && curso && !selected && <EmptyState title="Este curso no está publicado" detail="Consultá los cursos que la barbería tiene disponibles." />}

      <div className="store-course-list">
        {businesses.map((business) => (
          <Link key={business.id} className="store-course-link" href={businessHref("/cursos/publicos", business.id)}>
            <CalendarDays size={20} aria-hidden="true" /><strong>{business.name}</strong><ArrowRight size={18} aria-hidden="true" />
          </Link>
        ))}
        {!curso && catalog?.courses.map((course) => (
          <Link key={course.id} className="store-catalog-row" href={businessHref("/cursos/publicos", catalog.business.id, { curso: course.id })}>
            <CalendarDays size={20} aria-hidden="true" /><span><strong>{course.title}</strong>{course.summary && <small>{course.summary}</small>}</span><ArrowRight size={18} aria-hidden="true" />
          </Link>
        ))}
        {selected && catalog && (() => {
          const course = selected;
          const sessions = catalog.sessions.filter((session) => session.courseId === course.id);
          const contact = course.contactChannel && course.contactValue && contactHref(course.contactChannel, course.contactValue);
          return (
            <article key={course.id} id={`curso-${course.id}`} className="store-course-card">
              {course.summary && <p>{course.summary}</p>}
              {course.description && course.description !== course.summary && <p className="muted">{course.description}</p>}
              {sessions.length > 0 ? <div>
                <h2>Fechas publicadas</h2>
                <ul>{sessions.map((session) => (
                  <li key={session.id}>
                    <time dateTime={session.start}>{new Date(session.start).toLocaleString("es-AR", { timeZone: session.timezone, dateStyle: "long", timeStyle: "short" })}</time>
                    {session.instructorName && <span>{session.instructorName}</span>}
                  </li>
                ))}</ul>
              </div> : <p className="muted">Todavía no hay fechas publicadas.</p>}
              {course.contactChannel && contactLabel[course.contactChannel] && course.contactValue && (
                <p>{contact
                  ? <a className="button secondary" href={contact}>Consultar por {contactLabel[course.contactChannel]}</a>
                  : <><strong>{contactLabel[course.contactChannel]}</strong> {course.contactValue}</>}
                </p>
              )}
            </article>
          );
        })()}
      </div>
      {businessId && <footer className="store-footer">
        <Link href="/cursos/publicos">Ver otras barberías</Link>
        {catalog?.business.bookingEnabled && <Link href={businessHref("/reservar", catalog.business.id)}>Reservar un turno</Link>}
      </footer>}
    </main>
  );
}
