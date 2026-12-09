"use client";

import { useEffect, useRef, useState } from "react";
import { api, ApiError } from "@/lib/api/client";

type Command = { path: string; method: "POST" | "PATCH"; body: unknown };
type Attempt = Command & { id: string };
type State = "restoring" | "idle" | "processing" | "unknown" | "not-received";
const allowedPath = /^\/v1\/(cash\/(sessions(?:\/[\da-f-]+\/close)?|movements)|sales(?:\/[\da-f-]+\/confirm)?|checkout)$/;

export type ResumableCheckout = { saleId: string; id: string };

/** Sólo enumera intentos de checkout no resueltos para la función actual.
 * No expone el identificador en la interfaz ni habilita un reenvío ciego. */
export function pendingCheckoutAttempts(scope: string): ResumableCheckout[] {
  if (typeof window === "undefined") return [];
  const prefix = `ykz-c02-operation:${scope}:checkout:`;
  const found: ResumableCheckout[] = [];
  for (let index = 0; index < window.sessionStorage.length; index += 1) {
    const key = window.sessionStorage.key(index);
    if (!key?.startsWith(prefix)) continue;
    try {
      const saved = JSON.parse(window.sessionStorage.getItem(key) ?? "null") as Attempt | null;
      const body = saved?.body as { saleId?: unknown } | undefined;
      if (saved?.path !== "/v1/checkout" || !/^[\da-f-]{36}$/.test(saved.id) || typeof body?.saleId !== "string") continue;
      if (!/^[\da-f-]{36}$/.test(body.saleId)) continue;
      found.push({ saleId: body.saleId, id: saved.id });
    } catch { /* Un intento corrupto no habilita recuperación automática. */ }
  }
  return found;
}

/** Guarda el comando inmutable antes de enviarlo; un 404 sólo habilita replay
 * del mismo payload e identidad. No interpreta una falla local como éxito. */
export function useDurableOperation<T>(scope: string, normalizeRecovered?: (body: unknown) => Promise<T>) {
  const storageKey = `ykz-c02-operation:${scope}`;
  const request = useRef<Attempt | null>(null);
  const inFlight = useRef(false);
  const ready = useRef(false);
  const mounted = useRef(true);
  const generation = useRef(0);
  const [state, setState] = useState<State>("restoring");
  const [error, setError] = useState("");

  useEffect(() => {
    generation.current++; mounted.current = true; ready.current = false; request.current = null; inFlight.current = false;
    setError(""); setState("restoring");
    try {
      const raw = sessionStorage.getItem(storageKey);
      if (raw) {
        const saved = JSON.parse(raw) as Attempt;
        if (!/^[\da-f-]{36}$/.test(saved.id) || !allowedPath.test(saved.path) || !["POST", "PATCH"].includes(saved.method)) throw Error("Invalid saved attempt");
        request.current = saved; setState("unknown");
      } else setState("idle");
      ready.current = true;
    } catch { setState("unknown"); setError("No pudimos recuperar el intento guardado. Verificá los registros antes de repetir la operación."); }
    return () => { generation.current++; mounted.current = false; };
  }, [storageKey]);

  function clear() {
    request.current = null;
    try { sessionStorage.removeItem(storageKey); } catch { /* El servidor ya resolvió el intento. */ }
    if (mounted.current) setState("idle");
  }
  async function send(original: Attempt): Promise<T | undefined> {
    const epoch = generation.current;
    inFlight.current = true; setState("processing"); setError("");
    try {
      const result = await api<{ data: T }>(original.path, { method: original.method, operationId: original.id, body: JSON.stringify(original.body) });
      if (epoch !== generation.current) return;
      clear(); return result.data;
    } catch (cause) {
      if (epoch !== generation.current) return;
      if (cause instanceof ApiError && cause.status < 500 && !["IDEMPOTENCY_CONFLICT", "EXTERNAL_OUTCOME_UNKNOWN"].includes(cause.code)) {
        clear(); if (mounted.current) setError(cause.message);
      } else if (mounted.current) { setState("unknown"); setError("No pudimos comprobar el resultado. Consultá el intento original antes de repetir la operación."); }
    } finally { if (epoch === generation.current) inFlight.current = false; }
  }
  async function run(command: Command): Promise<T | undefined> {
    if (!ready.current || inFlight.current || request.current) return;
    if (!allowedPath.test(command.path)) throw Error("Unsupported durable command");
    const original = { ...command, id: crypto.randomUUID() };
    try { sessionStorage.setItem(storageKey, JSON.stringify(original)); }
    catch { setError("No se envió la operación: no pudimos conservar su identidad. Habilitá el almacenamiento de esta sesión antes de continuar."); return; }
    request.current = original;
    return send(original);
  }
  async function recover(): Promise<T | undefined> {
    const original = request.current;
    if (!original || inFlight.current) return;
    const epoch = generation.current;
    let received = false;
    inFlight.current = true; setState("processing"); setError("");
    try {
      const result = await api<{ status: string; responseBody?: T }>(`/v1/operations/${original.id}`);
      received = true;
      if (epoch !== generation.current) return;
      if (result.status === "SUCCEEDED" && result.responseBody !== undefined) {
        const recovered = normalizeRecovered ? await normalizeRecovered(result.responseBody) : result.responseBody;
        if (epoch !== generation.current) return;
        clear(); return recovered;
      }
      if (result.status === "FAILED") { clear(); setError("La operación no se completó. Revisá los datos antes de confirmar otra vez."); }
      else { setState("unknown"); setError("La operación sigue pendiente. No se envió otro intento."); }
    } catch (cause) {
      if (epoch !== generation.current) return;
      if (!received && cause instanceof ApiError && cause.status === 404) { setState("not-received"); setError("El servidor no encuentra el intento. Podés reenviar exclusivamente la operación original."); }
      else { setState("unknown"); setError("Todavía no pudimos comprobar el resultado."); }
    } finally { if (epoch === generation.current) inFlight.current = false; }
  }
  async function replay(): Promise<T | undefined> {
    if (state !== "not-received" || !request.current || inFlight.current) return;
    return send(request.current);
  }
  return { state, error, request: request.current, run, recover, replay,
    busy: state === "processing" || state === "restoring", locked: state !== "idle" };
}
