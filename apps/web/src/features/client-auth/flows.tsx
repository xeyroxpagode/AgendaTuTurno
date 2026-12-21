"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Copy, LogOut, Smartphone, UserRound } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { ApiError } from "@/lib/api/client";
import { changeClientPasswordSchema, completeClientRecoverySchema } from "@youngkingz/contracts";
import { clientApi } from "./api";
import { ClientFrame, Field, Message } from "./ClientFrame";
import { ClientReservations } from "./ClientReservations";
import { ClientOrders } from "./ClientOrders";
import { businessHref } from "@/features/public-store/api";
import { clientAccountAuthHref, clientAccountReturnTo } from "@/lib/return-to";

const supabase = createClient();
const enrollmentKey = "ykz-client-enrollment";
const recoveryKey = "ykz-client-recovery";
const e164 = /^\+[1-9]\d{7,14}$/;
const recoveryPassword = completeClientRecoverySchema.shape.newPassword;
const codePattern = /^\d{6}$/;

function verifyProviderError(error: unknown, rejected: string): string {
  const status = typeof error === "object" && error !== null && "status" in error ? error.status : null;
  if (status === 429) return "Esperá unos segundos antes de intentar otra vez.";
  if (typeof status !== "number" || status === 0 || status >= 500) {
    return "No pudimos comunicarnos con el servicio de seguridad. Intentá de nuevo.";
  }
  return rejected;
}

function newPasswordError(password: string, confirmation: string): string {
  if (!recoveryPassword.safeParse(password).success) return "La contraseña debe tener entre 10 y 128 caracteres.";
  if (password !== confirmation) return "Las contraseñas no coinciden.";
  return "";
}

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.code) {
      case "MFA_REQUIRED": return "Completá la verificación con tu aplicación autenticadora.";
      case "ACCOUNT_RESTRICTED": return "Esta cuenta está restringida. Contactá al soporte para continuar.";
      case "SESSION_REVOKED": return "Esta sesión fue cerrada. Volvé a ingresar.";
      case "STALE_REVISION": return "La reserva cambió en otro dispositivo. Actualizamos la lista: revisá e intentá de nuevo.";
      case "SLOT_CONFLICT": return "Ese horario ya no está disponible. Elegí otro.";
      case "BOOKING_CUTOFF_EXPIRED": return "Ya pasó el plazo límite para modificar esta reserva.";
      case "BOOKING_ALREADY_CANCELLED": return "Esta reserva ya estaba cancelada.";
      case "BOOKING_NOT_OWNED": return "Esta reserva no pertenece a tu cuenta.";
      case "OUTSIDE_BOOKING_HORIZON": return "Esa fecha está fuera del período de reservas.";
      case "PROFESSIONAL_NOT_ELIGIBLE": return "El profesional de esta reserva ya no puede tomar estos servicios.";
      case "BOOKING_QUOTE_EXPIRED": return "La cotización venció. Volvé a cotizar.";
      case "RATE_LIMITED": return "Demasiadas solicitudes. Esperá unos segundos.";
    }
  }
  if (error instanceof TypeError) return "No pudimos conectar con el servidor. Revisá tu conexión e intentá de nuevo.";
  return error instanceof Error ? error.message : "No pudimos completar la operación.";
}

async function goByStatus(router: ReturnType<typeof useRouter>, businessId = "", resume = false, returnTo = "") {
  const status = await clientApi.status();
  if (status.status === "ACTIVE" && returnTo) {
    router.replace(returnTo);
    return;
  }
  const destination = status.status === "ACTIVE" ? resume ? "/reservar" : "/cliente/mis-cosas" :
    status.status === "MFA_SETUP_REQUIRED" ? "/cliente/seguridad/autenticador" :
    status.status === "RECOVERY_CODES_REQUIRED" ? "/cliente/seguridad/codigos" :
    status.status === "RECOVERY_REQUIRED" ? "/cliente/seguridad/autenticador" :
    status.status === "BOOTSTRAP_REQUIRED" ? "/cliente/verificar" : "/cliente/ingresar";
  router.replace(businessHref(destination, businessId, resume ? { resume: "1" } : undefined));
}

