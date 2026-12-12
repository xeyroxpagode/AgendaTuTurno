"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button, Field, ErrorState, SuccessState } from "@youngkingz/ui";
import { createStaffProofClient } from "./staff-password";

type Step = "checking_link" | "invalid_link" | "authenticator" | "password" | "ending" | "done";

export function NewPasswordForm() {
  const proof = useRef<ReturnType<typeof createStaffProofClient> | null>(null);
  const started = useRef(false);
  const [step, setStep] = useState<Step>("checking_link");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const fragment = new URLSearchParams(window.location.hash.slice(1));
    const access_token = fragment.get("access_token");
    const refresh_token = fragment.get("refresh_token");
    if (window.location.hash) {
      window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
    }
    if (fragment.get("type") !== "recovery" || !access_token || !refresh_token) {
      setStep("invalid_link");
      return;
    }

    const client = createStaffProofClient();
    void (async () => {
      const session = await client.auth.setSession({ access_token, refresh_token });
      if (session.error || !session.data.user?.email_confirmed_at) throw new Error("Recovery session required");
      const verified = await client.auth.getClaims();
      const methods = verified.data?.claims.amr ?? [];
      const isRecovery = methods.some((entry) => typeof entry === "object" && entry.method === "otp")
        && !methods.some((entry) => typeof entry === "object" && entry.method === "password");
      if (verified.error || !isRecovery) throw new Error("Recovery proof required");
      const assurance = await client.auth.mfa.getAuthenticatorAssuranceLevel();
      if (assurance.error) throw assurance.error;
      proof.current = client;
      setStep(assurance.data.nextLevel === "aal2" && assurance.data.currentLevel !== "aal2" ? "authenticator" : "password");
    })().catch(() => setStep("invalid_link"));
  }, []);

  async function verifyAuthenticator(event: React.FormEvent) {
    event.preventDefault();
    if (!proof.current || busy) return;
    setBusy(true);
    setError("");
    try {
      const { data, error: listError } = await proof.current.auth.mfa.listFactors();
      if (listError) throw listError;
      const factor = data.totp.find(({ status }) => status === "verified");
      if (!factor) { setError("No encontramos tu autenticador. Pedí ayuda para recuperar el acceso."); return; }
      const verified = await proof.current.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
      if (verified.error) { setError("No pudimos verificar el código. Revisalo y volvé a intentar."); return; }
      setCode("");
      setStep("password");
    } catch {
      setError("No pudimos conectar con el servidor. Volvé a intentar.");
    } finally {
      setBusy(false);
    }
  }

  async function finish() {
    if (!proof.current) return;
    setStep("ending");
    const { error: signOutError } = await proof.current.auth.signOut({ scope: "local" });
    if (signOutError) throw signOutError;
    proof.current = null;
    setStep("done");
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!proof.current || busy) return;
    setError("");
    if (step === "password" && password.length < 10) { setError("Usá al menos 10 caracteres."); return; }
    setBusy(true);
    try {
      if (step === "password") {
        const { error: updateError } = await proof.current.auth.updateUser({ password });
        if (updateError) {
          setError(updateError.code === "same_password" ? "Elegí una contraseña diferente de la anterior." : "No pudimos actualizar la contraseña. Volvé a intentar.");
          return;
        }
        setPassword("");
      }
      await finish();
    } catch {
      setError("No pudimos confirmar la operación. Volvé a intentar.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="auth-card stack">
      <span className="eyebrow">Nueva credencial</span>
      <h2>{step === "authenticator" ? "Confirmá tu identidad." : "Elegí una nueva contraseña."}</h2>
      {step === "checking_link" && <p role="status">Verificando enlace…</p>}
      {step === "invalid_link" && <>
        <ErrorState title="Enlace inválido o vencido" message="Solicitá un enlace nuevo para recuperar tu cuenta." />
        <Link href="/recover" className="link-button">Solicitar un enlace</Link>
      </>}
      {error && <ErrorState title="No pudimos completar el paso" message={error} />}
      {step === "authenticator" && <form className="stack" onSubmit={verifyAuthenticator}>
        <Field label="Código del autenticador" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required value={code} onChange={(event) => setCode(event.target.value)} />
        <Button disabled={busy}>{busy ? "Verificando…" : "Verificar código"}</Button>
      </form>}
      {(step === "password" || step === "ending") && <form className="stack" onSubmit={submit}>
        {step === "password"
          ? <Field label="Contraseña nueva" type="password" minLength={10} autoComplete="new-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
          : <p role="status">Contraseña actualizada. Falta cerrar la sesión de recuperación.</p>}
        <Button disabled={busy}>{busy ? "Procesando…" : step === "ending" ? "Cerrar sesión de recuperación" : "Actualizar contraseña"}</Button>
      </form>}
      {step === "done" && <>
        <SuccessState title="Contraseña actualizada" message="Ingresá de nuevo con tu contraseña nueva." />
        <Link href="/login" className="link-button">Ir a ingresar</Link>
      </>}
    </section>
  );
}

export function StaffPasswordReset() {
  return (
    <main className="auth-shell">
      <section className="auth-brand">
        <div className="auth-mark">Young Kingz</div>
        <div><h1>Protegé tu cuenta.</h1><p>Volvé a ingresar con una contraseña nueva.</p></div>
      </section>
      <section className="auth-panel"><NewPasswordForm /></section>
    </main>
  );
}
