"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Button, Field, StatusPill } from "@youngkingz/ui";
import { ModalSurface } from "@youngkingz/ui/interaction";
import { formatPrice, reservationStatusLabel } from "@/features/public-store/api";
import { GuestAccessRecovery } from "@/features/public-store/GuestAccessRecovery";
import "@/features/public-store/client-store.css";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:4100";

type ReservationItem = { position: number; name: string; durationMinutes: number };
type Reservation = {
  id: string;
  status: keyof typeof reservationStatusLabel;
  revision: number;
  staffMemberId: string;
  startsAt: string;
  endsAt: string;
  total: number;
  currency: string;
  localDate: string;
};

const guestActionError: Record<string, string> = {
  STALE_REVISION: "La reserva cambió. Consultala de nuevo antes de modificarla.",
  SLOT_CONFLICT: "El profesional de tu reserva no está disponible en ese horario. Elegí otro.",
  BOOKING_CUTOFF_EXPIRED: "Ya pasó el plazo para modificar esta reserva.",
  BOOKING_ALREADY_CANCELLED: "Esta reserva ya cambió de estado. Volvé a consultarla.",
  OUTSIDE_BOOKING_HORIZON: "Elegí una fecha dentro del período de reservas de la barbería.",
  PROFESSIONAL_NOT_ELIGIBLE: "Tu profesional ya no puede tomar estos servicios.",
  GUEST_ACCESS_INVALID: "No pudimos verificar la credencial de esta reserva.",
  RATE_LIMITED: "Esperá unos segundos antes de volver a intentarlo.",
};

async function guestError(response: Response, fallback: string) {
  const data = await response.json().catch(() => ({})) as { error?: { code?: string } };
  const code = data.error?.code ?? "";
  return {
    retryAfterReading: response.status >= 500 || code === "STALE_REVISION" || code === "BOOKING_ALREADY_CANCELLED",
    message: guestActionError[code] ?? fallback,
  };
}

