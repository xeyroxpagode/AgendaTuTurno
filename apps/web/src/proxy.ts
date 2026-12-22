import { commercialSlug } from "@youngkingz/contracts";
import { commercialPath, internalPath } from "@/lib/commercial-routes";
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isStaffRoute } from "@/lib/staff-routes";
import { clientAccountReturnTo, isClientPrivateRoute } from "@/lib/return-to";
import { legacyImageOrigins } from "@/lib/image-origins";

/**
 * H03.U02 + U03/U04 · Proxy de rutas.
 *
 * STAFF protegido: rutas del manifest `staff-routes.ts` → /login.
 * CLIENT privado: /cliente/mis-cosas, /cliente/cuenta, /cliente/mis-reservas → /cliente/ingresar.
 * CLIENT público: /cliente/registro, /cliente/ingresar, /cliente/verificar,
 *                 /cliente/recuperar, /cliente/recuperar/codigo.
 *
 * REV-S07.02 · La raíz pública (`/`) NUNCA redirige a Staff: es comercial
 * siempre. El proxy sólo evita renderizar superficies privadas sin sesión;
 * la autorización efectiva (principal/tenant/capability) se revalida en el
 * layout de servidor de Staff y en la API. Este proxy sella `x-pathname`
 * para que el guard de servidor aplique la política deny-by-default.
 *
 * CL11/PRO-10 · CSP estricta con nonce por request (script-src). Las páginas
 * deben renderizarse dinámicamente para recibir el nonce; las rutas que antes
 * eran estáticas lo declaran con `connection()`.
 */

function contentSecurityPolicy(nonce: string): string {
  const isDev = process.env.NODE_ENV === "development";
  const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:55321";
  const api = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:4100";
  const imageSources = ["'self'", "data:", "blob:", supabase, ...legacyImageOrigins(process.env.PUBLIC_LEGACY_IMAGE_ORIGINS)];
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    // React aplica estilos inline por atributo; los <style> de Next llevan nonce.
    `style-src 'self' 'nonce-${nonce}'`,
    "style-src-attr 'unsafe-inline'",
    `img-src ${imageSources.join(" ")}`,
    "font-src 'self'",
    `connect-src 'self' ${supabase} ${api}${isDev ? " ws://localhost:3100 ws://127.0.0.1:3100" : ""}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(process.env.YKZ_HTTPS === "1" ? ["upgrade-insecure-requests"] : []),
  ].join("; ");
}

function withSecurity(next: NextResponse, nonce: string): NextResponse {
  next.headers.set("Content-Security-Policy", contentSecurityPolicy(nonce));
  return next;
}

function protectPrivateResponse(response: NextResponse, nonce: string): NextResponse {
  response.headers.set("Cache-Control", "private, no-store");
  return withSecurity(response, nonce);
}

export async function proxy(request: NextRequest) {
  const host = request.headers.get("host") ?? "";
  const slug = commercialSlug(host, process.env.NODE_ENV === "development" || process.env.ALLOW_LOCAL_TENANTS === "1");
  const missing = () => new NextResponse("Página no disponible", { status: 404, headers: { "Cache-Control": "no-store" } });
  if (slug === null) return missing();
  const path = request.nextUrl.pathname;
  const pathname = internalPath(path);
  const target = new URL(request.url);
  target.host = host;
  if (commercialSlug(host, false) !== null) {
    // URL.host conserva el puerto interno de Render si Host no trae puerto.
    target.protocol = "https:";
    target.port = "";
  }
  const legacy = /^\/barberias\/([a-z0-9-]+)$/.exec(path);
  if (legacy && !slug && commercialSlug(legacy[1] + ".localhost", true)) {
    target.hostname = legacy[1] + "." + target.hostname;
    target.pathname = "/";
    return NextResponse.redirect(target);
  }
  if (!slug && path !== "/") return missing();
  const staff = isStaffRoute(pathname);
  if (path.startsWith("/staff/") && !staff) return missing();
  const canonical = commercialPath(pathname, staff);
  if (path !== canonical || target.searchParams.has("businessId")) {
    target.pathname = canonical;
    target.searchParams.delete("businessId");
    return NextResponse.redirect(target);
  }
  // Rewrites must stay on Next's internal origin, including on Windows
  // where Node cannot resolve arbitrary *.localhost names.
  target.protocol = new URL(request.url).protocol;
  target.host = new URL(request.url).host;
  target.pathname = pathname;
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-pathname", pathname);
  requestHeaders.set("x-commercial-slug", slug);
  requestHeaders.delete("x-store-data");
  const auth = /^\/(login|activate|recover|reset-password|auth)(\/|$)/.test(pathname);
  if (slug && !staff && !auth) {
    const api = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:4100";
    const result = await fetch(`${api}/v1/public/businesses/by-slug/${slug}`, { cache: "no-store" }).catch(() => null);
    if (result?.status === 404) return missing();
    if (!result?.ok) return new NextResponse("Servicio no disponible", { status: 503 });
    const { business } = await result.json();
    target.searchParams.set("businessId", business.id);
    if (pathname === "/") requestHeaders.set("x-store-data", encodeURIComponent(JSON.stringify(business)));
  }
  const forward = () => {
    const options = { request: { headers: requestHeaders } };
    return target.pathname !== path || target.search !== request.nextUrl.search
      ? NextResponse.rewrite(target, options) : NextResponse.next(options);
  };
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", contentSecurityPolicy(nonce));

  const isClientPrivate = isClientPrivateRoute(pathname);
  // PF01 · la identidad Staff/Client sólo se resuelve donde una superficie
  // privada la exige; el storefront público no paga una llamada de auth.
  if (!isStaffRoute(pathname) && !isClientPrivate) {
    return withSecurity(forward(), nonce);
  }

  let response = forward();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:55321",
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "local-anon-key-required",
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(values) {
          values.forEach(({ name, value }) => request.cookies.set(name, value));
          requestHeaders.set("cookie", request.cookies.toString());
          response = forward();
          values.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    const url = new URL(target);
    url.host = host;
    if (commercialSlug(host, false) !== null) {
      url.protocol = "https:";
      url.port = "";
    }
    url.pathname = isClientPrivate ? "/ingresar" : "/login";
    url.search = "";
    if (request.cookies.getAll().some(cookie => cookie.name.includes("-auth-token"))) url.searchParams.set("reason", "expired");
    const returnTo = isClientPrivate ? clientAccountReturnTo(pathname + request.nextUrl.search) : pathname;
    if (returnTo) {
      url.searchParams.set("returnTo", returnTo);
      if (isClientPrivate) {
        const businessId = new URL(returnTo, request.url).searchParams.get("businessId");
        if (businessId) url.searchParams.set("businessId", businessId);
      }
    }
    const redirect = NextResponse.redirect(url);
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    return protectPrivateResponse(redirect, nonce);
  }
  return protectPrivateResponse(response, nonce);
}
// `/health` queda fuera del proxy: Render lo consulta sin sesión de Supabase.
export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico|health).*)"] };