export function Registration() {
  const router = useRouter();
  const [form, setForm] = useState({ firstName: "", lastName: "", phone: "+54", password: "", confirmation: "" });
  const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setError("");
    if (!form.firstName.trim()) return setError("Ingresá tu nombre.");
    if (!e164.test(form.phone)) return setError("Usá formato internacional, por ejemplo +54911…");
    if (busy) return;
    const invalid = newPasswordError(form.password, form.confirmation);
    if (invalid) return setError(invalid);
    setBusy(true);
    try {
      const { error: providerError } = await supabase.auth.signUp({ phone: form.phone, password: form.password, options: { channel: "sms" } });
      if (providerError) return setError(verifyProviderError(providerError, "No pudimos iniciar el registro. Revisá el número y la contraseña."));
      sessionStorage.setItem(enrollmentKey, JSON.stringify({ firstName: form.firstName.trim(), lastName: form.lastName.trim(), phone: form.phone }));
      router.push("/cliente/verificar");
    } catch (cause) {
      setError(verifyProviderError(cause, "No pudimos iniciar el registro."));
    } finally { setBusy(false); }
  }
  return <ClientFrame eyebrow="Cuenta global" title="Creá tu cuenta" description="Tu identidad pertenece a YoungKingZ y funciona con todas las barberías que acredites.">
    <form className="stack" onSubmit={submit} noValidate>
      {error && <Message>{error}</Message>}
      <div className="form-grid"><Field label="Nombre" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} autoComplete="given-name" required /><Field label="Apellido (opcional)" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} autoComplete="family-name" /></div>
      <Field label="Teléfono" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\s/g, "") })} inputMode="tel" autoComplete="tel" required />
      <Field label="Contraseña" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete="new-password" required />
      <Field label="Confirmar contraseña" type="password" value={form.confirmation} onChange={(e) => setForm({ ...form, confirmation: e.target.value })} autoComplete="new-password" required />
      <button className="button" disabled={busy}>{busy ? "Solicitando código…" : "Continuar"}</button>
      <p className="form-foot">¿Ya tenés cuenta? <Link href="/cliente/ingresar">Ingresá</Link></p>
    </form>
  </ClientFrame>;
}

export function PhoneVerification() {
  const router = useRouter(); const [phone, setPhone] = useState(""); const [name, setName] = useState({ firstName: "", lastName: "" });
  const [token, setToken] = useState(""); const [password, setPassword] = useState(""); const [busy, setBusy] = useState(false); const [error, setError] = useState(""); const [sent, setSent] = useState(false);
  const [mode, setMode] = useState<"loading" | "registration" | "resume" | "missing" | "error">("loading");
  const [otpVerified, setOtpVerified] = useState(false);
  const [resending, setResending] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");

  useEffect(() => {
    let current = true;
    void (async () => {
      try {
        const { data } = await supabase.auth.getSession();
        const state = data.session ? await clientApi.status() : null;
        if (!current) return;
        if (state?.status === "BOOTSTRAP_REQUIRED") {
          setMode("resume");
          return;
        }
        if (state && state.status !== "PHONE_VERIFICATION_REQUIRED") {
          await goByStatus(router);
          return;
        }
        const raw = sessionStorage.getItem(enrollmentKey);
        if (!raw) {
          setMode("missing");
          return;
        }
        const value = JSON.parse(raw);
        setPhone(value.phone);
        setName(value);
        setMode("registration");
      } catch (cause) {
        if (!current) return;
        setError(errorMessage(cause));
        setMode("error");
      }
    })();
    return () => { current = false; };
  }, [router]);

  async function completeProfile(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (!firstName.trim()) return setError("Ingresá tu nombre.");
    setBusy(true);
    setError("");
    try {
      await clientApi.bootstrap({ firstName: firstName.trim(), ...(lastName.trim() ? { lastName: lastName.trim() } : {}) });
      sessionStorage.removeItem(enrollmentKey);
      router.replace("/cliente/seguridad/autenticador");
    } catch (cause) {
      setError(errorMessage(cause));
    } finally { setBusy(false); }
  }
  async function verify(event: React.FormEvent) {
    event.preventDefault();
    if (busy || resending) return;
    if (!otpVerified && !codePattern.test(token)) return setError("Ingresá los 6 dígitos del SMS.");
    setBusy(true);
    setError("");
    try {
      if (!otpVerified) {
        const confirmed = await supabase.auth.verifyOtp({ phone, token, type: "sms" });
        if (confirmed.error) return setError(verifyProviderError(confirmed.error, "El código no es válido o venció."));
        setOtpVerified(true);
      }
      const signed = await supabase.auth.signInWithPassword({ phone, password });
      if (signed.error) return setError(verifyProviderError(signed.error, "La contraseña no coincide con la registrada."));
      await clientApi.bootstrap({ firstName: name.firstName, ...(name.lastName ? { lastName: name.lastName } : {}) });
      sessionStorage.removeItem(enrollmentKey);
      router.push("/cliente/seguridad/autenticador");
    } catch (cause) { setError(errorMessage(cause)); }
    finally { setBusy(false); }
  }
  async function resend() {
    if (busy || resending || otpVerified) return;
    setError("");
    setSent(false);
    setResending(true);
    try {
      const result = await supabase.auth.resend({ phone, type: "sms" });
      if (result.error) return setError(verifyProviderError(result.error, "Esperá unos segundos antes de reenviar."));
      setSent(true);
    } catch (cause) { setError(verifyProviderError(cause, "No pudimos reenviar el código.")); }
    finally { setResending(false); }
  }
  if (mode === "loading") return <ClientFrame eyebrow="Verificación" title="Verificando tu cuenta"><p role="status">Un momento…</p></ClientFrame>;
  if (mode === "error") return <ClientFrame eyebrow="Verificación" title="No pudimos verificar tu cuenta"><Message>{error}</Message><Link className="button" href="/cliente/ingresar">Volver al ingreso</Link></ClientFrame>;
  if (mode === "missing") return <ClientFrame eyebrow="Verificación" title="Volvé al registro" description="No encontramos un registro activo en esta pestaña."><Link className="button" href="/cliente/registro">Empezar registro</Link></ClientFrame>;
  if (mode === "resume") return <ClientFrame eyebrow="Tu cuenta" title="Completá tu perfil">
    <form className="stack" onSubmit={completeProfile}>
      {error && <Message>{error}</Message>}
      <Field label="Nombre" value={firstName} onChange={(event) => setFirstName(event.target.value)} autoComplete="given-name" required />
      <Field label="Apellido (opcional)" value={lastName} onChange={(event) => setLastName(event.target.value)} autoComplete="family-name" />
      <button className="button" disabled={busy}>{busy ? "Guardando…" : "Continuar"}</button>
    </form>
  </ClientFrame>;
  return <ClientFrame eyebrow="Verificación telefónica" title="Confirmá que sos vos" description={`Enviamos un SMS a ${phone.slice(0, 4)}••••${phone.slice(-3)}. El código vence según la política del proveedor.`}>
    <form className="stack" onSubmit={verify}>
      {error && <Message>{error}</Message>}
      {sent && !otpVerified && <Message kind="success">Enviamos un código nuevo.</Message>}
      {otpVerified
        ? <Message kind="success">Teléfono verificado. Ingresá tu contraseña para continuar.</Message>
        : <Field label="Código SMS" value={token} onChange={(e) => setToken(e.target.value.replace(/\D/g, ""))} inputMode="numeric" autoComplete="one-time-code" required />}
      <Field label="Contraseña registrada" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
      <button className="button" disabled={busy || resending}>{busy ? "Verificando…" : "Verificar y continuar"}</button>
      {!otpVerified && <div className="inline client-links">
        <button type="button" className="link-button" disabled={busy || resending} onClick={resend}>{resending ? "Reenviando…" : "Reenviar"}</button>
        <Link href="/cliente/registro">Cambiar número</Link>
      </div>}
    </form>
  </ClientFrame>;
}

