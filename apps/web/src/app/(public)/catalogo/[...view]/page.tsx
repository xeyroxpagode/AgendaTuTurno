import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, ArrowRight, CalendarDays } from "lucide-react";
import { Media } from "@youngkingz/ui";
import { BusinessDirectory } from "@/features/public-store/BusinessDirectory";
import { ProfessionalPreview, ServicePreview } from "@/features/public-store/CommercialComponents";
import { businessHref, formatPrice, localClock, publicStore, type BookingWindow, type Preference } from "@/features/public-store/api";
import "@/features/public-store/client-store.css";
import "@/features/public-store/commercial-components.css";

const names = { servicios: "Servicios", profesionales: "Quién te atiende", trabajos: "Trabajos" };
const dateFormat = new Intl.DateTimeFormat("es-AR", { dateStyle: "full", timeZone: "UTC" });

async function AvailabilityPreview({ businessId, window, serviceId, professionalId }: {
  businessId: string; window: BookingWindow; serviceId: string; professionalId?: string;
}) {
  const current = new Date(`${window.firstDate}T12:00:00Z`);
  current.setUTCDate(current.getUTCDate() + 6);
  const endDate = current.toISOString().slice(0, 10);
  const throughDate = endDate < window.lastDate ? endDate : window.lastDate;
  const preference: Preference = professionalId ? { type: "SPECIFIC", staffMemberId: professionalId } : { type: "ANY" };
  const response = await publicStore.availability(businessId, [serviceId], preference, window.firstDate, AbortSignal.timeout(4000), throughDate).catch(() => null);
  const first = response?.days.find((day) => day.slots.length > 0);
  return <div className="store-catalog-availability">
    <CalendarDays size={20} aria-hidden="true" />
    <div>
      <strong>Próxima disponibilidad</strong>
      <p>{first && response
        ? `${dateFormat.format(new Date(`${first.date}T12:00:00Z`))} · ${localClock(first.slots[0]!.start, response.business.timezone)}`
        : response ? "No hay turnos en los próximos siete días." : "No pudimos consultar los próximos horarios."}</p>
    </div>
  </div>;
}

