"use client";

import { useEffect, useRef, useState } from "react";
import { Button, Field } from "@youngkingz/ui";
import { publicStore } from "./api";

const proofKey = "atu:guest-booking-recovery";
const recoveryReference = /^([\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12})\.([\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12})$/i;
const encode = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

async function recoveryCode(proof: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(proof));
  return encode(new Uint8Array(digest));
}

export function GuestAccessRecovery({ onRecovered }: { onRecovered: (id: string, token: string) => void }) {
  const proof = useRef("");
  const pending = useRef(false);
  const [code, setCode] = useState("");
  const [reference, setReference] = useState("");
  const [newToken, setNewToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const saved = sessionStorage.getItem(proofKey);
    if (!saved || !/^[A-Za-z0-9_-]{43}$/.test(saved)) return;
    proof.current = saved;
    void recoveryCode(saved).then(setCode).catch(() => setError("No pudimos abrir tu código de recuperación."));
  }, []);

  async function prepare() {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      const secret = encode(crypto.getRandomValues(new Uint8Array(32)));
      const digest = await recoveryCode(secret);
      sessionStorage.setItem(proofKey, secret);
      proof.current = secret;
      setCode(digest);
      setNewToken("");
    } catch {
      setError("No pudimos generar el código en esta pestaña.");
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  async function recover() {
    if (pending.current) return;
    const ids = recoveryReference.exec(reference.trim());
    if (!ids || !proof.current) {
      setError("Ingresá la referencia completa que te entregaron en la barbería.");
      return;
    }
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      const { result, guestToken } = await publicStore.recoverGuestAccess(ids[1]!, ids[2]!, proof.current);
      setNewToken(guestToken);
      setReference("");
      setCode("");
      proof.current = "";
      sessionStorage.removeItem(proofKey);
      onRecovered(result.reservationId, guestToken);
    } catch {
      setError("No pudimos entregar el nuevo token. Verificá la referencia con la barbería y volvé a intentarlo desde esta pestaña.");
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return <details className="booking-contact guest-reschedule">
    <summary>Perdí mi token de invitado</summary>
    <div className="stack">
      {newToken ? <>
        <p role="status">Recuperaste el acceso. Guardá el nuevo token para volver a consultar tu reserva.</p>
        <Field label="Nuevo token de invitado" value={newToken} readOnly />
      </> : <>
        <p>Acercate a la barbería que tomó tu reserva para verificar tu identidad. Usá esta misma pestaña para recibir el nuevo token.</p>
        {code ? <form className="stack" onSubmit={(event) => { event.preventDefault(); void recover(); }}>
          <Field label="Código para mostrar en la barbería" value={code} readOnly />
          <Field label="Referencia de recuperación" autoComplete="off" required value={reference} onChange={(event) => setReference(event.target.value)} />
          <Button loading={busy}>Recuperar acceso</Button>
        </form> : <Button type="button" variant="secondary" loading={busy} onClick={() => void prepare()}>Generar código para la barbería</Button>}
      </>}
      {error && <p role="alert" className="notice error">{error}</p>}
    </div>
  </details>;
}