export function AuthenticatorSetup() {
  const router = useRouter();
  const started = useRef(false);
  const [factor, setFactor] = useState<{ id: string; qr: string; secret: string } | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function prepare() {
    setError("");
    try {
      const listed = await supabase.auth.mfa.listFactors();
      if (listed.error) throw listed.error;
      for (const item of listed.data.all.filter((entry) => entry.status === "unverified" && entry.factor_type === "totp")) {
        const discarded = await supabase.auth.mfa.unenroll({ factorId: item.id });
        if (discarded.error) throw discarded.error;
      }
      const enrolled = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: "AgendaTuTurno Cliente" });
      if (enrolled.error) throw enrolled.error;
      setFactor({ id: enrolled.data.id, qr: enrolled.data.totp.qr_code, secret: enrolled.data.totp.secret });
    } catch (cause) { setError(verifyProviderError(cause, "No pudimos preparar tu autenticador.")); }
  }
  useEffect(() => { if (!started.current) { started.current = true; void prepare(); } }, []);

  async function confirm(event: React.FormEvent) {
    event.preventDefault();
    if (!factor || busy) return;
    if (!codePattern.test(code)) return setError("Ingresá los 6 dígitos de tu autenticador.");
    setBusy(true);
    setError("");
    try {
      const challenge = await supabase.auth.mfa.challenge({ factorId: factor.id });
      if (challenge.error) return setError(verifyProviderError(challenge.error, "No pudimos verificar el autenticador. Intentá de nuevo."));
      const verified = await supabase.auth.mfa.verify({ factorId: factor.id, challengeId: challenge.data.id, code });
      if (verified.error) return setError(verifyProviderError(verified.error, "El código no coincide. Esperá el siguiente e intentá otra vez."));
      router.push("/cliente/seguridad/codigos");
    } catch (cause) { setError(verifyProviderError(cause, "No pudimos verificar el código.")); }
    finally { setBusy(false); }
  }
  return <ClientFrame eyebrow="Paso de seguridad" title="Protegé tu historial" description="Escaneá el QR con una aplicación autenticadora. No volveremos a pedir SMS en cada ingreso.">
    <form className="stack" onSubmit={confirm}>
      {error && <Message>{error}</Message>}
      {factor ? <>
        <div className="totp-setup"><img src={factor.qr} alt="Código QR para configurar el autenticador" /><div><span>Clave manual</span><code>{factor.secret}</code></div></div>
        <Field label="Código de 6 dígitos" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} inputMode="numeric" autoComplete="one-time-code" required />
        <button className="button" disabled={busy}>{busy ? "Comprobando…" : "Confirmar autenticador"}</button>
      </> : error ? <button type="button" className="button secondary" onClick={() => void prepare()}>Reintentar</button>
        : <p role="status" className="muted">Preparando autenticador…</p>}
    </form>
  </ClientFrame>;
}

