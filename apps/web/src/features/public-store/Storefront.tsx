import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import { coursesApi } from "@/features/courses/api";
import { ordersApi } from "@/features/orders/api";
import { BusinessDirectory } from "./BusinessDirectory";
import { businessHref, formatPrice, publicStore, type PublicProfessional, type PublicService } from "./api";
import { CommercialSection, Media } from "@youngkingz/ui";
import { CoursePreview, ProductPreview, ProfessionalPreview, ServicePreview } from "./CommercialComponents";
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
            {business.coverUrl && <Media src={business.coverUrl} alt={`Portada de ${business.name}`} />}
            <div className="store-cover-content">
              {business.location && <span className="store-cover-place"><MapPin size={15} aria-hidden="true" /> {business.location}</span>}
              <h1 id="store-title">{business.tagline || business.name}</h1>
              {business.tagline && <p className="store-cover-business">{business.name}</p>}
              {bookingOpen
                ? <Link className="button primary" href={businessHref("/reservar", id)}>Reservar turno <ArrowRight size={18} aria-hidden="true" /></Link>
                : catalog?.bookingWindow === null && <p>Por el momento, la barbería tiene cerradas las reservas en línea.</p>}
            </div>
            {directory && directory.businesses.length > 1 && <Link className="store-cover-switch" href="/?tienda=1">Cambiar barbería</Link>}
          </section>

          <div className="store-editorial">
            <CommercialSection title="Servicios" subtitle="Descubrí lo que ofrecemos y elegí lo que más te guste.">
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
            </CommercialSection>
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
