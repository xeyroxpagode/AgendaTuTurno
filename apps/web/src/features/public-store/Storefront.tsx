import Link from "next/link";
import { ArrowRight, ChevronDown, GraduationCap, ShoppingBag } from "lucide-react";
import { coursesApi } from "@/features/courses/api";
import { ordersApi } from "@/features/orders/api";
import { BusinessDirectory } from "./BusinessDirectory";
import { businessHref, formatPrice, publicStore, type PublicProfessional, type PublicService } from "./api";
import "./client-store.css";

export async function Storefront({ businessId, signedIn = false }: { businessId: string; signedIn?: boolean }) {
  const directory = await publicStore.businesses().catch(() => null);
  const business = directory?.businesses.find((entry) => entry.id === businessId)
    ?? (!businessId && directory?.businesses.length === 1 ? directory.businesses[0] : undefined);
  const id = business?.id ?? "";
  const [catalog, team, products, courses] = business
    ? await Promise.all([
      publicStore.services(id).catch(() => null),
      publicStore.professionals(id).catch(() => null),
      ordersApi.publicCatalog(id).then((response) => response.data.items).catch(() => null),
      coursesApi.publicList(id).catch(() => null),
    ])
    : [null, null, null, null];
  const course = courses?.courses[0];
  const bookingOpen = Boolean(catalog?.services.length) && catalog?.bookingWindow !== null;
  const accountPath = signedIn ? "/cliente/mis-cosas" : "/cliente/ingresar";

  return (
    <main className="store-content store-home">
      <header className="store-header">
        <Link href={businessHref("/", id, { tienda: "1" })} className="store-wordmark">
          <span className="prime-mark" aria-hidden="true" />AgendaTuTurno
        </Link>
        <Link href="/login" className="store-staff">Acceso del equipo</Link>
      </header>

      {business ? (
        <>
          <section className="store-hero store-cover" aria-labelledby="store-title">
            <div>
              <h1 id="store-title">{business.name}</h1>
              {bookingOpen
                ? <Link className="button primary" href={businessHref("/reservar", id)}>Reservar turno <ArrowRight size={18} aria-hidden="true" /></Link>
                : catalog?.bookingWindow === null && <p>Por el momento, la barbería tiene cerradas las reservas en línea.</p>}
            </div>
            {directory && directory.businesses.length > 1 && <Link className="store-cover-switch" href="/?tienda=1">Cambiar barbería</Link>}
          </section>

          <div className="store-editorial">
            <section className="store-section" aria-labelledby="store-services">
              <h2 id="store-services">Servicios</h2>
              {!catalog && <p className="notice error" role="alert">No pudimos cargar los servicios.</p>}
              {catalog?.services.length === 0 && <p className="muted">Esta barbería aún no publicó servicios.</p>}
              {catalog?.services.map((service) => (
                <ServiceDetail key={service.id} businessId={id} service={service} team={team?.professionals ?? []} bookingOpen={bookingOpen} />
              ))}
            </section>

            <section className="store-section" aria-labelledby="store-professionals">
              <h2 id="store-professionals">Quién te atiende</h2>
              {!team && <p className="notice error" role="alert">No pudimos cargar los profesionales.</p>}
              {team?.professionals.length === 0 && <p className="muted">Esta barbería aún no publicó profesionales.</p>}
              <div className="store-team-grid">
                {team?.professionals.map((professional) => (
                  <ProfessionalDetail key={professional.id} businessId={id} professional={professional} services={catalog?.services ?? []} bookingOpen={bookingOpen} />
                ))}
              </div>
            </section>

            <section className="store-section" aria-labelledby="store-products">
              <div className="store-section-heading">
                <h2 id="store-products">Productos</h2>
                <Link href={businessHref("/productos", id)}>Ver catálogo <ArrowRight size={16} aria-hidden="true" /></Link>
              </div>
              {!products && <p className="muted">No pudimos cargar la vista previa del catálogo.</p>}
              {products?.length === 0 && <p className="muted">Esta barbería aún no publicó productos.</p>}
              {products && products.length > 0 && <ul className="store-product-grid">
                {products.slice(0, 3).map((product) => (
                  <li key={product.sku}>
                    <Link className="store-product-link" href={businessHref(`/productos/${encodeURIComponent(product.sku)}`, id)}>
                      {product.imageUrl
                        ? <img src={product.imageUrl} alt="" width={320} height={240} loading="lazy" />
                        : <span className="store-product-placeholder" aria-hidden="true"><ShoppingBag size={24} /></span>}
                      <span><strong>{product.name}</strong><small>{formatPrice(product.priceMinor, product.currency)}</small></span>
                    </Link>
                  </li>
                ))}
              </ul>}
            </section>

            <section className="store-section" aria-labelledby="store-courses">
              <div className="store-section-heading">
                <h2 id="store-courses">Cursos</h2>
                <Link href={businessHref("/cursos/publicos", id)}>Ver cursos <ArrowRight size={16} aria-hidden="true" /></Link>
              </div>
              {course
                ? <Link className="store-course-link" href={`${businessHref("/cursos/publicos", id)}#curso-${course.id}`}>
                  <GraduationCap size={24} aria-hidden="true" />
                  <span><strong>{course.title}</strong>{course.summary && <small>{course.summary}</small>}</span>
                  <ArrowRight size={18} aria-hidden="true" />
                </Link>
                : <p className="muted">{courses ? "Esta barbería aún no publicó cursos." : "No pudimos cargar la vista previa de los cursos."}</p>}
            </section>
          </div>
        </>
      ) : (
        <>
          <section className="store-hero store-cover">
            <div>
              <h1>Reservá tu próximo turno</h1>
              <p>{businessId && directory && "La barbería de este enlace no está disponible. "}Elegí una barbería para ver sus servicios y horarios.</p>
            </div>
          </section>
          <BusinessDirectory action="/" directory={directory} />
        </>
      )}

      <footer className="store-footer">
        <Link href={businessHref("/mis-reservas", id)}>Buscar una reserva de invitado</Link>
        <Link href={businessHref(accountPath, id)}>{signedIn ? "Mis turnos y solicitudes" : "Ingresar a mi cuenta"}</Link>
      </footer>
    </main>
  );
}

