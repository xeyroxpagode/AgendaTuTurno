import { ClientPrivateNav } from "@/features/client-auth/flows";
import { ClientReservations } from "@/features/client-auth/ClientReservations";

export default async function Page({ searchParams }: { searchParams: Promise<{ businessId?: string; turno?: string }> }) {
  const query = await searchParams;
  const businessId = typeof query.businessId === "string" ? query.businessId : "";
  return (
    <main className="client-private">
      <ClientPrivateNav current="reservations" businessId={businessId} />
      <section className="client-private-content">
        <h1>Mis turnos</h1>
        <ClientReservations businessId={businessId} initialReservationId={typeof query.turno === "string" ? query.turno : undefined} />
      </section>
    </main>
  );
}