export function MisReservasClient() {
  const [reservationId, setReservationId] = useState("");
  const [guestToken, setGuestToken] = useState("");
  const [reservation, setReservation] = useState<Reservation | null>(null);
  const [services, setServices] = useState<ReservationItem[]>([]);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");
  const [newDate, setNewDate] = useState("");
  const [newTime, setNewTime] = useState("");
  const [refreshNeeded, setRefreshNeeded] = useState(false);
  const detailHeading = useRef<HTMLHeadingElement>(null);
  const reschedulePanel = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    if (status === "success" && reservation?.status === "CANCELLED") detailHeading.current?.focus();
  }, [status, reservation?.status]);

  const consult = async (id = reservationId, token = guestToken) => {
    if (!id || !token) { setMessage("Ingresá ID de reserva y token de invitado."); return; }
    setStatus("loading"); setMessage("");
    try {
      const res = await fetch(`${API}/v1/public/reservations/${encodeURIComponent(id)}`, {
        headers: { "x-guest-token": token, accept: "application/json" },
      });
      if (!res.ok) { setMessage(res.status === 403 ? "Token inválido o no autorizado." : "Reserva no encontrada."); setStatus("idle"); return; }
      const data = await res.json() as { reservation: Reservation; items: ReservationItem[] };
      setReservation(data.reservation);
      setServices(data.items);
      setRefreshNeeded(false);
      setStatus("idle");
    } catch {
      setMessage("No pudimos consultar la reserva. Verificá tu conexión y volvé a intentarlo.");
      setStatus("error");
    }
  };

  const cancel = async () => {
    if (!reservation) { setMessage("Consultá primero la reserva."); return; }
    setStatus("loading"); setMessage("");
    try {
      const res = await fetch(`${API}/v1/public/reservations/${reservation.id}/cancel`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-guest-token": guestToken, "x-operation-id": crypto.randomUUID() },
        body: JSON.stringify({ expectedRevision: Number(reservation.revision) }),
      });
      if (!res.ok) {
        const failure = await guestError(res, "No se pudo cancelar la reserva.");
        setRefreshNeeded(failure.retryAfterReading);
        setMessage(failure.message);
        if (failure.retryAfterReading) setConfirmCancel(false);
        setStatus("error");
        return;
      }
      setStatus("success");
      setReservation({ ...reservation, status: "CANCELLED", revision: Number(reservation.revision) + 1 });
      setMessage("Reserva cancelada.");
      setConfirmCancel(false);
    } catch {
      setRefreshNeeded(true);
      setConfirmCancel(false);
      setMessage("No pudimos comprobar la cancelación. Consultá de nuevo la reserva para ver su estado.");
      setStatus("error");
    }
  };

  const reschedule = async () => {
    if (!reservation) { setMessage("Consultá primero la reserva."); return; }
    if (!newDate || !newTime) { setMessage("Ingresá nueva fecha y horario."); return; }
    setStatus("loading"); setMessage("");
    try {
      const res = await fetch(`${API}/v1/public/reservations/${reservation.id}/reschedule`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-guest-token": guestToken, "x-operation-id": crypto.randomUUID() },
        body: JSON.stringify({ expectedRevision: Number(reservation.revision), localDate: newDate, visibleStart: newTime }),
      });
      if (!res.ok) {
        const failure = await guestError(res, "No se pudo reprogramar la reserva.");
        setRefreshNeeded(failure.retryAfterReading);
        setMessage(failure.message);
        setStatus("error");
        return;
      }
      const data = await res.json() as { startsAt: string; endsAt: string };
      setReservation({ ...reservation, startsAt: data.startsAt, endsAt: data.endsAt, localDate: newDate, revision: Number(reservation.revision) + 1 });
      if (reschedulePanel.current) {
        reschedulePanel.current.open = false;
        reschedulePanel.current.querySelector("summary")?.focus();
      }
      setStatus("success");
      setMessage("Reserva reprogramada.");
    } catch {
      setRefreshNeeded(true);
      setMessage("No pudimos comprobar la reprogramación. Consultá de nuevo la reserva para ver el horario.");
      setStatus("error");
    }
  };

  const busy = status === "loading";
  const confirmed = reservation?.status === "CONFIRMED";
  const cancelled = reservation?.status === "CANCELLED";
  const showDate = (iso: string) => new Intl.DateTimeFormat("es-AR", { dateStyle: "medium", timeStyle: "short", hourCycle: "h23" }).format(new Date(iso));

  return (
    <main className="store-content guest-reservations">
      <header className="store-page-heading">
        <h1>Mis turnos y solicitudes</h1>
        <Link className="button ghost" href="/cliente/mis-cosas">Ingresar a mi cuenta</Link>
      </header>
      <section className="booking-contact" aria-labelledby="guest-search">
        <h2 id="guest-search">Buscar una reserva de invitado</h2>
        <form className="stack" onSubmit={(event) => { event.preventDefault(); void consult(); }}>
          <Field label="ID de la reserva" required disabled={busy} value={reservationId} onChange={(event) => {
            setReservation(null);
            setReservationId(event.target.value.trim());
          }} />
          <Field label="Token de invitado" type="password" autoComplete="off" required disabled={busy}
            value={guestToken} onChange={(event) => { setReservation(null); setGuestToken(event.target.value.trim()); }} />
          <Button loading={busy}>Consultar reserva</Button>
        </form>
      </section>
      <GuestAccessRecovery onRecovered={(id, token) => {
        setReservation(null);
        setReservationId(id);
        setGuestToken(token);
        void consult(id, token);
      }} />

      {message && !confirmCancel && <p role={status === "success" ? "status" : "alert"}
        className={`notice ${status === "success" ? "success" : "error"}`}>{message}</p>}

      {reservation && <section className="booking-contact" aria-labelledby="guest-detail">
        <h2 id="guest-detail" tabIndex={-1} ref={detailHeading}>Tu reserva</h2>
        <div><StatusPill tone={confirmed ? "positive" : cancelled ? "danger" : "neutral"}>
          {reservationStatusLabel[reservation.status]}
        </StatusPill></div>
        <div className="booking-reference">
          <span>ID de la reserva</span><code>{reservation.id}</code>
          {services.length > 0 && <ul>{services.map((service) => <li key={service.position}>{service.name} · {service.durationMinutes} min</li>)}</ul>}
          <span>Inicio · hora de este dispositivo</span><strong>{showDate(reservation.startsAt)}</strong>
          <span>Fin</span><strong>{showDate(reservation.endsAt)}</strong>
          <span>Precio reservado</span><strong>{formatPrice(Number(reservation.total), reservation.currency)}</strong>
        </div>
        {refreshNeeded && <p className="notice">Consultá de nuevo la reserva antes de hacer otro cambio.</p>}
        {confirmed && !refreshNeeded && <div className="stack">
          <details className="guest-reschedule" ref={reschedulePanel}>
            <summary>Reprogramar</summary>
            <form className="stack" onSubmit={(event) => { event.preventDefault(); void reschedule(); }}>
              <Field label="Nueva fecha" type="date" required disabled={busy} value={newDate} onChange={(event) => setNewDate(event.target.value)} />
              <Field label="Nuevo horario" aria-describedby="guest-reschedule-timezone" type="time" required disabled={busy} value={newTime}
                onChange={(event) => setNewTime(event.target.value)} />
              <p id="guest-reschedule-timezone" className="muted">Usá la hora local de la barbería.</p>
              <Button loading={busy}>Reprogramar reserva</Button>
            </form>
          </details>
          <Button type="button" variant="danger" disabled={busy} onClick={() => { setMessage(""); setConfirmCancel(true); }}>Cancelar reserva</Button>
        </div>}
      </section>}

      {confirmCancel && <ModalSurface className="yk-sheet" labelId="cancel-guest-title" initialFocus="#cancel-guest-title" onDismiss={() => {
        if (!busy) setConfirmCancel(false);
      }}>
        <h2 id="cancel-guest-title" tabIndex={-1}>¿Cancelar tu reserva?</h2>
        {message && <p role="alert" className="notice error">{message}</p>}
        <div className="inline">
          <Button type="button" variant="secondary" disabled={busy} onClick={() => setConfirmCancel(false)}>Conservar reserva</Button>
          <Button type="button" variant="danger" loading={busy} disabled={refreshNeeded} onClick={() => void cancel()}>Confirmar cancelación</Button>
        </div>
      </ModalSurface>}
    </main>
  );
}
