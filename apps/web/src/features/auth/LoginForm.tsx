"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button, Field, ErrorState } from "@youngkingz/ui";
import { createClient } from "@/lib/supabase/client";
import { safeReturnTo } from "@/lib/return-to";

/**
 * REV-S07.01 · Entrada Staff directa e independiente.
 * Composición espaciosa, jerarquía de título, campos claros, mostrar/ocultar
 * contraseña, CTA principal y recuperación explícita. El `returnTo` sólo
 * acepta superficies Staff (REV-S06.03); nunca vuelve al comercio.
 */
export function LoginForm({ reason }: { reason?: string }) {
  const params = useSearchParams();
  const returnTo = params.get("returnTo");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => setReady(true), []);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const { error } = await createClient().auth.signInWithPassword({ email, password });
      if (error) {
        // Red caída (status 0) NO equivale a credencial inválida ni a invitado.
        const network = error.status === 0 || error.name === "AuthRetryableFetchError";
        setError(network ? "No pudimos conectar con el servidor. Volvé a intentar."
          : error.code === "invalid_credentials" ? "El correo o la contraseña no son válidos."
          : "No pudimos iniciar sesión. Volvé a intentar.");
        return;
      }
      window.location.assign(safeReturnTo(returnTo, "STAFF", "/inicio-equipo"));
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
        <h1>Ingresá a tu equipo</h1>
      </div>
      {reason === "expired" && <p className="notice" role="status">Tu sesión venció. Iniciá sesión nuevamente.</p>}
      {reason === "restricted" && <ErrorState title="Acceso restringido" message="Tu acceso está restringido. Contactá a un Dueño." />}
      {error && <ErrorState title="Error de acceso" message={error} />}
      <Field label="Correo" type="email" autoComplete="email" disabled={!ready} required value={email} onChange={event => setEmail(event.target.value)} />
      <div className="password-field">
        <Field label="Contraseña" type={showPassword ? "text" : "password"} autoComplete="current-password" disabled={!ready} required value={password} onChange={event => setPassword(event.target.value)} />
        <button
          type="button"
          className="password-reveal"
          aria-pressed={showPassword}
          aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
          onClick={() => setShowPassword(value => !value)}
        >
          {showPassword ? "Ocultar" : "Mostrar"}
        </button>
      </div>
      <Button disabled={!ready || busy}>{busy ? "Verificando…" : "Ingresar"}</Button>
      <Link href="/recover" className="link-button">Olvidé mi contraseña</Link>
    </form>
  );
}
