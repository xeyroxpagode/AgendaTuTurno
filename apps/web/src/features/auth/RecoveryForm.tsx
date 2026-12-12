"use client";

import { useEffect, useState } from "react";
import { Button, Field, SuccessState, ErrorState } from "@youngkingz/ui";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:4100";

export function RecoveryForm() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "pending" | "success" | "error">("idle");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => setReady(true), []);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setStatus("pending");
    try {
      const response = await fetch(`${apiUrl}/v1/iam/password-recovery`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (!response.ok) throw new Error("Error en la solicitud");
      setStatus("success");
    } catch {
      setStatus("error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="auth-card stack" onSubmit={submit}>
      <span className="eyebrow">Recuperación</span>
      <h2>Recuperá tu contraseña.</h2>
      <p className="muted">Por seguridad, la respuesta es la misma exista o no una cuenta.</p>
      {status === "success" && (
        <SuccessState title="Solicitud enviada" message="Si el correo corresponde a una cuenta, recibirás instrucciones." />
      )}
      {status === "error" && (
        <ErrorState title="Error de conexión" message="No pudimos enviar la solicitud. Intentá de nuevo." />
      )}
      {status !== "success" && (
        <>
          <Field label="Correo" type="email" disabled={!ready} required value={email} onChange={event => setEmail(event.target.value)} />
          <Button disabled={!ready || busy}>{busy ? "Solicitando…" : "Enviar instrucciones"}</Button>
        </>
      )}
    </form>
  );
}
