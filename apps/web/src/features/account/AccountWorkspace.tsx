"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Button, ErrorState, Field, SuccessState, StatusPill, Summary } from "@youngkingz/ui";
import { useStaffAccess } from "@/components/AppShell";
import { api, ApiError } from "@/lib/api/client";
import { createClient } from "@/lib/supabase/client";
import { createStaffProofClient } from "@/features/auth/staff-password";
import { useRouter } from "next/navigation";
import { PersonalWorkspaceHeader } from "./PersonalWorkspaceHeader";
import "./barber-account.css";

type Me = { firstName: string; lastName?: string | null; phone?: string | null; email: string; accountStatus: string; revision: number };
type Session = { id: string; current: boolean; createdAt: string; lastSeenAt: string; expiresAt: string; revokedAt?: string; revokedReason?: string };
type SessionPage = { items: Session[]; nextCursor?: string | null };
type Tab = "PROFILE" | "SECURITY" | "SESSIONS";
type ConfirmAction = "OTHERS" | "ALL" | "COMPROMISED" | null;

const dateTime = (value: string) => new Intl.DateTimeFormat("es-AR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));

export function AccountWorkspace() {
  const staff = useStaffAccess()?.context;
  const barber = staff?.role === "BARBER";
  const [me, setMe] = useState<Me>();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>();
  const [history, setHistory] = useState<Session[]>([]);
  const [historyCursor, setHistoryCursor] = useState<string | null>();
  const [tab, setTab] = useState<Tab>("PROFILE");
  const [editing, setEditing] = useState(false);
  const [profile, setProfile] = useState({ firstName: "", lastName: "", phone: "" });
  const [newEmail, setNewEmail] = useState("");
  const [pendingEmail, setPendingEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction>(null);
  const router = useRouter();

  async function loadIdentity() {
    const identity = await api<Me>("/v1/iam/me");
    setMe(identity);
    setProfile({ firstName: identity.firstName, lastName: identity.lastName ?? "", phone: identity.phone ?? "" });
    const auth = await createClient().auth.getUser();
    setPendingEmail(String((auth.data.user as { new_email?: string } | null)?.new_email ?? ""));
  }

  async function loadSessions(cursor?: string, append = false) {
    const page = await api<SessionPage>(`/v1/iam/access-sessions?view=ACTIVE&limit=6${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`);
    setSessions((value) => append ? [...value, ...page.items] : page.items);
    setNextCursor(page.nextCursor ?? null);
  }

  async function loadHistory(cursor?: string, append = false) {
    const page = await api<SessionPage>(`/v1/iam/access-sessions?view=HISTORY&limit=6${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`);
    setHistory((value) => append ? [...value, ...page.items] : page.items);
    setHistoryCursor(page.nextCursor ?? null);
  }

  useEffect(() => {
    Promise.all([loadIdentity(), loadSessions()]).catch((error) => setError(error instanceof ApiError ? error.message : "No pudimos cargar tu cuenta."));
  }, []);

  function clearFeedback() { setError(""); setMessage(""); }

  async function saveProfile(event: React.FormEvent) {
    event.preventDefault();
    if (!me) return;
    clearFeedback();
    setBusy(true);
    try {
      await api("/v1/iam/me", { method: "PATCH", operationId: crypto.randomUUID(), body: JSON.stringify({ firstName: profile.firstName, lastName: profile.lastName || null, phone: profile.phone || null, revision: me.revision }) });
      await loadIdentity();
      setEditing(false);
      setMessage("Tus datos personales se actualizaron.");
    } catch (error) {
      setError(error instanceof ApiError && error.code === "STALE_REVISION" ? "Tus datos cambiaron en otra pestaña. Los actualizamos para que puedas revisar de nuevo." : error instanceof ApiError ? error.message : "No pudimos guardar tus datos.");
      await loadIdentity().catch(() => undefined);
    } finally { setBusy(false); }
  }

  async function changeEmail(event: React.FormEvent) {
    event.preventDefault();
    if (!me) return;
    clearFeedback();
    const normalized = newEmail.trim().toLowerCase();
    if (normalized === me.email.toLowerCase()) { setError("El nuevo correo debe ser diferente del correo actual."); return; }
    setBusy(true);
    try {
      const { data, error: supaError } = await createClient().auth.updateUser({ email: normalized }, { emailRedirectTo: `${window.location.origin}/auth/confirm?next=/account` });
      if (supaError) throw supaError;
      setPendingEmail(String((data.user as { new_email?: string } | null)?.new_email ?? normalized));
      setNewEmail("");
      setMessage("Cambio pendiente de verificación. Tu correo actual seguirá visible hasta que Supabase confirme el nuevo.");
    } catch (error) { setError(error instanceof Error ? error.message : "No pudimos solicitar el cambio de correo."); }
    finally { setBusy(false); }
  }

  async function changePassword(event: React.FormEvent) {
    event.preventDefault();
    if (!me) return;
    clearFeedback();
    if (newPassword.length < 10) { setError("La contraseña nueva debe tener al menos 10 caracteres."); return; }
    if (newPassword !== confirmPassword) { setError("La confirmación no coincide con la contraseña nueva."); return; }
    setBusy(true);
    try {
      const supabase = createClient();
      const proof = createStaffProofClient();
      try {
        const { data: { session } } = await supabase.auth.getSession();
        const verified = await proof.auth.signInWithPassword({ email: me.email, password: currentPassword });
        if (verified.error?.code === "invalid_credentials") { setError("La contraseña actual no es válida."); return; }
        if (verified.error) throw verified.error;
        if (verified.data.user?.id !== session?.user.id) { setError("Tu sesión cambió. Volvé a ingresar."); return; }
      } finally {
        await proof.auth.signOut({ scope: "local" });
      }
      const changed = await supabase.auth.updateUser({ password: newPassword, current_password: currentPassword });
      if (changed.error) throw changed.error;
      setCurrentPassword(""); setNewPassword(""); setConfirmPassword("");
      setMessage("Contraseña actualizada. Las demás sesiones fueron cerradas.");
      await loadSessions().catch(() => setError("No pudimos actualizar la lista de sesiones. Volvé a consultarla."));
    } catch (error) { setError(error instanceof ApiError ? error.message : error instanceof Error ? error.message : "No pudimos actualizar la contraseña."); }
    finally { setBusy(false); }
  }

  async function executeConfirmed() {
    const action = confirmAction;
    if (!action) return;
    setConfirmAction(null);
    clearFeedback();
    setBusy(true);
    try {
      const supabase = createClient();
      if (action === "COMPROMISED") {
        await api("/v1/iam/account-security/compromised", { method: "POST" });
        await supabase.auth.signOut({ scope: "global" });
        router.replace("/recover");
        return;
      }
      await api("/v1/iam/access-sessions/terminate", { method: "POST", body: JSON.stringify({ scope: action }) });
      if (action === "OTHERS") {
        await loadSessions();
        setMessage("Las otras sesiones fueron cerradas. Esta sesión sigue activa.");
      } else {
        await supabase.auth.signOut({ scope: "local" });
        router.replace("/login?reason=expired");
      }
    } catch (error) { setError(error instanceof ApiError ? error.message : "No pudimos completar la operación de seguridad."); }
    finally { setBusy(false); }
  }

  const profileDirty = Boolean(me) && (profile.firstName !== me!.firstName || profile.lastName !== (me!.lastName ?? "") || profile.phone !== (me!.phone ?? ""));

  return (
    <div className={`content account-content${barber ? " personal-workspace barber-account" : ""}`}>
      {barber ? <PersonalWorkspaceHeader title="Mi cuenta" backHref="/mas" backLabel="Más" /> : <header className="page-header">
        <div>
          <span className="eyebrow">Identidad y seguridad</span>
          <h1 className="page-title">Mi cuenta</h1>
          <p>Administrá tus datos, credenciales y sesiones desde un único lugar.</p>
        </div>
        {me && <StatusPill tone="positive">Cuenta activa</StatusPill>}
      </header>}

      <nav className="subnav" aria-label="Secciones de Mi cuenta">
        {([["PROFILE", "Mis datos"], ["SECURITY", "Acceso y seguridad"], ["SESSIONS", "Mis sesiones"]] as [Tab, string][]).map(([value, label]) => (
          <button key={value} className={tab === value ? "active" : ""} aria-current={tab === value ? "page" : undefined} onClick={() => { setTab(value); clearFeedback(); }}>{label}</button>
        ))}
      </nav>

      {error && <ErrorState title="Error de cuenta" message={error} />}
      {message && <SuccessState title="Operación registrada" message={message} />}

      {tab === "PROFILE" && <ProfileSection me={me} profile={profile} setProfile={setProfile} editing={editing} setEditing={setEditing} busy={busy} dirty={profileDirty} onSave={saveProfile} barber={barber} />}
      {tab === "PROFILE" && barber && staff && !editing && <BarberAccountDestinations capabilities={staff.capabilities} />}
      {tab === "SECURITY" && <SecuritySection me={me} busy={busy} newEmail={newEmail} setNewEmail={setNewEmail} pendingEmail={pendingEmail} currentPassword={currentPassword} setCurrentPassword={setCurrentPassword} newPassword={newPassword} setNewPassword={setNewPassword} confirmPassword={confirmPassword} setConfirmPassword={setConfirmPassword} onEmail={changeEmail} onPassword={changePassword} _onCompromised={() => setConfirmAction("COMPROMISED")} />}
      {tab === "SESSIONS" && <SessionsSection sessions={sessions} nextCursor={nextCursor} history={history} _historyCursor={historyCursor} busy={busy} onRefresh={() => loadSessions()} onMore={() => nextCursor && loadSessions(nextCursor, true)} onHistory={() => loadHistory().catch(() => setError("No pudimos cargar el historial de sesiones."))} _onMoreHistory={() => historyCursor && loadHistory(historyCursor, true)} onOthers={() => setConfirmAction("OTHERS")} onAll={() => setConfirmAction("ALL")} />}
      {confirmAction && <ConfirmDialog action={confirmAction} onCancel={() => setConfirmAction(null)} onConfirm={executeConfirmed} />}
    </div>
  );
}

function ProfileSection({ me, profile, setProfile, editing, setEditing, busy, dirty, onSave, barber }: { me?: Me; profile: { firstName: string; lastName: string; phone: string }; setProfile: (value: { firstName: string; lastName: string; phone: string }) => void; editing: boolean; setEditing: (value: boolean) => void; busy: boolean; dirty: boolean; onSave: (event: React.FormEvent) => void; barber: boolean }) {
  const displayName = me ? `${me.firstName} ${me.lastName ?? ""}`.trim() : "Cargando…";
  const initials = me ? [me.firstName, me.lastName].filter(Boolean).map((name) => name?.trim().at(0)).join("").toLocaleUpperCase("es-AR") : "";
  return (
    <section className="account-panel">
      {barber && me && <div className="barber-account-identity">
        <span className="barber-account-avatar" aria-hidden="true">{initials}</span>
        <div><h2>{displayName}</h2><p>Barbero</p></div>
        {me.accountStatus === "ACTIVE" && <StatusPill tone="positive">Cuenta activa</StatusPill>}
      </div>}
      <div className="section-head">
        <div>
          <h2>Mis datos</h2>
          {!barber && <p className="muted">Información personal permitida. Los identificadores internos no se muestran ni se editan.</p>}
        </div>
        {!editing && <Button className="secondary" disabled={!me || busy} onClick={() => setEditing(true)}>Editar datos</Button>}
      </div>
      {editing ? (
        <form className="stack" onSubmit={onSave}>
          <div className="form-grid">
            <Field label="Nombre" required value={profile.firstName} onChange={(event) => setProfile({ ...profile, firstName: event.target.value })} />
            <Field label="Apellido" value={profile.lastName} onChange={(event) => setProfile({ ...profile, lastName: event.target.value })} />
            <Field label="Teléfono" className="wide" autoComplete="tel" value={profile.phone} onChange={(event) => setProfile({ ...profile, phone: event.target.value })} />
          </div>
          <div className="form-actions">
            <button type="button" className="button ghost" onClick={() => { setEditing(false); setProfile({ firstName: me?.firstName ?? "", lastName: me?.lastName ?? "", phone: me?.phone ?? "" }); }}>Cancelar</button>
            <Button disabled={busy || !dirty}>{busy ? "Guardando…" : "Guardar cambios"}</Button>
          </div>
        </form>
      ) : (
        <Summary items={[
          ...(!barber ? [{ label: "Nombre", value: displayName }] : []),
          { label: "Correo verificado", value: me?.email ?? "—" },
          { label: "Teléfono", value: me?.phone || "No informado" },
        ]} />
      )}
    </section>
  );
}

function BarberAccountDestinations({ capabilities }: { capabilities: string[] }) {
  const destinations = [
    { capability: "schedules.self.read", href: "/account/schedule", label: "Mi horario" },
    { capability: "staff-services.self.read", href: "/account/services", label: "Mis servicios" },
    { capability: "economy.self.read", href: "/account/economia", label: "Mi economía" },
  ].filter(({ capability }) => capabilities.includes(capability));
  if (!destinations.length) return null;
  return <section className="personal-workspace-section" aria-label="Actividad profesional">
    <ul className="personal-workspace-stack">{destinations.map(({ href, label }) => <li key={href}>
      <Link href={href} className="personal-workspace-row personal-workspace-link"><strong>{label}</strong><ChevronRight size={17} aria-hidden="true" /></Link>
    </li>)}</ul>
  </section>;
}

function SecuritySection({ me, busy, newEmail, setNewEmail, pendingEmail, currentPassword, setCurrentPassword, newPassword, setNewPassword, confirmPassword, setConfirmPassword, onEmail, onPassword, _onCompromised }: { me?: Me; busy: boolean; newEmail: string; setNewEmail: (v: string) => void; pendingEmail: string; currentPassword: string; setCurrentPassword: (v: string) => void; newPassword: string; setNewPassword: (v: string) => void; confirmPassword: string; setConfirmPassword: (v: string) => void; onEmail: (e: React.FormEvent) => void; onPassword: (e: React.FormEvent) => void; _onCompromised: () => void }) {
  const sameEmail = Boolean(me && newEmail.trim() && newEmail.trim().toLowerCase() === me.email.toLowerCase());
  return (
    <div className="account-stack">
      <section className="account-panel">
        <div className="section-head">
          <div>
            <h2>Cambiar correo</h2>
            <p className="muted">El correo principal no cambia hasta completar la verificación del proveedor.</p>
          </div>
        </div>
        <div className="current-value"><span>Correo actual verificado</span><strong>{me?.email ?? "Cargando…"}</strong></div>
        {pendingEmail && <div className="notice">Cambio pendiente de verificación: <strong>{pendingEmail}</strong></div>}
        <form className="stack compact-form" onSubmit={onEmail}>
          <Field label="Nuevo correo" type="email" autoComplete="email" placeholder="nombre@ejemplo.com" value={newEmail} onChange={(event) => setNewEmail(event.target.value)} required />
          {sameEmail && <small className="field-error">El nuevo correo debe ser diferente del correo actual.</small>}
          <Button disabled={busy || !newEmail.trim() || sameEmail}>{busy ? "Solicitando…" : "Solicitar cambio"}</Button>
        </form>
      </section>
      <section className="account-panel">
        <div className="section-head">
          <div>
            <h2>Cambiar contraseña</h2>
            <p className="muted">Primero comprobamos tu identidad. Después cerramos las otras sesiones.</p>
          </div>
        </div>
        <form className="stack compact-form" onSubmit={onPassword}>
          <Field label="Contraseña actual" type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} required />
          <Field label="Contraseña nueva" type="password" autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required minLength={10} />
          <Field label="Confirmar contraseña" type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required />
          <Button disabled={busy || newPassword.length < 10 || newPassword !== confirmPassword}>{busy ? "Actualizando…" : "Actualizar contraseña"}</Button>
        </form>
      </section>
    </div>
  );
}

function SessionsSection({ sessions, nextCursor, history, _historyCursor, busy, onRefresh, onMore, onHistory, _onMoreHistory, onOthers, onAll }: { sessions: Session[]; nextCursor?: string | null; history: Session[]; _historyCursor?: string | null; busy: boolean; onRefresh: () => void; onMore: () => void; onHistory: () => void; _onMoreHistory: () => void; onOthers: () => void; onAll: () => void }) {
  return (
    <section className="account-panel">
      <div className="section-head">
        <div>
          <h2>Mis sesiones</h2>
          <p className="muted">La actividad indica la última verificación conocida; no inferimos ubicación ni dispositivo.</p>
        </div>
        <button className="link-button" onClick={onRefresh}>Actualizar</button>
      </div>
      {sessions.length ? (
        <div className="session-list">
          {sessions.map((session) => (
            <article className={`session-row ${session.current ? "current" : ""}`} key={session.id}>
              <div>
                <strong>{session.current ? "Esta sesión" : "Otra sesión vigente"}</strong>
                <p>Última actividad conocida: {dateTime(session.lastSeenAt)}</p>
              </div>
              <StatusPill tone={session.current ? "positive" : "neutral"}>{session.current ? "Actual" : "Vigente"}</StatusPill>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-compact">
          <h3>Sin sesiones adicionales</h3>
          <p>No hay otra sesión operativa vigente.</p>
        </div>
      )}
      {nextCursor && <button className="button ghost" onClick={onMore}>Ver más sesiones</button>}
      <div className="session-actions">
        <button className="button secondary" disabled={busy || sessions.filter((item) => !item.current).length === 0} onClick={onOthers}>Cerrar otras sesiones</button>
        <button className="button danger" disabled={busy} onClick={onAll}>Cerrar todas</button>
      </div>
      <details className="history-disclosure" onToggle={(event) => { if (event.currentTarget.open && !history.length) onHistory(); }}>
        <summary>Historial terminado</summary>
        <div className="session-list">
          {history.map((session) => (
            <article className="session-row" key={session.id}>
              <div>
                <strong>{session.revokedAt ? "Sesión cerrada" : "Sesión vencida"}</strong>
                <p>Última actividad conocida: {dateTime(session.lastSeenAt)}</p>
              </div>
              <StatusPill>{session.revokedAt ? "Cerrada" : "Vencida"}</StatusPill>
            </article>
          ))}
        </div>
      </details>
    </section>
  );
}

function ConfirmDialog({ action, onCancel, onConfirm }: { action: Exclude<ConfirmAction, null>; onCancel: () => void; onConfirm: () => void }) {
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onCancel(); }} onKeyDown={(event) => { if (event.key === "Escape") onCancel(); }}>
      <div className="modal confirm-modal" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
        <span className="eyebrow">Confirmación de seguridad</span>
        <h2 id="confirm-title">{action === "OTHERS" ? "¿Cerrar las otras sesiones?" : action === "ALL" ? "¿Cerrar todas las sesiones?" : "¿Proteger tu cuenta ahora?"}</h2>
        <p className="muted">{action === "OTHERS" ? "Esta sesión seguirá activa. Las demás perderán acceso operativo y sus refresh tokens serán revocados." : action === "ALL" ? "También se cerrará esta sesión y tendrás que volver a ingresar." : "Se bloquearán todas las sesiones y pasarás al recorrido de recuperación. No se borrarán ni asignarán roles."}</p>
        <div className="modal-actions">
          <button className="button ghost" onClick={onCancel}>Cancelar</button>
          <button className="button danger" onClick={onConfirm}>{action === "COMPROMISED" ? "Bloquear e iniciar recuperación" : "Confirmar cierre"}</button>
        </div>
      </div>
    </div>
  );
}
