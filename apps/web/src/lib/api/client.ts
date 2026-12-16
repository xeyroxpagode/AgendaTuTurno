import { createClient } from "../supabase/client";

const base=process.env.NEXT_PUBLIC_API_URL??"http://127.0.0.1:4100";
export class ApiError extends Error{constructor(public code:string,message:string,public status:number,public details?:unknown){super(message);}}

type RequestOptions = RequestInit & { operationId?: string };
type ReadFlight = { fresh: boolean; result: Promise<unknown>; replacement?: ReadFlight };
type ReadScope = { reads: Map<string, ReadFlight>; writes: Set<Promise<unknown>>; generation: number };
const business: ReadScope = { reads: new Map(), writes: new Set(), generation: 0 };
const identity: ReadScope = { reads: new Map(), writes: new Set(), generation: 0 };
const scopes = [business, identity];
const identityReads = new Set(["/v1/iam/me", "/v1/iam/context", "/v1/iam/contexts", "/v1/iam/me/permissions", "/v1/iam/me/access"]);
// Estas escrituras sólo cambian estado operativo de inventario. Los demás
// comandos conservan la barrera de identidad y contexto por defecto.
const stockWrites = new Set(["/v1/inventory/movements", "/v1/inventory/consumptions", "/v1/inventory/counts", "/v1/inventory/minimums"]);
let sessionToken: string | undefined;

function invalidateReads(scope: ReadScope) {
  scope.generation++;
  scope.reads.clear();
}

async function waitForWrites(writes: Set<Promise<unknown>>, signal?: AbortSignal | null) {
  const settled = Promise.allSettled(writes);
  if (!signal) {
    await settled;
    return;
  }
  signal.throwIfAborted();
  let onAbort: () => void = () => {};
  const aborted = new Promise<never>((_, reject) => {
    onAbort = () => reject(signal.reason);
    signal.addEventListener("abort", onAbort, { once: true });
  });
  try { await Promise.race([settled, aborted]); }
  finally { signal.removeEventListener("abort", onAbort); }
}

async function request<T>(path:string,options:RequestOptions,token:string):Promise<T>{
  const headers=new Headers(options.headers);
  headers.set("authorization",`Bearer ${token}`);
  if(options.body)headers.set("content-type","application/json");
  if(options.operationId)headers.set("x-operation-id",options.operationId);
  const response=await fetch(`${base}${path}`,{...options,headers,cache:"no-store"});
  const payload=await response.json().catch(()=>({}));
  if(!response.ok)throw new ApiError(payload.error?.code??"REQUEST_FAILED",payload.error?.message??"No se pudo completar la operación",response.status,payload.error?.details);
  return payload as T;
}

async function read<T>(scope: ReadScope, path: string, options: RequestOptions, token: string, fresh: boolean): Promise<T> {
  options.signal?.throwIfAborted();
  if (token !== sessionToken) throw new DOMException("La sesión cambió durante la lectura", "AbortError");
  const { reads, writes } = scope;
  if (writes.size) {
    await waitForWrites(writes, options.signal);
    return read<T>(scope, path, options, token, fresh);
  }

  // Compartir un GET ordinario sólo hasta que termine el transporte. Los GET
  // con headers propios o cancelables conservan su petición y señal.
  const share = Object.keys(options).every((key) => key === "method");
  const previous = share ? reads.get(path) : undefined;
  if (previous && (!fresh || previous.fresh)) return previous.result as Promise<T>;

  const started = scope.generation;
  const network = request<T>(path, options, token);
  const flight: ReadFlight = { fresh, result: network };
  async function resolveCurrent(consume: () => T): Promise<T> {
    options.signal?.throwIfAborted();
    const { data } = await createClient().auth.getSession();
    options.signal?.throwIfAborted();
    if (sessionToken !== token || data.session?.access_token !== token) {
      throw new DOMException("La sesión cambió durante la lectura", "AbortError");
    }
    if (started !== scope.generation) return read<T>(scope, path, options, token, false);
    if (flight.replacement) return flight.replacement.result as Promise<T>;
    return consume();
  }
  const result = network.then(
    (value) => resolveCurrent(() => value),
    (error: unknown) => resolveCurrent(() => { throw error; }),
  ).finally(() => {
    if (reads.get(path) === flight) reads.delete(path);
  });
  flight.result = result;
  if (previous) previous.replacement = flight;
  if (share) reads.set(path, flight);
  return result;
}

export async function api<T>(path: string, options: RequestOptions & { fresh?: boolean; expectedAuthUserId?: string } = {}): Promise<T> {
  const { data } = await createClient().auth.getSession();
  const token = data.session?.access_token;
  if (token !== sessionToken) {
    sessionToken = token;
    for (const scope of scopes) {
      scope.writes.clear();
      invalidateReads(scope);
    }
  }
  if (!token) throw new ApiError("UNAUTHENTICATED", "Tu sesión terminó", 401);
  const { fresh = false, expectedAuthUserId, ...requestOptions } = options;
  if (expectedAuthUserId && data.session?.user.id !== expectedAuthUserId) {
    throw new ApiError("SESSION_CHANGED", "La cuenta activa cambió", 401);
  }
  const method = (requestOptions.method ?? "GET").toUpperCase();
  if (method === "GET") return read<T>(identityReads.has(path) ? identity : business, path, requestOptions, token, fresh);

  const affected = method === "POST" && stockWrites.has(path) ? [business] : scopes;
  for (const scope of affected) invalidateReads(scope);
  const write = request<T>(path, requestOptions, token);
  for (const scope of affected) scope.writes.add(write);
  try {
    return await write;
  } finally {
    for (const scope of affected) {
      if (scope.writes.delete(write)) invalidateReads(scope);
    }
  }
}
