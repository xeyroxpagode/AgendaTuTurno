"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button, Field, ErrorState } from "@youngkingz/ui";
import { createClient } from "@/lib/supabase/client";

export function LoginForm({ reason }: { reason?: string }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => setReady(true), []);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { error } = await createClient().auth.signInWithPassword({ email, password });
      if (error) {
        setError(error.code === "invalid_credentials" ? "El correo o la contraseña no son válidos." : "No pudimos iniciar sesión. Volvé a intentar.");
        return;
      }
      window.location.assign("/inicio-equipo");
    } catch {
      setError("No pudimos conectar con el servidor. Volvé a intentar.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="auth-card stack" onSubmit={submit}>
      <div>
        <span className="eyebrow">Acceso Staff</span>
        <h2>Volvé a tu equipo.</h2>
      </div>
      {reason === "expired" && <p className="notice" role="status">Tu sesión venció. Iniciá sesión nuevamente.</p>}
      {reason === "restricted" && <ErrorState title="Acceso restringido" message="Tu acceso está restringido. Contactá a un Dueño." />}
      {error && <ErrorState title="Error de acceso" message={error} />}
      <Field label="Correo" type="email" autoComplete="email" disabled={!ready} required value={email} onChange={event => setEmail(event.target.value)} />
      <Field label="Contraseña" type="password" autoComplete="current-password" disabled={!ready} required value={password} onChange={event => setPassword(event.target.value)} />
      <Button disabled={!ready || busy}>{busy ? "Verificando…" : "Ingresar"}</Button>
      <Link href="/recover" className="link-button">Olvidé mi contraseña</Link>
    </form>
  );
}
