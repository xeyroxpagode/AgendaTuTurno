import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isStaffRoute, matchesRoute } from "@/lib/staff-routes";

/**
 * H03.U02 + U03/U04 · Proxy de rutas.
 *
 * STAFF protegido: /team, /account, /context, /availability → /login.
 * CLIENT privado: /cliente/mis-cosas, /cliente/cuenta, /cliente/mis-reservas → /cliente/ingresar.
 * CLIENT público: /cliente/registro, /cliente/ingresar, /cliente/verificar,
 *                 /cliente/recuperar, /cliente/recuperar/codigo.
 *
 * El proxy no reemplaza la autorización real del backend: sólo evita renderizar
 * superficies privadas sin sesión y distingue el destino del redirect según rol.
 */

/** Rutas CLIENT que exigen sesión y destino de redirect propio. */
const CLIENT_PRIVATE_PREFIXES = ["/cliente/mis-cosas", "/cliente/cuenta", "/cliente/mis-reservas"];
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:55321",
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "local-anon-key-required",
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(values) {
          values.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          values.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );
  const { data: { user } } = await supabase.auth.getUser();
  const pathname = request.nextUrl.pathname;

  const isClientPrivate = CLIENT_PRIVATE_PREFIXES.some((prefix) => matchesRoute(pathname, prefix));
  if (!user && (isStaffRoute(pathname) || isClientPrivate)) {
    const url = request.nextUrl.clone();
    url.pathname = isClientPrivate ? "/cliente/ingresar" : "/login";
    url.search = "";
    url.searchParams.set("reason", "expired");
    const redirect = NextResponse.redirect(url);
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    return redirect;
  }
  return response;
}
// `/health` queda fuera del proxy: Render lo consulta sin sesión de Supabase.
export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico|health).*)"] };
