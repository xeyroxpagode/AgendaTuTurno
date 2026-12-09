"use client";

import Link from "next/link";
import { ArrowRight, ChevronDown, GraduationCap, MapPin, ShoppingBag } from "lucide-react";
import type { PublicBusiness, PublicProfessional, PublicService } from "./api";
import type { PublicProduct } from "../orders/api";
import "./commercial-components.css";

type CoursePreviewData = { id: string; title: string; summary: string | null };

/* ─────────────── CES F12 · Commercial preview components ───────────────
   Presentación comercial de Client compartida con el sistema visual Staff.
   Cada componente recibe datos tipados y no consulta APIs ni inventa contenido.
   ---------------------------------------------------------------- */

export type CommercialHeroProps = {
  business: PublicBusiness | null;
  directoryBusinesses: PublicBusiness[] | null;
  bookingOpen: boolean;
  onReserve: () => void;
  onSwitchBusiness: (id: string) => void;
};

export function CommercialHero({ business, directoryBusinesses, bookingOpen, onReserve, onSwitchBusiness }: CommercialHeroProps) {
  const id = business?.id ?? "";
  const moreThanOne = Boolean(directoryBusinesses && directoryBusinesses.length > 1);
  return (
    <section className="ces-commercial-hero" aria-labelledby="ces-store-title">
      <div className="ces-hero-media" />
      <div className="ces-hero-veil" />
      <div className="ces-hero-content">
        {business?.location && (
          <span className="ces-hero-place"><MapPin size={15} aria-hidden="true" /> {business.location}</span>
        )}
        <h1 id="ces-store-title" className="ces-hero-title">
          {business?.tagline || business?.name}
        </h1>
        {business?.tagline && <p className="ces-hero-business">{business.name}</p>}
        {bookingOpen ? (
          <button className="ces-hero-button primary" onClick={onReserve}>
            Reservar turno <ArrowRight size={18} aria-hidden="true" />
          </button>
        ) : (
          <p className="ces-hero-closed">Por el momento, la barbería tiene cerradas las reservas en línea.</p>
        )}
        {moreThanOne && (
          <button className="ces-hero-switch" onClick={() => onSwitchBusiness(id)}>
            Cambiar barbería <ArrowRight size={16} aria-hidden="true" />
          </button>
        )}
      </div>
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
          <strong>{service.name}</strong><small>{service.durationMinutes} min</small>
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
          <Link className="ces-service-reserve" href={`/reservar?businessId=${businessId}&service=${service.id}`}>
            Reservar {service.name} <ArrowRight size={18} aria-hidden="true" />
          </Link>
        )}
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
    <Link className="ces-course-link" href={`/cursos/publicos?businessId=${businessId}#curso-${course.id}`}>
      <GraduationCap size={24} aria-hidden="true" />
      <span>
        <strong>{course.title}</strong>{course.summary && <small>{course.summary}</small>}
      </span>
      <ArrowRight size={18} aria-hidden="true" />
    </Link>
  );
}