function ServiceDetail({ service, team, businessId, bookingOpen }: {
  service: PublicService; team: PublicProfessional[]; businessId: string; bookingOpen: boolean;
}) {
  const availableTeam = team.filter((person) => person.serviceIds?.includes(service.id));
  return (
    <details name="store-service" className="store-details store-service">
      <summary>
        <span><strong>{service.name}</strong><small>{service.durationMinutes} min</small></span>
        <span>{formatPrice(service.priceMinor)}</span>
        <ChevronDown size={16} aria-hidden="true" />
      </summary>
      <div className="store-disclosure-body">
        {service.conditions && <p>{service.conditions}</p>}
        {availableTeam.length > 0 && <p>Lo realizan {availableTeam.map((person) => person.name).join(", ")}.</p>}
        {bookingOpen && <Link className="button secondary" href={businessHref("/reservar", businessId, { service: service.id })}>Reservar {service.name}</Link>}
      </div>
    </details>
  );
}

function ProfessionalDetail({ professional, services, businessId, bookingOpen }: {
  professional: PublicProfessional; services: PublicService[]; businessId: string; bookingOpen: boolean;
}) {
  const eligible = services.filter((service) => professional.serviceIds?.includes(service.id));
  const initials = professional.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("");
  return (
    <details name="store-professional" className="store-details store-person">
      <summary>
        <span className="store-initials" aria-hidden="true">{initials}</span>
        <strong>{professional.name}</strong>
        <ChevronDown size={16} aria-hidden="true" />
      </summary>
      <div className="store-disclosure-body">
        {eligible.length > 0 && <ul aria-label={`Servicios de ${professional.name}`}>
          {eligible.map((service) => <li key={service.id}>
            {bookingOpen
              ? <Link href={businessHref("/reservar", businessId, { professional: professional.id, service: service.id })}>{service.name}</Link>
              : service.name}
          </li>)}
        </ul>}
        {bookingOpen && <Link className="button secondary" href={businessHref("/reservar", businessId, { professional: professional.id })}>
          Ver horarios de {professional.name}
        </Link>}
      </div>
    </details>
  );
}
