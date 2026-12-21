"use client";

import { useEffect, useRef, useState } from "react";
import { Button, Field } from "@youngkingz/ui";
import { financeApi, releaseOperationId, stableOperationId, storedOperationId } from "@/features/finance/api";
import { api, ApiError } from "@/lib/api/client";

type RecoveryOutcome = "VERIFIED" | "REJECTED";
type RecoveryResult = { status: "COMPLETED" | "REJECTED" };

export function GuestRecoveryCase({ businessId, roleAssignmentId, reservationId }: {
  businessId: string; roleAssignmentId: string; reservationId: string;
}) {
  const storageScope = `${businessId}:${roleAssignmentId}:guest-access-recovery:${reservationId}`;
  const [outcome, setOutcome] = useState<RecoveryOutcome>("VERIFIED");
  const [guestCode, setGuestCode] = useState("");
  const [reason, setReason] = useState("");
  const [evidenceReference, setEvidenceReference] = useState("");
  const [reference, setReference] = useState("");
  const [rejected, setRejected] = useState(false);
  const [uncertain, setUncertain] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const running = useRef(false);

  useEffect(() => { setUncertain(storedOperationId(storageScope)); }, [storageScope]);

  function finish(result: RecoveryResult, operationId: string) {
    releaseOperationId(storageScope);
    setUncertain(null);
    setReference(result.status === "COMPLETED" ? `${businessId}.${operationId}` : "");
    setRejected(result.status === "REJECTED");
    setGuestCode("");
    setEvidenceReference("");
    setReason("");
  }

  async function save() {
    if (running.current || uncertain) return;
    running.current = true;
    setBusy(true);
    setError("");
    let operationId: string | undefined;
    try {
      operationId = stableOperationId(storageScope);
      const result = await api<RecoveryResult>(`/v1/staff/bookings/${reservationId}/recover-access`, {
        method: "POST", operationId, body: JSON.stringify({
          reservationId, verificationMethod: "PRESENCIAL", evidenceReference: evidenceReference.trim(), reason: reason.trim(), outcome,
          ...(outcome === "VERIFIED" ? { intentProofDigest: guestCode.trim() } : {}),
        }),
      });
      finish(result, operationId);
    } catch (cause) {
      if (cause instanceof ApiError && cause.status < 500 && cause.code !== "IDEMPOTENCY_CONFLICT") {
        releaseOperationId(storageScope);
        setError(cause.message);
      } else if (operationId) {
        setUncertain(operationId);
        setError("No pudimos confirmar el registro. Consultá el resultado antes de iniciar otro caso.");
      } else {
        setError("No pudimos guardar la referencia de esta operación en el navegador.");
      }
    } finally {
      running.current = false;
      setBusy(false);
    }
  }

  async function reconcile() {
    if (running.current || !uncertain) return;
    running.current = true;
    setBusy(true);
    setError("");
    try {
      const attempt = await financeApi.operationStatus(uncertain);
      const result = attempt.responseBody as Partial<RecoveryResult> | null;
      if (attempt.status === "SUCCEEDED" && (result?.status === "COMPLETED" || result?.status === "REJECTED")) {
        finish({ status: result.status }, uncertain);
      } else if (attempt.status === "FAILED") {
        releaseOperationId(storageScope);
        setUncertain(null);
        setError("La operación quedó registrada como fallida. Revisá los datos antes de volver a enviarla.");
      } else {
        setError("La recuperación sigue sin confirmar. Volvé a consultar el resultado.");
      }
    } catch {
      setError("Por ahora no pudimos comprobar el resultado. Conservá esta referencia y volvé a consultar.");
    } finally {
      running.current = false;
      setBusy(false);
    }
  }

  const ready = evidenceReference.trim().length >= 3 && reason.trim().length >= 3 &&
    (outcome === "REJECTED" || /^[A-Za-z0-9_-]{43}$/.test(guestCode.trim()));

  return <details className="agenda-reschedule">
    <summary>Recuperar acceso de invitado</summary>
    {reference ? <div className="stack">
      <p role="status">La nueva credencial quedó disponible. Entregá esta referencia a la persona que verificaste.</p>
      <Field label="Referencia para el invitado" value={reference} readOnly />
    </div> : rejected ? <p role="status">Se registró la verificación rechazada.</p> : uncertain ? <div className="stack">
      <p>La recuperación está sin confirmar.</p>
      <Button type="button" variant="secondary" loading={busy} onClick={() => void reconcile()}>Consultar resultado</Button>
      <Button type="button" variant="ghost" disabled={busy} onClick={() => {
        setUncertain(null);
        setError("Usá los mismos datos de la verificación para reintentar con la referencia anterior.");
      }}>Reintentar con la misma referencia</Button>
    </div> : <form className="stack" onSubmit={(event) => { event.preventDefault(); if (ready) void save(); }}>
      <p>Verificá presencialmente la identidad de la persona y su relación con la reserva.</p>
      <label className="agenda-reason">Resultado de la verificación
        <select value={outcome} onChange={(event) => setOutcome(event.target.value === "REJECTED" ? "REJECTED" : "VERIFIED")} disabled={busy}>
          <option value="VERIFIED">Identidad verificada</option>
          <option value="REJECTED">Verificación rechazada</option>
        </select>
      </label>
      <Field label="Referencia interna de la verificación" value={evidenceReference} onChange={(event) => setEvidenceReference(event.target.value)} maxLength={200} required disabled={busy} />
      <Field label="Motivo de la recuperación" value={reason} onChange={(event) => setReason(event.target.value)} maxLength={500} required disabled={busy} />
      {outcome === "VERIFIED" && <Field label="Código que muestra el invitado" value={guestCode} onChange={(event) => setGuestCode(event.target.value)} maxLength={43} required disabled={busy} autoComplete="off" />}
      <Button loading={busy} disabled={!ready}>{outcome === "VERIFIED" ? "Emitir nuevo acceso" : "Registrar rechazo"}</Button>
    </form>}
    {error && <p role="alert" className="notice error">{error}</p>}
  </details>;
}
