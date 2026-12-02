"use client";

import { useEffect, useState } from "react";
import { Button, EmptyState } from "@youngkingz/ui";
import {
  createAgendaReservation,
  listAgendaProfessionals,
  listAgendaServices,
  type ProfessionalOption,
  type ServiceOption,
} from "@/features/agenda/api";

type Contact = { name: string; phone: string; email: string };
type Draft = {
  serviceId: string;
  staffMemberId: string; // "" = cualquiera disponible
  localDate: string;
  visibleStart: string; // HH:mm
  contact: Contact;
  reason: string;
};

const emptyContact: Contact = { name: "", phone: "", email: "" };

const emptyDraft: Draft = {
  serviceId: "",
  staffMemberId: "",
  localDate: "",
  visibleStart: "",
  contact: { ...emptyContact },
  reason: "",
};

/**
 * R03.2 · Reserva compartida · modo DIRECT (Staff).
 *
 * Superficie de revisión editable: servicio, profesional, fecha, horario y
 * contacto del cliente en una composición clara. Cada región es un control de
 * selección que se abre al tocar (sin recorrer etapas de descubrimiento
 * comercial). Al confirmar se llama a la operación asistida de Staff
 * (createAgendaReservation) y se reporta el resultado trazable.
 *
 * No duplica el formulario de Cliente; comparte la misma representación de
 * decisión (servicio · profesional · fecha/hora · contacto) y la misma validación
 * de servidor (el backend asigna profesional cuando es "cualquiera" y valida
 * disponibilidad y conflicto de horario).
 */
