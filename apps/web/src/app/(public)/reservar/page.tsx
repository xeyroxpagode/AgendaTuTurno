import Link from "next/link";
import { BookingFlow } from "@/features/public-store/BookingFlow";
import { BusinessDirectory } from "@/features/public-store/BusinessDirectory";
import { publicStore } from "@/features/public-store/api";

export default async function PublicBookingPage({ searchParams }: {
  searchParams: Promise<{ businessId?: string; service?: string; professional?: string; resume?: string }>;
}) {
  const { businessId: selection, service, professional, resume } = await searchParams;
  const directory = selection ? undefined : await publicStore.businesses().catch(() => null);
  const businessId = typeof selection === "string" && selection
    ? selection
    : directory?.businesses.length === 1 ? directory.businesses[0]?.id : undefined;
  if (!businessId) {
    return <main className="store-content">
      <Link className="button ghost" href="/">Volver al inicio</Link>
      <h1>Reservar turno</h1>
      <BusinessDirectory action="/reservar" directory={directory} />
    </main>;
  }
  const data = await Promise.all([publicStore.services(businessId), publicStore.professionals(businessId)]).catch(() => null);
  if (!data) return <main className="store-content">
    <h1>Reserva no disponible</h1>
    <p role="alert" className="notice error">No pudimos consultar los servicios de esta barbería.</p>
    <Link className="button secondary" href="/reservar">Elegir barbería</Link>
  </main>;
  return <BookingFlow key={businessId} businessId={businessId} serviceId={service} professionalId={professional} resume={resume === "1"}
    services={data[0].services} professionals={data[1].professionals} bookingWindow={data[0].bookingWindow} />;
}
