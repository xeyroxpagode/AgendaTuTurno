import { ClientPrivateNav } from "@/features/client-auth/flows";
import { ClientReservations } from "@/features/client-auth/ClientReservations";

export default function Page() {
  return (
    <main className="client-private">
      <ClientPrivateNav current="reservations" />
      <section className="client-private-content">
        <h1>Mis turnos</h1>
        <ClientReservations />
      </section>
    </main>
  );
}