export function BookingDirect({
  onCreated,
  onClose,
}: {
  onCreated?: (reservationId: string) => void;
  onClose?: () => void;
}) {
  const [services, setServices] = useState<ServiceOption[]>([]);
  const [professionals, setProfessionals] = useState<ProfessionalOption[]>([]);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([listAgendaServices(), listAgendaProfessionals()]).then(
      ([svcs, pros]) => {
        if (active) {
          setServices(svcs);
          setProfessionals(pros);
          setLoaded(true);
        }
      },
      () => {
        if (active) setError("No se pudieron cargar los servicios ni los profesionales del negocio.");
      },
    );
    return () => {
      active = false;
    };
  }, []);

  const service = services.find((item) => item.id === draft.serviceId);
  const professional = professionals.find((item) => item.staffMemberId === draft.staffMemberId);
  const complete =
    Boolean(draft.serviceId) &&
    Boolean(draft.localDate) &&
    Boolean(draft.visibleStart) &&
    Boolean(draft.contact.name) &&
    Boolean(draft.contact.phone);

  function update(next: Partial<Draft>) {
    setDraft((current) => ({ ...current, ...next }));
  }

  function updateContact(key: "name" | "phone" | "email", value: string) {
    setDraft((current) => ({ ...current, contact: { ...current.contact, [key]: value } }));
  }

  async function create() {
    if (!complete || busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await createAgendaReservation({
        serviceIds: [draft.serviceId],
        localDate: draft.localDate,
        visibleStart: draft.visibleStart,
        professionalPreference:
          draft.staffMemberId
            ? { type: "SPECIFIC", staffMemberId: draft.staffMemberId }
            : { type: "ANY" },
        contact: {
          name: draft.contact.name,
          phone: draft.contact.phone,
          email: draft.contact.email || undefined,
        },
        reason: draft.reason || undefined,
      });
      setMessage(`Turno creado para el ${draft.localDate} a las ${draft.visibleStart}.`);
      setDraft(emptyDraft);
      onCreated?.(result.reservationId);
    } catch (cause: unknown) {
      setError(
        cause instanceof Error ? cause.message : "No se pudo crear el turno. Intentá de nuevo.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (!loaded) {
    return <div className="content" style={{ padding: 24 }}><p role="status">Cargando servicios y profesionales…</p></div>;
  }

  if (services.length === 0) {
    return (
      <div className="content" style={{ padding: 24 }}>
        <EmptyState
          title="Sin servicios publicados"
          detail="El negocio no tiene servicios disponibles para reservar."
          action={
            <Button variant="ghost" onClick={onClose}>
              Cerrar
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <section className="content booking-direct" style={{ padding: 24, maxWidth: 560, marginInline: "auto" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
        <h2 style={{ margin: 0, fontSize: "1.25rem" }}>Nuevo turno</h2>
        {onClose && (
          <Button variant="ghost" size="compact" onClick={onClose}>
            Cerrar
          </Button>
        )}
      </div>

      {error && <p className="notice error" role="alert">{error}</p>}
      {message && <p className="notice success" role="status">{message}</p>}

      <dl className="booking-direct-review" style={{ display: "grid", gap: 10, marginBottom: 16 }}>
        <div style={{ display: "grid", gap: 6 }}>
          <span style={{ fontSize: ".82rem", color: "var(--muted)" }}>Servicio</span>
          <select
            value={draft.serviceId}
            onChange={(event) => update({ serviceId: event.target.value })}
            disabled={busy}
            style={{
              minHeight: "var(--touch)",
              paddingInline: "var(--space-3)",
              border: "1px solid var(--control-line)",
              borderRadius: "var(--radius-sm)",
              background: "var(--raised)",
              color: "var(--text)",
              font: "inherit",
              fontSize: "1rem",
            }}
          >
            <option value="">Elegí un servicio</option>
            {services.map((item) => (
              <option key={item.id} value={item.id} disabled={item.lifecycle !== "ACTIVE"}>
                {item.name}
              </option>
            ))}
          </select>
        </div>

        <div style={{ display: "grid", gap: 6 }}>
          <span style={{ fontSize: ".82rem", color: "var(--muted)" }}>Profesional</span>
          <select
            value={draft.staffMemberId}
            onChange={(event) => update({ staffMemberId: event.target.value })}
            disabled={busy}
            style={{
              minHeight: "var(--touch)",
              paddingInline: "var(--space-3)",
              border: "1px solid var(--control-line)",
              borderRadius: "var(--radius-sm)",
              background: "var(--raised)",
              color: "var(--text)",
              font: "inherit",
              fontSize: "1rem",
            }}
          >
            <option value="">Cualquier disponible</option>
            {professionals.map((item) => (
              <option key={item.staffMemberId} value={item.staffMemberId}>
                {item.displayName}
              </option>
            ))}
          </select>
        </div>

        <div style={{ display: "grid", gap: 6 }}>
          <span style={{ fontSize: ".82rem", color: "var(--muted)" }}>Fecha</span>
          <input
            type="date"
            value={draft.localDate}
            onChange={(event) => update({ localDate: event.target.value })}
            disabled={busy}
            style={{
              minHeight: "var(--touch)",
              paddingInline: "var(--space-3)",
              border: "1px solid var(--control-line)",
              borderRadius: "var(--radius-sm)",
              background: "var(--raised)",
              color: "var(--text)",
              font: "inherit",
              fontSize: "1rem",
            }}
          />
        </div>

        <div style={{ display: "grid", gap: 6 }}>
          <span style={{ fontSize: ".82rem", color: "var(--muted)" }}>Horario</span>
          <input
            type="time"
            value={draft.visibleStart}
            onChange={(event) => update({ visibleStart: event.target.value })}
            disabled={busy}
            style={{
              minHeight: "var(--touch)",
              paddingInline: "var(--space-3)",
              border: "1px solid var(--control-line)",
              borderRadius: "var(--radius-sm)",
              background: "var(--raised)",
              color: "var(--text)",
              font: "inherit",
              fontSize: "1rem",
            }}
          />
        </div>
      </dl>

      <div style={{ display: "grid", gap: 10, marginBottom: 16 }}>
        <div style={{ display: "grid", gap: 6 }}>
          <span style={{ fontSize: ".82rem", color: "var(--muted)" }}>Cliente · nombre</span>
          <input
            value={draft.contact.name}
            onChange={(event) => updateContact("name", event.target.value)}
            placeholder="Nombre y apellido"
            disabled={busy}
            style={{
              minHeight: "var(--touch)",
              paddingInline: "var(--space-3)",
              border: "1px solid var(--control-line)",
              borderRadius: "var(--radius-sm)",
              background: "var(--raised)",
              color: "var(--text)",
              font: "inherit",
              fontSize: "1rem",
            }}
          />
        </div>
        <div style={{ display: "grid", gap: 6 }}>
          <span style={{ fontSize: ".82rem", color: "var(--muted)" }}>Teléfono</span>
          <input
            type="tel"
            value={draft.contact.phone}
            onChange={(event) => updateContact("phone", event.target.value.replace(/\s/g, ""))}
            placeholder="+54 9 11 2345-6789"
            disabled={busy}
            style={{
              minHeight: "var(--touch)",
              paddingInline: "var(--space-3)",
              border: "1px solid var(--control-line)",
              borderRadius: "var(--radius-sm)",
              background: "var(--raised)",
              color: "var(--text)",
              font: "inherit",
              fontSize: "1rem",
            }}
          />
        </div>
        <div style={{ display: "grid", gap: 6 }}>
          <span style={{ fontSize: ".82rem", color: "var(--muted)" }}>Correo electrónico (opcional)</span>
          <input
            type="email"
            value={draft.contact.email}
            onChange={(event) => updateContact("email", event.target.value)}
            placeholder="correo@ejemplo.com"
            disabled={busy}
            style={{
              minHeight: "var(--touch)",
              paddingInline: "var(--space-3)",
              border: "1px solid var(--control-line)",
              borderRadius: "var(--radius-sm)",
              background: "var(--raised)",
              color: "var(--text)",
              font: "inherit",
              fontSize: "1rem",
            }}
          />
        </div>
        <div style={{ display: "grid", gap: 6 }}>
          <span style={{ fontSize: ".82rem", color: "var(--muted)" }}>Motivo / notas (opcional)</span>
          <textarea
            value={draft.reason}
            onChange={(event) => update({ reason: event.target.value })}
            placeholder="Opcional"
            rows={2}
            disabled={busy}
            style={{
              minHeight: 88,
              padding: "var(--space-3)",
              border: "1px solid var(--control-line)",
              borderRadius: "var(--radius-sm)",
              background: "var(--raised)",
              color: "var(--text)",
              font: "inherit",
              fontSize: "1rem",
              resize: "vertical",
            }}
          />
        </div>
      </div>

      <div className="booking-direct-summary" style={{
        display: "flex", flexWrap: "wrap", gap: 10, alignItems: "baseline", marginBottom: 16,
      }}>
        <span style={{ fontSize: ".82rem", color: "var(--muted)" }}>Reserva</span>
        <strong style={{ fontSize: ".95rem" }}>{service?.name ?? "—"}</strong>
        <span style={{ fontSize: ".82rem", color: "var(--muted)" }}>·</span>
        <strong style={{ fontSize: ".95rem" }}>{professional?.displayName ?? "Cualquier profesional"}</strong>
        <span style={{ fontSize: ".82rem", color: "var(--muted)" }}>{draft.localDate ? `· ${draft.localDate}` : ""}</span>
        <span style={{ fontSize: ".82rem", color: "var(--muted)" }}>{draft.visibleStart ? `· ${draft.visibleStart}` : ""}</span>
      </div>

      <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
        <Button variant="ghost" disabled={busy} onClick={() => { update(emptyDraft); setError(""); setMessage(""); onClose?.(); }}>
          Cancelar
        </Button>
        <Button
          disabled={!complete || busy}
          loading={busy}
          onClick={create}
        >
          Crear turno
        </Button>
      </div>

      <p style={{ fontSize: ".82rem", color: "var(--muted)", marginTop: 8 }}>
        El turno se confirma en la agenda del profesional seleccionado (o se asigna
        automáticamente si elegís "Cualquier disponible"). El cliente se paga en el local.
      </p>
    </section>
  );
}
