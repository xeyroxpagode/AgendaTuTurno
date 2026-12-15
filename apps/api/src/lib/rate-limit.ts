import { DomainError } from "@youngkingz/contracts";

/**
 * TP08 / CL12 / PRO-15 · Limitador de abuso por proceso.
 *
 * Bucket en memoria por clave estable (operación + principal/IP). Es una
 * defensa local suficiente para una instancia QA y para rechazos controlados:
 * un despliegue multi-instancia debe complementarlo con el límite del
 * proveedor (Supabase Auth/Cloud) o un store compartido; queda registrado en
 * TP48, no se simula aquí.
 *
 * Las claves NUNCA contienen emails, teléfonos ni tokens en claro: el caller
 * usa identificadores de operación + ip red.
 */
type Bucket = { count: number; reset: number };
const buckets = new Map<string, Bucket>();

const MAX_BUCKETS = 10_000;
let nextExpiry = Infinity;

function pruneExpired(now: number) {
  if (now < nextExpiry) return;
  nextExpiry = Infinity;
  for (const [key, bucket] of buckets) {
    if (bucket.reset <= now) buckets.delete(key);
    else nextExpiry = Math.min(nextExpiry, bucket.reset);
  }
}

export function allowRequest(key: string, limit: number, windowMs: number, now = Date.now()): boolean {
  const bucket = buckets.get(key);
  if (!bucket || bucket.reset <= now) {
    if (!bucket && buckets.size >= MAX_BUCKETS) {
      pruneExpired(now);
      if (buckets.size >= MAX_BUCKETS) return false;
    }
    const reset = now + windowMs;
    buckets.set(key, { count: 1, reset });
    nextExpiry = Math.min(nextExpiry, reset);
    return true;
  }
  if (bucket.count >= limit) return false;
  bucket.count += 1;
  return true;
}

/** Rechazo neutro: mismo 429 y mensaje para cualquier principal. */
export function enforceRateLimit(key: string, limit: number, windowMs: number): void {
  if (!allowRequest(key, limit, windowMs)) throw new DomainError("RATE_LIMITED", "Too many requests", 429);
}

/** Sólo pruebas: limpia buckets (opcionalmente por prefijo de operación). */
export function resetRateLimits(prefix?: string): void {
  if (!prefix) {
    buckets.clear();
    nextExpiry = Infinity;
    return;
  }
  for (const key of buckets.keys()) if (key.startsWith(prefix)) buckets.delete(key);
}
