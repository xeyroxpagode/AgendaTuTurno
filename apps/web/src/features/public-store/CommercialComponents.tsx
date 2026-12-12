import Link from "next/link";
import { businessHref } from "./api";
import { ArrowRight, ChevronDown, GraduationCap, MapPin, ShoppingBag } from "lucide-react";
import { Media } from "@youngkingz/ui";
import type { PublicBusiness, PublicProfessional, PublicService } from "./api";
import type { PublicProduct } from "../orders/api";
import "./commercial-components.css";

type CoursePreviewData = { id: string; title: string; summary: string | null };

/* ─────────────── CES F12 · Commercial preview components ───────────────
   Presentación comercial de Client compartida con el sistema visual Staff.
   Cada componente recibe datos tipados y no consulta APIs ni inventa contenido.
   ---------------------------------------------------------------- */

export function CommercialHero({ business, booking, canSwitch }: {
  business: PublicBusiness; booking: "available" | "closed" | "unavailable"; canSwitch: boolean;
}) {
  return (
    <section className="store-hero store-cover" aria-labelledby="store-title">
      {business.coverUrl && <Media src={business.coverUrl} alt="" className="store-cover-media" />}
      <div className="store-cover-content">
        {business.location && <span className="store-cover-place"><MapPin size={15} aria-hidden="true" />{business.location}</span>}
        <h1 id="store-title">{business.tagline || business.name}</h1>
        {booking === "available" && <Link className="button primary" href={businessHref("/reservar", business.id)}>
          Reservar turno <ArrowRight size={18} aria-hidden="true" />
        </Link>}
        {booking === "closed" && <p>Por el momento, la barbería tiene cerradas las reservas en línea.</p>}
      </div>
      {canSwitch && <Link className="store-cover-switch" href="/?tienda=1">Cambiar barbería</Link>}
    </section>
  );
}

export type ServicePreviewProps = {
  service: PublicService;
  team: PublicProfessional[];
  businessId: string;
  bookingOpen: boolean;
  price: string;
};

export function ServicePreview({ service, team, businessId, bookingOpen, price }: ServicePreviewProps) {
  const availableTeam = team.filter((person) => person.serviceIds?.includes(service.id));
  return (
    <details name="ces-store-service" className="ces-service" aria-labelledby={`ces-service-${service.id}`}>
      <summary className="ces-service-summary">
        <span>
          <strong id={`ces-service-${service.id}`}>{service.name}</strong><small>{service.durationMinutes} min</small>
        </span>
        <span>{price}</span>
        <ChevronDown size={16} aria-hidden="true" />
      </summary>
      <div className="ces-service-body">
        {service.conditions && <p>{service.conditions}</p>}
        {availableTeam.length > 0 && (
          <p>Lo realizan {availableTeam.map((person) => person.name).join(", ")}.</p>
        )}
        {bookingOpen && (
          <Link className="ces-service-reserve" href={businessHref("/reservar", businessId, { service: service.id })}>
            Reservar {service.name} <ArrowRight size={18} aria-hidden="true" />
          </Link>
        )}
        <Link className="ces-service-reserve" href={businessHref(`/catalogo/servicios/${service.id}`, businessId)}>
          Ver detalle de {service.name} <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </details>
  );
}

export type ProfessionalPreviewProps = {
  professional: PublicProfessional;
  services: PublicService[];
  businessId: string;
  bookingOpen: boolean;
};

export function ProfessionalPreview({ professional, services, businessId, bookingOpen }: ProfessionalPreviewProps) {
  const eligible = services.filter((service) => professional.serviceIds?.includes(service.id));
  const initials = professional.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("");
  return (
    <article className="ces-professional-card" aria-label={`Servicios de ${professional.name}`}>
      {professional.workUrl ? (
        <img className="ces-professional-media" src={professional.workUrl} alt="" aria-hidden="true" loading="lazy" />
      ) : (
        <div className="ces-professional-gradient" aria-hidden="true" />
      )}
      <div className="ces-professional-body">
        <div className="ces-professional-identity">
          {professional.photoUrl ? (
            <img className="ces-professional-avatar" src={professional.photoUrl} alt="" aria-hidden="true" loading="lazy" />
          ) : (
            <span className="ces-initials" aria-hidden="true">{initials}</span>
          )}
          <div>
            <strong>{professional.name}</strong>
            {professional.publicTitle && <small>{professional.publicTitle}</small>}
          </div>
        </div>
        <Link className="ces-professional-schedules" href={businessHref(`/catalogo/profesionales/${professional.id}`, businessId)}>
          Ver perfil de {professional.name} <ArrowRight size={16} aria-hidden="true" />
        </Link>
        {professional.bio && <p>{professional.bio}</p>}
        {professional.workLabel && <span className="ces-work-label">{professional.workLabel}</span>}
        {eligible.length > 0 && (
          <ul>
            {eligible.map((service) => (
              <li key={service.id}>
                {bookingOpen ? (
                  <Link href={`/reservar?businessId=${businessId}&professional=${professional.id}&service=${service.id}`}>
                    {service.name}
                  </Link>
                ) : (
                  service.name
                )}
              </li>
            ))}
          </ul>
        )}
        {bookingOpen && (
          <Link className="ces-professional-schedules" href={`/reservar?businessId=${businessId}&professional=${professional.id}`}>
            Ver horarios de {professional.name} <ArrowRight size={18} aria-hidden="true" />
          </Link>
        )}
      </div>
    </article>
  );
}

export type ProductPreviewProps = {
  product: PublicProduct;
  businessId: string;
  price: string;
};

export function ProductPreview({ product, businessId, price }: ProductPreviewProps) {
  return (
    <Link className="ces-product-link" href={`/productos/${encodeURIComponent(product.sku)}?businessId=${businessId}`}>
      {product.imageUrl ? (
        <img src={product.imageUrl} alt="" width={320} height={240} loading="lazy" />
      ) : (
        <span className="ces-product-placeholder" aria-hidden="true"><ShoppingBag size={24} /></span>
      )}
      <span>
        <strong>{product.name}</strong><small>{price}</small>
      </span>
    </Link>
  );
}

export type CoursePreviewProps = {
  course: CoursePreviewData;
  businessId: string;
};

export function CoursePreview({ course, businessId }: CoursePreviewProps) {
  return (
    <Link className="ces-course-link" href={businessHref("/cursos/publicos", businessId, { curso: course.id })}>
      <GraduationCap size={24} aria-hidden="true" />
      <span>
        <strong>{course.title}</strong>{course.summary && <small>{course.summary}</small>}
      </span>
      <ArrowRight size={18} aria-hidden="true" />
    </Link>
  );
}