export function RecoveryCodes() {
  const router = useRouter(); const loaded = useRef(false); const [batch, setBatch] = useState<{ batchVersion: number; revision: number; codes: string[] } | null>(null); const [ack, setAck] = useState(false); const [error, setError] = useState(""); const [busy, setBusy] = useState(false); const [copied, setCopied] = useState(false);
  useEffect(() => { if (loaded.current) return; loaded.current = true; void (async () => { try { const status = await clientApi.status(); if (!status.revision) throw new Error("No encontramos el estado de seguridad."); setBatch(await clientApi.issueCodes(status.revision)); } catch (error) { setError(errorMessage(error)); } })(); }, []);
  async function finish() { if (!batch || !ack) return; setBusy(true); try { await clientApi.acknowledgeCodes(batch.batchVersion, batch.revision); router.replace("/cliente/mis-cosas"); } catch (error) { setError(errorMessage(error)); setBusy(false); } }
  async function copy() { if (batch) { await navigator.clipboard.writeText(batch.codes.join("\n")); setCopied(true); setTimeout(() => setCopied(false), 2000); } }
  return <ClientFrame eyebrow="Último paso" title="Guardá tus códigos" description="Cada código sirve una sola vez para recuperar esta misma cuenta si perdés el autenticador."><div className="stack">{error && <Message>{error}</Message>}{batch ? <><div className="recovery-grid" aria-label="Códigos de recuperación">{batch.codes.map((code) => <code key={code}>{code}</code>)}</div><button className="button secondary" onClick={copy}><Copy size={16} /> {copied ? "Copiado!" : "Copiar los ocho"}</button><label className="check-row"><input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} /> Los guardé en un lugar seguro</label><button className="button" disabled={!ack || busy} onClick={finish}>{busy ? "Activando…" : "Activar mi cuenta"}</button></> : !error && <div className="skeleton" />}</div></ClientFrame>;
}

export function ClientLogin({ businessId = "", resume = false }: { businessId?: string; resume?: boolean }) {
  const router = useRouter(); const params = useSearchParams(); const returnTo = clientAccountReturnTo(params.get("returnTo")); const [phone, setPhone] = useState("+54"); const [password, setPassword] = useState(""); const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setError("");
    if (!e164.test(phone) || !password) return setError("Ingresá tu teléfono en formato internacional y contraseña.");
    setBusy(true);
    try {
      const result = await supabase.auth.signInWithPassword({ phone, password });
      if (result.error) return setError(verifyProviderError(result.error, "Teléfono o contraseña incorrectos."));
      const assurance = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (assurance.error) return setError(verifyProviderError(assurance.error, "No pudimos comprobar el estado de seguridad."));
      if (assurance.data.nextLevel === "aal2" && assurance.data.currentLevel !== "aal2") {
        router.push(businessHref("/cliente/seguridad/verificar", businessId, {
          ...(resume ? { resume: "1" } : {}), ...(returnTo ? { returnTo } : {}),
        }));
        return;
      }
      await goByStatus(router, businessId, resume, returnTo);
    } catch (cause) { setError(errorMessage(cause)); }
    finally { setBusy(false); }
  }
  return <ClientFrame eyebrow="Acceso Cliente" title="Volvé a tus cosas" description="Ingresá con teléfono y contraseña. Tu autenticador protege la información privada."><form className="stack" onSubmit={submit}>{error && <Message>{error}</Message>}<Field label="Teléfono" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\s/g, ""))} disabled={!ready} autoComplete="tel" /><Field label="Contraseña" type="password" value={password} onChange={(e) => setPassword(e.target.value)} disabled={!ready} autoComplete="current-password" /><button className="button" disabled={!ready || busy}>{busy ? "Ingresando…" : "Ingresar"}</button><div className="form-foot"><Link href="/cliente/recuperar">Recuperar acceso</Link><span>·</span><Link href="/cliente/registro">Crear cuenta</Link></div></form></ClientFrame>;
}

export function MfaChallenge({ businessId = "", resume = false }: { businessId?: string; resume?: boolean }) {
  const router = useRouter(); const [code, setCode] = useState(""); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const returnTo = clientAccountReturnTo(useSearchParams().get("returnTo"));
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  async function verify(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (!codePattern.test(code)) return setError("Ingresá los 6 dígitos de tu autenticador.");
    setBusy(true);
    setError("");
    try {
      const assurance = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (assurance.error) return setError(verifyProviderError(assurance.error, "No pudimos comprobar el estado de seguridad."));
      if (assurance.data.currentLevel !== "aal2") {
        const factors = await supabase.auth.mfa.listFactors();
        if (factors.error) return setError(verifyProviderError(factors.error, "No pudimos consultar tu autenticador."));
        const factor = factors.data.totp.find((item) => item.status === "verified");
        if (!factor) { router.replace("/cliente/seguridad/autenticador"); return; }
        const challenge = await supabase.auth.mfa.challenge({ factorId: factor.id });
        if (challenge.error) return setError(verifyProviderError(challenge.error, "No pudimos iniciar la verificación. Intentá de nuevo."));
        const result = await supabase.auth.mfa.verify({ factorId: factor.id, challengeId: challenge.data.id, code });
        if (result.error) return setError(verifyProviderError(result.error, "Código incorrecto. Revisá la hora del dispositivo e intentá otra vez."));
      }
      await goByStatus(router, businessId, resume, returnTo);
    } catch (cause) { setError(errorMessage(cause)); }
    finally { setBusy(false); }
  }
  return <ClientFrame eyebrow="Segundo factor" title="Abrí tu autenticador" description="Ingresá el código temporal. Nunca te pediremos que compartas la clave del autenticador."><form className="stack" onSubmit={verify}>{error && <Message>{error}</Message>}<Field label="Código de 6 dígitos" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} disabled={!ready} inputMode="numeric" autoComplete="one-time-code" /><button className="button" disabled={!ready || busy}>{busy ? "Verificando…" : "Verificar"}</button><Link className="form-foot" href="/cliente/recuperar">Perdí acceso al autenticador</Link></form></ClientFrame>;
}

