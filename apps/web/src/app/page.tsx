import Link from "next/link";
import { redirect } from "next/navigation";
import { Storefront } from "@/features/public-store/Storefront";
import { createClient } from "@/lib/supabase/server";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:4100";
async function check(path: string, token: string) {
  try {
    return await fetch(`${apiUrl}${path}`, { headers: { authorization: `Bearer ${token}` }, cache: "no-store" });
  } catch {
    return null;
  }
}

export default async function Home({ searchParams }: { searchParams: Promise<{ businessId?: string; tienda?: string }> }) {
  const { businessId, tienda } = await searchParams;
  const storefrontId = typeof businessId === "string" ? businessId : "";
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return <Storefront businessId={storefrontId} />;

  const { data: { session } } = await supabase.auth.getSession();
  if (!session) {
    if (tienda === "1") return <Storefront businessId={storefrontId} />;
    redirect("/cliente/ingresar");
  }

  const [clientResponse, staffResponse] = await Promise.all([
    check("/v1/client-auth/status", session.access_token),
    check("/v1/iam/me", session.access_token),
  ]);
  const clientStatus = clientResponse?.ok ? await clientResponse.json() as { status: string } : null;
  const isClient = clientStatus?.status === "ACTIVE";
  const isStaff = staffResponse?.ok === true;
  if (tienda === "1") return <Storefront businessId={storefrontId} signedIn={isClient} />;

  // Fallo de red: no redirect silencioso a un contexto que no corresponde.
  if (!clientResponse && !staffResponse) {
    return (
      <main className="prime-entry">
        <header className="prime-entry-head">
          <span className="prime-mark" aria-hidden="true" />
          <span className="prime-quiet">Turnos</span>
        </header>
        <div className="prime-entry-main">
          <section>
            <p className="prime-eyebrow">Conexión</p>
            <h1 className="prime-title">No pudimos verificar tu acceso.</h1>
            <p className="prime-lede">Tu sesión sigue activa. Volvé a intentar: ningún permiso fue modificado.</p>
          </section>
          <nav className="prime-entry-actions" aria-label="Recuperación">
            <Link className="primary" href="/">
              <span>Volver a intentar<small>Desde el inicio</small></span>
            </Link>
          </nav>
        </div>
      </main>
    );
  }

  if (isClient && !isStaff) return <Storefront businessId={storefrontId} signedIn />;
  if (isStaff && !isClient) redirect("/inicio-equipo");
  if (!isClient && !isStaff) {
    if (clientStatus?.status === "MFA_SETUP_REQUIRED" || clientStatus?.status === "RECOVERY_REQUIRED") redirect("/cliente/seguridad/autenticador");
    if (clientStatus?.status === "RECOVERY_CODES_REQUIRED") redirect("/cliente/seguridad/codigos");
    redirect("/cliente/ingresar");
  }

  return (
    <main className="prime-entry">
      <header className="prime-entry-head">
        <span className="prime-mark" aria-hidden="true" />
        <span className="prime-quiet">Tu cuenta</span>
      </header>
      <div className="prime-entry-main">
        <section>
          <p className="prime-eyebrow">Tu cuenta</p>
          <h1 className="prime-title">¿Dónde querés trabajar?</h1>
          <p className="prime-lede">Elegir un contexto no transfiere permisos al otro.</p>
        </section>
        <nav className="prime-entry-actions" aria-label="Contextos">
          <Link className="primary" href="/cliente/mis-cosas">
            <span>Contexto Cliente<small>Reservas, datos y vínculos acreditados</small></span>
          </Link>
          <Link href="/inicio-equipo">
            <span>Contexto Staff<small>Acceso del negocio y rol activo</small></span>
          </Link>
          <Link href="/reservar">
            <span>Reservar un turno<small>En la barbería que elijas</small></span>
          </Link>
        </nav>
      </div>
    </main>
  );
}
