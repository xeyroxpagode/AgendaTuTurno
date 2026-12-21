import { DomainError, type Capability } from "@youngkingz/contracts";
import type { Actor } from "../iam/authorization.js";
import { executeOperation, type Tx } from "../system/operations.js";
import { lockInventory } from "../inventory/domain.js";
import { assertActorStillAuthorized } from "../iam/staff-authority.js";
export { assertActorStillAuthorized };

/**
 * H05 · primitivas compartidas por los dominios financieros.
 *
 * Aquí viven las piezas que TODO el núcleo financiero necesita y que deben
 * comportarse IGUAL en ventas, dinero, caja, obligaciones, checkout y
 * correcciones. Duplicarlas sería el camino corto a saldos divergentes.
 *
 * Reglas transversales:
 *  · el `business_id` del Actor es la única fuente de scoping;
 *  · el saldo de una venta o de una obligación es DERIVADO de los hechos de
 *    dinero, nunca un saldo canónico editable;
 *  · todo importe se maneja en unidades menores enteras (ARS);
 *  · el bloqueo de negocio es el MISMO que usa Inventario (`hashtextextended
 *    (business_id, 404)`), de modo que exista un único orden de locks y no
 *    pueda aparecer un deadlock entre caja, dinero e inventario.
 */

/** Exige una capability efectiva. Deny-by-default. */
export function requireCapability(actor: Actor, capability: Capability): void {
  if (!actor.capabilities.has(capability)) {
    throw new DomainError("FORBIDDEN", `Missing capability: ${capability}`, 403);
  }
}

/** Autoridad de lectura compuesta: alcanza con una de las capacidades
 * explícitas. Cada comando sigue exigiendo su propia capability. */
export function requireAnyCapability(actor: Actor, capabilities: readonly Capability[]): void {
  if (!capabilities.some((capability) => actor.capabilities.has(capability))) {
    throw new DomainError("FORBIDDEN", `Missing capability: ${capabilities.join(" | ")}`, 403);
  }
}

export function missing(resource: string): DomainError {
  return new DomainError("NOT_FOUND", `No encontramos ${resource} en este negocio`, 404);
}

export function conflict(message: string): DomainError {
  return new DomainError("CONFLICT", message, 409);
}

/** Optimistic concurrency. El mensaje es el mismo que usa Inventario. */
export function checkRevision(actual: number, expected: number): void {
  if (actual !== expected) {
    throw new DomainError("STALE_REVISION", "El registro cambió. Revisá los valores actuales antes de confirmar.", 409, { currentVersion: actual });
  }
}

/**
 * Bloqueo de negocio. Comparte la clave con `inventory.lockInventory` para
 * que exista un ORDEN ÚNICO de locks en todo el sistema.
 */
export async function lockBusiness(tx: Tx, businessId: string): Promise<void> {
  await lockInventory(tx, businessId);
}

export function executeFinancialCommand<T>(
  input: { actor: Actor; operationId: string; command: string; payload: unknown },
  capabilities: readonly Capability[],
  handler: (tx: Tx) => Promise<T>,
) {
  const authorize = async (tx: Tx) => {
    for (const capability of capabilities) await assertActorStillAuthorized(tx, input.actor, capability);
  };
  return executeOperation({ ...input, authorizeReplay: authorize }, async (tx) => {
    await lockBusiness(tx, input.actor.businessId);
    await authorize(tx);
    return handler(tx);
  });
}

/* ─────────────────────────── dinero: aritmética exacta ─────────────────── */

/** Suma entera exacta. Nunca usa punto flotante. */
export function sumMinor(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

/** Una venta está SETTLED si el dinero confirmado la cubre por completo. */
export function deriveSaleBalance(targetMinor: number, settledMinor: number): "PENDING" | "PARTIAL" | "SETTLED" {
  if (settledMinor <= 0) return "PENDING";
  if (settledMinor >= targetMinor) return "SETTLED";
  return "PARTIAL";
}

/**
 * Saldo de una obligación.
 * `amountMinor === null` ⇒ saldo DESCONOCIDO (nunca cero, nunca saldada).
 */
export function deriveObligationBalance(amountMinor: number | null, settledMinor: number): { status: "OPEN" | "PARTIAL" | "SETTLED"; balanceMinor: number | null } {
  if (amountMinor === null) return { status: settledMinor > 0 ? "PARTIAL" : "OPEN", balanceMinor: null };
  if (settledMinor <= 0) return { status: "OPEN", balanceMinor: amountMinor };
  if (settledMinor >= amountMinor) return { status: "SETTLED", balanceMinor: 0 };
  return { status: "PARTIAL", balanceMinor: amountMinor - settledMinor };
}

/* ─────────────────────────── dinero: helpers de base ───────────────────── */

/** Rango seguro para importes en unidades menores (D11/D27). */
export function assertMinorRange(value: number, label: string): void {
  if (!Number.isSafeInteger(value)) {
    throw new DomainError("VALIDATION_ERROR", `${label} debe ser un entero exacto en unidades menores`, 400);
  }
  if (value < 0 || value > 1_000_000_000) {
    throw new DomainError("VALIDATION_ERROR", `${label} fuera de rango`, 400);
  }
}