export function RecoveryStart() {
  const router = useRouter();
  const [phone, setPhone] = useState("+54");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setError("");
    if (!e164.test(phone)) return setError("Usá formato internacional, por ejemplo +54911…");
    setBusy(true);
    try {
      const result = await supabase.auth.signInWithOtp({ phone, options: { shouldCreateUser: false } });
      if (result.error && !(result.error.status === 400 || result.error.status === 404 || result.error.status === 422)) {
        return setError(verifyProviderError(result.error, "No pudimos solicitar el código. Intentá de nuevo."));
      }
      sessionStorage.setItem(recoveryKey, phone);
      router.push("/cliente/recuperar/codigo");
    } catch (cause) { setError(verifyProviderError(cause, "No pudimos solicitar el código.")); }
    finally { setBusy(false); }
  }
  return <ClientFrame eyebrow="Recuperación segura" title="Recuperá la cuenta original" description="Usá el SMS y uno de tus códigos de recuperación guardados.">
    <form className="stack" onSubmit={submit}>
      {error && <Message>{error}</Message>}
      <Field label="Teléfono" type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\s/g, ""))} />
      <button className="button" disabled={busy}>{busy ? "Solicitando…" : "Enviar código"}</button>
      <p className="muted">Si perdiste teléfono, autenticador y códigos, solicitá recuperación asistida.</p>
    </form>
  </ClientFrame>;
}

export function RecoveryComplete() {
  const router = useRouter();
  const [phone, setPhone] = useState<string | null>(null);
  const [form, setForm] = useState({ otp: "", recoveryCode: "", password: "", confirmation: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const attempt = useRef<{ id: string; recoveryCode: string; password: string } | null>(null);
  useEffect(() => setPhone(sessionStorage.getItem(recoveryKey) ?? ""), []);
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy || !phone) return;
    setError("");
    const invalid = newPasswordError(form.password, form.confirmation);
    if (invalid) return setError(invalid);
    const recoveryCode = form.recoveryCode.trim();
    if (!completeClientRecoverySchema.shape.recoveryCode.safeParse(recoveryCode).success) return setError("Ingresá uno de los códigos de recuperación que guardaste.");
    if (!otpVerified && !codePattern.test(form.otp)) return setError("Ingresá los 6 dígitos del SMS.");
    setBusy(true);
    try {
      if (!otpVerified) {
        const verified = await supabase.auth.verifyOtp({ phone, token: form.otp, type: "sms" });
        if (verified.error) return setError(verifyProviderError(verified.error, "El código SMS no es válido o venció."));
        setOtpVerified(true);
      }
      if (attempt.current?.recoveryCode !== recoveryCode || attempt.current.password !== form.password) {
        attempt.current = { id: crypto.randomUUID(), recoveryCode, password: form.password };
      }
      await clientApi.recover(recoveryCode, form.password, attempt.current.id);
      sessionStorage.removeItem(recoveryKey);
      await supabase.auth.signOut({ scope: "local" });
      router.replace("/cliente/ingresar?recovered=1");
    } catch (cause) { setError(errorMessage(cause)); }
    finally { setBusy(false); }
  }
  if (phone === null) return <ClientFrame eyebrow="Recuperación" title="Confirmá tu recuperación"><p role="status">Consultando la solicitud…</p></ClientFrame>;
  if (!phone) return <ClientFrame eyebrow="Recuperación" title="Iniciá de nuevo" description="No encontramos una solicitud activa."><Link className="button" href="/cliente/recuperar">Solicitar código</Link></ClientFrame>;
  return <ClientFrame eyebrow="Doble prueba" title="Confirmá tu recuperación" description="Si la cuenta existe, vas a recibir un SMS. Usalo con uno de tus códigos de recuperación.">
    <form className="stack" onSubmit={submit}>
      {error && <Message>{error}</Message>}
      {otpVerified ? <Message kind="success">Código SMS verificado.</Message> : <Field label="Código SMS" value={form.otp} onChange={(e) => setForm({ ...form, otp: e.target.value.replace(/\D/g, "") })} inputMode="numeric" autoComplete="one-time-code" />}
      <Field label="Código de recuperación" value={form.recoveryCode} onChange={(e) => setForm({ ...form, recoveryCode: e.target.value })} />
      <Field label="Nueva contraseña" type="password" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
      <Field label="Confirmar contraseña" type="password" autoComplete="new-password" value={form.confirmation} onChange={(e) => setForm({ ...form, confirmation: e.target.value })} />
      <button className="button" disabled={busy}>{busy ? "Protegiendo cuenta…" : "Recuperar mi cuenta"}</button>
    </form>
  </ClientFrame>;
}

