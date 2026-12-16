import { safeReturnTo, type ReturnAudience } from "./return-to";

/**
 * REV-S06.02 / PRO-39 · Contrato de navegación raíz→detalle→regreso.
 *
 * El origen se transporta TIPADO (path + query canónica) y se resuelve con el
 * parser de audiencia: un detalle abierto desde una URL profunda recibe un
 * fallback canónico útil, nunca un destino muerto ni un redirect genérico.
 */
export type NavigationOrigin = { path: string; query: Record<string, string> };

/** Params de contexto que se conservan al abrir un detalle. */
export const CONTEXT_PARAMS = ["from", "to", "date", "staffMemberId", "professional", "status", "filter", "q", "view", "ficha", "vista"] as const;

export function originFrom(pathname: string, search: string | URLSearchParams): NavigationOrigin {
  const params = typeof search === "string" ? new URLSearchParams(search) : search;
  const query: Record<string, string> = {};
  for (const key of CONTEXT_PARAMS) {
    const value = params.get(key);
    if (value) query[key] = value;
  }
  return { path: pathname, query };
}

export function originHref(origin: NavigationOrigin): string {
  const params = new URLSearchParams(origin.query);
  const suffix = params.toString();
  return suffix ? `${origin.path}?${suffix}` : origin.path;
}

/** Adjunta `returnTo` codificado a un destino de detalle. */
export function withReturnTo(href: string, origin: NavigationOrigin): string {
  const separator = href.includes("?") ? "&" : "?";
  return `${href}${separator}returnTo=${encodeURIComponent(originHref(origin))}`;
}

/** Resuelve el regreso: mismo parser de audiencia que el login. */
export function resolveReturn(returnTo: string | null | undefined, audience: ReturnAudience, fallback: NavigationOrigin): string {
  return safeReturnTo(returnTo, audience, originHref(fallback));
}