export default async function PublicCatalogPage({ params, searchParams }: {
  params: Promise<{ view: string[] }>; searchParams: Promise<{ businessId?: string }>;
}) {
  const { view } = await params;
  const { businessId } = await searchParams;
  const [section, id] = view;
  if (!section || !Object.hasOwn(names, section) || view.length > 2) notFound();

  const kind = section as keyof typeof names;
  const indexPath = `/catalogo/${kind}`;
  if (typeof businessId !== "string" || !businessId) {
    return <main className="store-content"><h1>{names[kind]}</h1><BusinessDirectory action={id ? `${indexPath}/${id}` : indexPath} /></main>;
  }

  const [catalog, team] = await Promise.all([
    publicStore.services(businessId).catch(() => null),
    publicStore.professionals(businessId).catch(() => null)
  ]);
  const window = catalog?.bookingWindow ?? null;
  const back = id ? businessHref(indexPath, businessId) : businessHref("/", businessId, { tienda: "1" });
  const known = kind === "servicios" ? catalog : team;
  const service = kind === "servicios" ? catalog?.services.find((item) => item.id === id) : undefined;
  const professional = kind !== "servicios" ? team?.professionals.find((item) => item.id === id) : undefined;
  const works = team?.professionals.filter((item) => Boolean(item.workUrl)) ?? [];
  const linkedServices = catalog?.services.filter((entry) => professional?.serviceIds?.includes(entry.id)) ?? [];
  const eligibleTeam = team?.professionals.filter((person) => service && person.serviceIds?.includes(service.id)) ?? [];

  return <main className="store-content store-home store-catalog-page">
    <Link href={back} className="button ghost"><ArrowLeft size={17} aria-hidden="true" />{id ? names[kind] : "Volver al inicio"}</Link>
    {!known && <><h1>{names[kind]}</h1><p role="alert" className="notice error">No pudimos consultar la información de la barbería.</p></>}
    {known && !id && <>
      <h1>{names[kind]}</h1>
      {kind === "servicios" && <div className="store-catalog-editorial-list">
        {!catalog?.services.length && <p className="muted">Esta barbería todavía no publicó servicios.</p>}
        {catalog?.services.map((entry) => <ServicePreview key={entry.id} service={entry} team={team?.professionals ?? []} businessId={businessId}
          bookingOpen={Boolean(window)} price={formatPrice(entry.priceMinor)} />)}
      </div>}
      {kind === "profesionales" && <div className="store-team-grid">
        {!team?.professionals.length && <p className="muted">No hay profesionales publicados en esta barbería.</p>}
        {team?.professionals.map((entry) => <ProfessionalPreview key={entry.id} professional={entry} services={catalog?.services ?? []} businessId={businessId} bookingOpen={Boolean(window)} />)}
      </div>}
      {kind === "trabajos" && <div className="store-works-grid">
        {!works.length && <p className="muted">Esta barbería todavía no publicó trabajos.</p>}
        {works.map((entry) => <Link key={entry.id} className="store-work-link" href={businessHref(`${indexPath}/${entry.id}`, businessId)}>
          <figure><Media src={entry.workUrl ?? undefined} alt={entry.workLabel ?? `Trabajo de ${entry.name}`} /><figcaption><strong>{entry.workLabel ?? "Trabajo publicado"}</strong><span>{entry.name}</span></figcaption></figure>
        </Link>)}
      </div>}
    </>}
    {service && <article className="store-catalog-feature-detail">
      <h1>{service.name}</h1>
      <dl><div><dt>Duración</dt><dd>{service.durationMinutes} min</dd></div><div><dt>Precio</dt><dd>{formatPrice(service.priceMinor)}</dd></div></dl>
      {service.conditions && <p>{service.conditions}</p>}
      {eligibleTeam.length > 0 && <section>
        <h2>Quiénes lo realizan</h2>
        <ul className="store-catalog-editorial-list">{eligibleTeam.map((person) => <li key={person.id}>
          <Link className="store-catalog-row" href={businessHref(`/catalogo/profesionales/${person.id}`, businessId)}>{person.name}<ArrowRight size={17} aria-hidden="true" /></Link>
        </li>)}</ul>
      </section>}
      {window && eligibleTeam.length > 0 && <>
        <Suspense fallback={<p role="status" className="muted">Buscando próximos horarios…</p>}>
          <AvailabilityPreview businessId={businessId} window={window} serviceId={service.id} />
        </Suspense>
        <Link className="button primary" href={businessHref("/reservar", businessId, { service: service.id })}>Reservar {service.name}</Link>
      </>}
    </article>}
    {professional && kind === "profesionales" && <article className="store-catalog-feature-detail store-catalog-professional">
      <div className="store-catalog-professional-head">
        {professional.photoUrl && <Media src={professional.photoUrl} alt="" className="store-catalog-avatar" />}
        <div><h1>{professional.name}</h1>{professional.publicTitle && <p className="muted">{professional.publicTitle}</p>}</div>
      </div>
      {professional.bio && <p>{professional.bio}</p>}
      {professional.workUrl && <Link className="store-catalog-row" href={businessHref(`/catalogo/trabajos/${professional.id}`, businessId)}>{professional.workLabel ?? "Ver trabajo publicado"}<ArrowRight size={17} aria-hidden="true" /></Link>}
      {linkedServices.length > 0 && <section>
        <h2>Servicios</h2>
        <ul className="store-catalog-editorial-list">{linkedServices.map((entry) => <li key={entry.id}>
          <Link className="store-catalog-row" href={businessHref(window ? "/reservar" : `/catalogo/servicios/${entry.id}`, businessId,
            window ? { professional: professional.id, service: entry.id } : undefined)}>
            <span><strong>{entry.name}</strong><small>{entry.durationMinutes} min</small></span>
            <span>{formatPrice(entry.priceMinor)}</span><ArrowRight size={17} aria-hidden="true" />
          </Link>
        </li>)}</ul>
      </section>}
      {window && linkedServices.length === 1 && <Suspense fallback={<p role="status" className="muted">Buscando próximos horarios…</p>}>
        <AvailabilityPreview businessId={businessId} window={window} serviceId={linkedServices[0]!.id} professionalId={professional.id} />
      </Suspense>}
    </article>}
    {professional?.workUrl && kind === "trabajos" && <article className="store-catalog-feature-detail">
      <h1>{professional.workLabel ?? "Trabajo publicado"}</h1>
      <Media src={professional.workUrl} alt={professional.workLabel ?? `Trabajo de ${professional.name}`} className="store-catalog-work-media" />
      <Link className="store-catalog-row" href={businessHref(`/catalogo/profesionales/${professional.id}`, businessId)}>Ver perfil de {professional.name}<ArrowRight size={17} aria-hidden="true" /></Link>
      {window && linkedServices.length > 0 && <Link className="button primary" href={businessHref("/reservar", businessId, { professional: professional.id })}>Reservar con {professional.name}</Link>}
    </article>}
    {known && id && !service && (kind === "trabajos" ? !professional?.workUrl : !professional) && <><h1>Contenido no disponible</h1><p>La barbería ya no publica esta información.</p></>}
  </main>;
}
