import Link from "next/link";
import { ArrowRight, MapPin, Phone } from "lucide-react";
import { coursesApi } from "@/features/courses/api";
import { ordersApi } from "@/features/orders/api";
import { BusinessDirectory } from "./BusinessDirectory";
import { businessHref, formatPrice, publicStore, type PublicProfessional, type PublicService } from "./api";
import { Media } from "@youngkingz/ui";
import { CommercialHero, CoursePreview, ProductPreview, ProfessionalPreview, ServicePreview } from "./CommercialComponents";
import "./client-store.css";
import "./commercial-components.css";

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
  const works = team?.professionals.filter((professional) => Boolean(professional.workUrl)) ?? [];
  const bookingOpen = Boolean(catalog?.services.length) && catalog?.bookingWindow !== null;
  const accountPath = signedIn ? "/cliente/mis-cosas" : "/cliente/ingresar";
  const localInfo = business?.location || business?.phone;

  return (
    <main className="store-content store-home">
      <header className="store-header">
        <Link href={businessHref("/", id, { tienda: "1" })} className="store-wordmark">
          <span className="prime-mark" aria-hidden="true" />{business?.tagline ? business.name : "AgendaTuTurno"}
        </Link>
        {localInfo
          ? <a className="store-icon" href="#store-location" aria-label="Ver información del local"><MapPin size={20} aria-hidden="true" /></a>
          : <Link href="/login" className="store-staff">Acceso del equipo</Link>}
      </header>

      {business ? (
        <>
          <CommercialHero business={business} booking={bookingOpen ? "available" : catalog?.bookingWindow === null ? "closed" : "unavailable"}
            canSwitch={Boolean(directory && directory.businesses.length > 1)} />

          <div className="store-editorial">
            <section className="store-section" aria-labelledby="store-services">
              <div className="store-section-heading">
                <h2 id="store-services">Servicios</h2>
                {!!catalog?.services.length && <Link href={businessHref("/catalogo/servicios", id)}>Ver todos <ArrowRight size={16} aria-hidden="true" /></Link>}
              </div>
              {!catalog && <p className="notice error" role="alert">No pudimos cargar los servicios.</p>}
              {catalog?.services.length === 0 && <p className="muted">Esta barbería aún no publicó servicios.</p>}
              {catalog?.services.slice(0, 4).map((service) => (
                <ServiceDetail key={service.id} businessId={id} service={service} team={team?.professionals ?? []} bookingOpen={bookingOpen} />
              ))}
            </section>

            <section className="store-section" aria-labelledby="store-work">
              <div className="store-section-heading">
                <h2 id="store-work">Trabajos</h2>
                {works.length > 0 && <Link href={businessHref("/catalogo/trabajos", id)}>Ver trabajos <ArrowRight size={16} aria-hidden="true" /></Link>}
              </div>
              {!team ? <p role="status">No pudimos cargar los trabajos.</p> : works.length === 0 ? <p className="muted">Este local todavía no publicó trabajos.</p> : (
                <ul className="store-works-grid">{works.map((professional) => <li key={professional.id}>
                  <Link className="store-work-link" href={businessHref(`/catalogo/trabajos/${professional.id}`, id)}>
                  <figure>
                    <Media src={professional.workUrl ?? undefined} alt={professional.workLabel ?? `Trabajo de ${professional.name}`} />
                    <figcaption><strong>{professional.workLabel ?? "Trabajo publicado"}</strong><span>{professional.name}</span></figcaption>
                  </figure>
                  </Link>
                  {bookingOpen && <Link className="link-button" href={businessHref("/reservar", id, { professional: professional.id })}>Reservar con {professional.name} <ArrowRight size={16} aria-hidden="true" /></Link>}
                </li>)}</ul>
              )}
            </section>

            <section className="store-section" aria-labelledby="store-professionals">
              <div className="store-section-heading">
                <h2 id="store-professionals">Quién te atiende</h2>
                {!!team?.professionals.length && <Link href={businessHref("/catalogo/profesionales", id)}>Ver equipo <ArrowRight size={16} aria-hidden="true" /></Link>}
              </div>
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
                    <ProductPreview product={product} businessId={id} price={formatPrice(product.priceMinor, product.currency)} />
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
                ? <CoursePreview course={course} businessId={id} />
                : <p className="muted">{courses ? "Esta barbería aún no publicó cursos." : "No pudimos cargar la vista previa de los cursos."}</p>}
            </section>
            {(business.location || business.phone) && <section className="store-section store-location" aria-labelledby="store-location">
              <h2 id="store-location">El local</h2>
              {business.location && <p><MapPin size={16} aria-hidden="true" />{business.location}</p>}
              {business.phone && <p><Phone size={16} aria-hidden="true" /><a href={`tel:${business.phone.replace(/[^+\d]/g, "")}`}>{business.phone}</a></p>}
            </section>}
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
        {localInfo && <Link href="/login" className="store-staff">Acceso del equipo</Link>}
      </footer>
    </main>
  );
}

function ServiceDetail({ service, team, businessId, bookingOpen }: {
  service: PublicService; team: PublicProfessional[]; businessId: string; bookingOpen: boolean;
}) {
  return (
    <ServicePreview service={service} team={team} businessId={businessId} bookingOpen={bookingOpen} price={formatPrice(service.priceMinor)} />
  );
}

function ProfessionalDetail({ professional, services, businessId, bookingOpen }: {
  professional: PublicProfessional; services: PublicService[]; businessId: string; bookingOpen: boolean;
}) {
  return (
    <ProfessionalPreview professional={professional} services={services} businessId={businessId} bookingOpen={bookingOpen} />
  );
}