export function ClientPrivateNav({ current, businessId = "" }: { current: "things" | "account" | "reservations"; businessId?: string }) {
  return (
    <nav className="client-private-nav" aria-label="Cuenta Cliente">
      <Link aria-current={current === "things" ? "page" : undefined} href={businessHref("/cliente/mis-cosas", businessId)}>Actividad</Link>
      <Link aria-current={current === "reservations" ? "page" : undefined} href={businessHref("/cliente/mis-reservas", businessId)}>Turnos</Link>
      <Link aria-current={current === "account" ? "page" : undefined} href={businessHref("/cliente/cuenta", businessId)}>Mi cuenta</Link>
    </nav>
  );
}

export function ClientThings({ businessId = "" }: { businessId?: string }) {
  const router = useRouter();
  const [me, setMe] = useState<Awaited<ReturnType<typeof clientApi.me>> | null>(null);
  const [links, setLinks] = useState<Awaited<ReturnType<typeof clientApi.links>>>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    void Promise.all([clientApi.me(), clientApi.links()]).then(([identity, relationships]) => {
      setMe(identity);
      setLinks(relationships.filter(item => !businessId || item.businessId === businessId));
    }).catch((error) => {
      setError(errorMessage(error));
      if (error instanceof ApiError && (error.status === 401 || error.code === "MFA_REQUIRED")) {
        router.replace(clientAccountAuthHref(error.code === "MFA_REQUIRED" ? "mfa" : "login", businessHref("/cliente/mis-cosas", businessId)));
      }
    });
  }, [businessId, router]);

  return (
    <main className="client-private">
      <ClientPrivateNav current="things" businessId={businessId} />
      <section className="client-private-content">
        <h1>Mis turnos y solicitudes</h1>
        {error && <Message>{error}</Message>}
        {!error && !me && <p role="status" className="muted">Cargando tu cuenta…</p>}
        {me && (
          <div className="client-things">
            <div className="client-things-greeting">
              <span><strong>Hola, {me.person.firstName}</strong><small>{me.verifiedPhone}</small></span>
              <Link href={businessHref("/cliente/cuenta", businessId)} className="button secondary">Mi perfil</Link>
            </div>
            <ClientReservations mode="next" businessId={businessId} />
            <ClientOrders links={links} preferredBusinessId={businessId} />
            {links.length > 0 && <section className="client-section" aria-labelledby="client-links">
              <h2 id="client-links">Barberías acreditadas</h2>
              <ul className="relationship-grid">{links.map((link) => <li key={link.id}>{link.businessName}</li>)}</ul>
            </section>}
          </div>
        )}
      </section>
    </main>
  );
}

type PhoneAttempt = {
  phone: string;
  authUserId: string;
  revision: number;
  expiresAt: number;
  sent: boolean;
};

const phoneChangeKey = "ykz-client-phone-change";

