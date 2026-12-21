import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { createClient } from "@/lib/supabase/server";
import { canOpenStaffRoute } from "@/lib/staff-routes";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:4100";

// CL24 · las superficies Staff nunca se indexan.
export const metadata = { robots: { index: false, follow: false } };

type StaffContext = { role: string; capabilities: string[] };

/**
 * REV-S07.02 / CL09 / PRO-02 · Guard real del lado del servidor para TODA
 * superficie Staff, antes de enviar HTML/RSC privado.
 *
 *  1. Sin sesión válida            → /login (entrada Staff directa).
 *  2. Sesión sin contexto Staff   → acceso restringido (sin auto-downgrade).
 *  3. Ruta sin política explícita  → DENEGADA (deny-by-default).
 *  4. Rol/capability insuficiente → acceso restringido.
 *
 * AppShell sólo aporta UX con los mismos datos; nunca es la autorización.
 */
export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?reason=expired");
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) redirect("/login?reason=expired");

  const pathname = (await headers()).get("x-pathname") ?? "";

  const slug = (await headers()).get("x-commercial-slug");
  let context: StaffContext | null = null;
  let status = 0;
  try {
    const response = await fetch(`${apiUrl}/v1/iam/context`, {
      headers: { ...(slug ? { "x-commercial-slug": slug } : {}), authorization: `Bearer ${session.access_token}` },
      cache: "no-store",
    });
    status = response.status;
    if (response.ok) context = await response.json() as StaffContext;
  } catch {
    // Red caída: no se degrada la identidad ni se redirige en loop.
  }

  if (status === 401) redirect("/login?reason=expired");

  if (!context) {
    return (
      <main className="content">
        <h1>Acceso restringido</h1>
        <p>{status === 403
          ? "La sesión actual no tiene acceso a este espacio del equipo."
          : "No pudimos verificar tu función. Tu sesión sigue activa; volvé a intentar."}</p>
        <Link className="button ghost" href="/login">Ingresar como Staff</Link>
      </main>
    );
  }

  if (!canOpenStaffRoute(pathname, context.role, context.capabilities)) {
    return (
      <main className="content">
        <h1>Acceso restringido</h1>
        <p>Tu función actual no tiene acceso a esta sección.</p>
        <Link className="button secondary" href="/inicio-equipo">Volver a mi jornada</Link>
      </main>
    );
  }

  return <AppShell>{children}</AppShell>;
}
