import { internalPath } from "./commercial-routes";
import { isStaffRoute, matchesRoute } from "./staff-routes";

/**
 * REV-S06.03 / PRO-14 · Parser único de `returnTo`.
 *
 * Reglas (el servidor no confía en la query):
 *  - sólo ruta interna absoluta (`/...`), nunca esquema/host/protocol-relative;
 *  - sin backslashes, control chars ni segmentos `.`/`..`;
 *  - sin separadores escapados (`%2F`, `%5C`) ni doble encoding;
 *  - la audiencia manda: Staff sólo vuelve a superficies Staff; Client nunca
 *    vuelve a una superficie Staff (ni cruza a otro dominio de audiencia);
 *  - cualquier ambigüedad → fallback canónico.
 */
export type ReturnAudience = "STAFF" | "CLIENT";

/** Raíces navegables de la audiencia Client (comercio público + cuenta propia). */
const CLIENT_ROOTS = [
  "/micuenta", "/misreservas", "/mispedidos", "/reserva", "/ingresar", "/cliente", "/mis-reservas", "/reservar", "/productos", "/pedidos",
  "/catalogo", "/cursos/publicos", "/",
] as const;

/** Entradas Staff válidas fuera del manifest de superficies (arranque). */
const STAFF_ENTRY_ROOTS = ["/inicio-equipo"] as const;
const CLIENT_ACCOUNT_ROOTS = ["/cliente/mis-cosas", "/cliente/cuenta", "/cliente/mis-reservas"] as const;
const CLIENT_SECURITY_ROOTS = ["/cliente/seguridad/autenticador", "/cliente/seguridad/codigos"] as const;

const MAX_LENGTH = 2048;
const PUBLIC_ID = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i;

export function safeReturnTo(value: string | null | undefined, audience: ReturnAudience, fallback: string): string {
  if (!value || value.length > MAX_LENGTH) return fallback;
  // Separadores escapados o doble encoding: rechazo directo, sin decodificar.
  if (/%2f|%5c|%252f|%255c/i.test(value)) return fallback;
  if (!value.startsWith("/") || value.startsWith("//")) return fallback;
  // oxlint-disable-next-line no-control-regex -- descarta caracteres de control en returnTo
  if (value.includes("\\") || /[\u0000-\u001f\u007f]/.test(value)) return fallback;
  const path = value.split(/[?#]/)[0] ?? "";
  if (!path.startsWith("/")) return fallback;
  if (path.split("/").some((segment) => segment === "." || segment === "..")) return fallback;

  if (audience === "STAFF") {
    const allowed = isStaffRoute(path) || STAFF_ENTRY_ROOTS.some((root) => matchesRoute(path, root));
    return allowed ? value : fallback;
  }

  // CLIENT: jamás una superficie Staff.
  if (isStaffRoute(path)) return fallback;
  const allowed = CLIENT_ROOTS.some((root) => (root === "/" ? path === "/" : matchesRoute(path, root)));
  return allowed ? value : fallback;
}

export function isClientPrivateRoute(path: string): boolean {
  return [...CLIENT_ACCOUNT_ROOTS, ...CLIENT_SECURITY_ROOTS].some((root) => matchesRoute(path, root));
}

/** El ingreso puede reanudar una pantalla de cuenta con su barbería. */
export function clientAccountReturnTo(value: string | null): string {
  const safe = safeReturnTo(value, "CLIENT", "");
  if (!safe) return "";
  const [path] = safe.split(/[?#]/);
  if (!path || !CLIENT_ACCOUNT_ROOTS.some((root) => matchesRoute(internalPath(path), root))) return "";
  const source = new URL(safe, "http://localhost").searchParams;
  const query = new URLSearchParams();
  const businessId = source.get("businessId");
  if (businessId && PUBLIC_ID.test(businessId)) query.set("businessId", businessId);
  const turno = source.get("turno");
  if (internalPath(path) === "/cliente/mis-reservas" && turno && PUBLIC_ID.test(turno)) query.set("turno", turno);
  return query.size ? `${path}?${query}` : path;
}

export function clientAccountAuthHref(kind: "login" | "mfa", destination: string): string {
  const route = kind === "mfa" ? "/cliente/seguridad/verificar" : "/cliente/ingresar";
  const returnTo = clientAccountReturnTo(destination);
  if (!returnTo) return route;
  const query = new URLSearchParams({ returnTo });
  const businessId = new URL(returnTo, "http://localhost").searchParams.get("businessId");
  if (businessId) query.set("businessId", businessId);
  return `${route}?${query}`;
}