export function ClientAccount({ businessId = "" }: { businessId?: string }) {
  const router = useRouter();
  const [me, setMe] = useState<Awaited<ReturnType<typeof clientApi.me>> | null>(null);
  const [security, setSecurity] = useState<Awaited<ReturnType<typeof clientApi.security>> | null>(null);
  const [sessions, setSessions] = useState<Awaited<ReturnType<typeof clientApi.sessions>>["items"]>([]);
  const [error, setError] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [phoneMessage, setPhoneMessage] = useState("");
  const [phone, setPhone] = useState("");
  const [sms, setSms] = useState("");
  const [totp, setTotp] = useState("");
  const [phoneAttempt, setPhoneAttempt] = useState<PhoneAttempt | null>(null);
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [phoneBusy, setPhoneBusy] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwords, setPasswords] = useState({ current: "", next: "", confirmation: "" });

  async function load() {
    try {
      const [identity, secure, active] = await Promise.all([clientApi.me(), clientApi.security(), clientApi.sessions()]);
      setMe(identity);
      setSecurity(secure);
      setSessions(active.items);
      setError("");
    } catch (cause) {
      setError(errorMessage(cause));
      if (cause instanceof ApiError && (cause.status === 401 || cause.code === "MFA_REQUIRED")) {
        router.replace(clientAccountAuthHref(cause.code === "MFA_REQUIRED" ? "mfa" : "login", businessHref("/cliente/cuenta", businessId)));
      }
    }
  }

  function savePhoneAttempt(attempt: PhoneAttempt | null) {
    setPhoneAttempt(attempt);
    if (attempt) sessionStorage.setItem(phoneChangeKey, JSON.stringify(attempt));
    else sessionStorage.removeItem(phoneChangeKey);
  }

  useEffect(() => {
    void load();
    void (async () => {
      try {
        const stored = sessionStorage.getItem(phoneChangeKey);
        if (!stored) return;
        const attempt = JSON.parse(stored) as PhoneAttempt;
        const { data, error } = await supabase.auth.getUser();
        if (error) return;
        if (!data.user || data.user.id !== attempt.authUserId || !e164.test(attempt.phone)) {
          savePhoneAttempt(null);
          return;
        }
        const providerConfirmed = data.user.phone?.replace(/^\+?/, "+") === attempt.phone;
        if (!providerConfirmed && attempt.expiresAt <= Date.now()) {
          savePhoneAttempt(null);
          return;
        }
        setPhone(attempt.phone);
        setPhoneAttempt(attempt);
        setPhoneVerified(providerConfirmed);
      } catch {
        setPhoneError("No pudimos recuperar el cambio de teléfono de esta pestaña.");
      }
    })();
  }, []);

  async function beginPhone(event: React.FormEvent) {
    event.preventDefault();
    if (!security || phoneBusy) return;
    if (!e164.test(phone)) return setPhoneError("Usá el número con el código de país, por ejemplo +54911…");
    setPhoneBusy(true);
    setPhoneError("");
    setPhoneMessage("");
    try {
      const { data, error: userError } = await supabase.auth.getUser();
      if (userError || !data.user) {
        setPhoneError(verifyProviderError(userError, "Volvé a ingresar para cambiar tu número."));
        return;
      }
      const start = await clientApi.startPhoneChange(phone, security.revision);
      const attempt = {
        phone,
        authUserId: data.user.id,
        revision: security.revision,
        expiresAt: Date.now() + start.expiresInSeconds * 1000,
        sent: false,
      };
      savePhoneAttempt(attempt);
      const result = await supabase.auth.updateUser({ phone });
      if (result.error) {
        setPhoneError(verifyProviderError(result.error, "No pudimos enviar el SMS a este número. Verificá el número e intentá de nuevo."));
        return;
      }
      savePhoneAttempt({ ...attempt, sent: true });
      setPhoneMessage("Ingresá el código del número nuevo. El anterior sigue vigente hasta confirmar el cambio.");
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 409) setPhoneError("Hay un cambio pendiente. Retomalo con el mismo número o esperá a que venza.");
      else setPhoneError(errorMessage(cause));
    } finally { setPhoneBusy(false); }
  }

  async function finishPhone(event: React.FormEvent) {
    event.preventDefault();
    if (phoneBusy || !phoneAttempt) return;
    setPhoneError("");
    setPhoneMessage("");
    if (!phoneVerified && !codePattern.test(sms)) return setPhoneError("Ingresá los 6 dígitos del SMS.");
    setPhoneBusy(true);
    try {
      if (!phoneVerified) {
        const verified = await supabase.auth.verifyOtp({ phone: phoneAttempt.phone, token: sms, type: "phone_change" });
        if (verified.error) return setPhoneError(verifyProviderError(verified.error, "El código SMS no es válido o venció."));
        setPhoneVerified(true);
      }
      const assurance = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (assurance.error) return setPhoneError(verifyProviderError(assurance.error, "No pudimos comprobar el estado de seguridad."));
      if (assurance.data.currentLevel !== "aal2") {
        if (!codePattern.test(totp)) return setPhoneError("Ingresá los 6 dígitos de tu autenticador.");
        const listed = await supabase.auth.mfa.listFactors();
        if (listed.error) return setPhoneError(verifyProviderError(listed.error, "No pudimos consultar tu autenticador."));
        const factor = listed.data.totp.find((item) => item.status === "verified");
        if (!factor) return setPhoneError("No encontramos tu autenticador. Recuperá el acceso antes de confirmar.");
        const challenge = await supabase.auth.mfa.challenge({ factorId: factor.id });
        if (challenge.error) return setPhoneError(verifyProviderError(challenge.error, "No pudimos iniciar la verificación."));
        const result = await supabase.auth.mfa.verify({ factorId: factor.id, challengeId: challenge.data.id, code: totp });
        if (result.error) return setPhoneError(verifyProviderError(result.error, "El código del autenticador no coincide."));
      }
      await clientApi.confirmPhoneChange(phoneAttempt.revision);
      savePhoneAttempt(null);
      setPhoneVerified(false);
      setPhone("");
      setSms("");
      setTotp("");
      setPhoneMessage("El teléfono se actualizó. Cerramos las otras sesiones.");
      await load();
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 409) setPhoneError("El intento de cambio venció o cambió en otra sesión. Si ya confirmaste el SMS, contactá al soporte para recuperar el acceso.");
      else setPhoneError(errorMessage(cause));
    } finally { setPhoneBusy(false); }
  }

  async function revoke(scope: "OTHERS" | "ALL") {
    try {
      await clientApi.revokeSessions(scope);
      if (scope === "ALL") {
        await supabase.auth.signOut({ scope: "local" });
        router.replace("/cliente/ingresar");
      } else await load();
    } catch (cause) { setError(errorMessage(cause)); }
  }

  async function changePassword(event: React.FormEvent) {
    event.preventDefault();
    if (!security || passwordBusy) return;
    setPasswordError("");
    const invalid = newPasswordError(passwords.next, passwords.confirmation);
    if (invalid) return setPasswordError(invalid);
    if (passwords.current === passwords.next) return setPasswordError("Elegí una contraseña diferente de la actual.");
    const values = changeClientPasswordSchema.safeParse({
      currentPassword: passwords.current,
      newPassword: passwords.next,
      expectedRevision: security.revision,
    });
    if (!values.success) return setPasswordError("La contraseña actual debe tener entre 10 y 128 caracteres.");
    setPasswordBusy(true);
    try {
      await clientApi.changePassword(values.data.currentPassword, values.data.newPassword, values.data.expectedRevision);
      await supabase.auth.signOut({ scope: "local" });
      router.replace("/cliente/ingresar?passwordChanged=1");
    } catch (cause) {
      if (cause instanceof ApiError && cause.code === "EXTERNAL_OUTCOME_UNKNOWN") {
        setPasswordError("No pudimos comprobar el cambio. Verificá con cuál contraseña podés ingresar antes de intentar otro cambio.");
      } else if (cause instanceof ApiError && cause.status === 403) setPasswordError("No pudimos verificar la contraseña actual.");
      else setPasswordError(errorMessage(cause));
    } finally { setPasswordBusy(false); }
  }

  return (
    <main className="client-private">
      <ClientPrivateNav current="account" businessId={businessId} />
      <section className="client-private-content">
        <h1>Mi cuenta</h1>
        {error && <Message>{error}</Message>}
        {me && <section className="client-section">
          <div className="account-title"><UserRound aria-hidden="true" /><div><strong>{me.person.firstName} {me.person.lastName}</strong><span>{me.verifiedPhone}</span></div></div>
        </section>}
        {!me && !error && <p role="status" className="muted">Verificando tu seguridad…</p>}
        {me && <>
        <section className="client-section" aria-labelledby="client-phone-title">
          <h2 id="client-phone-title">Cambiar teléfono</h2>
          {phoneError && <Message>{phoneError}</Message>}
          {phoneMessage && <Message kind="success">{phoneMessage}</Message>}
          {!phoneVerified && <form className="inline-sensitive" onSubmit={beginPhone}>
            <Field label="Nuevo teléfono" type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\s/g, ""))} placeholder="+54911…" disabled={phoneBusy || Boolean(phoneAttempt && phoneAttempt.expiresAt > Date.now())} />
            <button className="button secondary" disabled={!security || phoneBusy || !e164.test(phone)}>
              <Smartphone size={16} aria-hidden="true" />{phoneAttempt ? "Solicitar otro SMS" : "Verificar nuevo número"}
            </button>
          </form>}
          {phoneAttempt && <form className="stack compact-form" onSubmit={finishPhone}>
            {!phoneVerified && <Field label="Código SMS del nuevo número" value={sms} onChange={(e) => setSms(e.target.value.replace(/\D/g, ""))} inputMode="numeric" autoComplete="one-time-code" />}
            <Field label="Código del autenticador" value={totp} onChange={(e) => setTotp(e.target.value.replace(/\D/g, ""))} inputMode="numeric" />
            <button className="button" disabled={phoneBusy || (!phoneVerified && !codePattern.test(sms))}>{phoneBusy ? "Procesando…" : "Confirmar cambio"}</button>
          </form>}
        </section>
        <section className="client-section" aria-labelledby="client-password-title">
          <h2 id="client-password-title">Cambiar contraseña</h2>
          {passwordError && <Message>{passwordError}</Message>}
          <form className="stack compact-form" onSubmit={changePassword}>
            <Field label="Contraseña actual" type="password" value={passwords.current} onChange={(e) => setPasswords({ ...passwords, current: e.target.value })} autoComplete="current-password" required />
            <Field label="Nueva contraseña" type="password" value={passwords.next} onChange={(e) => setPasswords({ ...passwords, next: e.target.value })} autoComplete="new-password" required />
            <Field label="Confirmar nueva contraseña" type="password" value={passwords.confirmation} onChange={(e) => setPasswords({ ...passwords, confirmation: e.target.value })} autoComplete="new-password" required />
            <button className="button secondary" disabled={passwordBusy || !security}>{passwordBusy ? "Cambiando contraseña…" : "Cambiar y cerrar sesiones"}</button>
          </form>
        </section>
        <section className="client-section" aria-labelledby="client-sessions-title">
          <h2 id="client-sessions-title">Sesiones</h2>
          <div className="session-list">{sessions.map((session) => <div className={session.current ? "session-row current" : "session-row"} key={session.id}>
            <div><strong>{session.current ? "Este dispositivo" : "Sesión activa"}</strong><p>Última actividad: {new Date(session.lastSeenAt).toLocaleString("es-AR")}</p></div>
            <span className="yk-pill">{session.current ? "ACTUAL" : "ACTIVA"}</span>
          </div>)}</div>
          <div className="session-actions">
            <button className="button ghost" disabled={!me} onClick={() => void revoke("OTHERS")}>Cerrar otras sesiones</button>
            <button className="button danger" disabled={!me} onClick={() => void revoke("ALL")}><LogOut size={16} aria-hidden="true" />Cerrar todas</button>
          </div>
        </section>
        </>}
      </section>
    </main>
  );
}
