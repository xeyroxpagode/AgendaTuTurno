import { beforeEach, describe, expect, it, vi } from "vitest";

// Token controlable por prueba sin compartir caché entre identidades.
const { tokenHolder } = vi.hoisted(() => ({ tokenHolder: { value: "qa-token-000000000000000000000000" as string | undefined } }));

vi.mock("../../../apps/web/src/lib/supabase/client", () => ({
  createClient: () => ({
    auth: { getSession: async () => ({ data: { session: { access_token: tokenHolder.value } } }) },
  }),
}));

const { api } = await import("../../../apps/web/src/lib/api/client");

type Call = { url: string; method: string; headers: Headers; signal?: AbortSignal | null; resolve: (value: unknown) => void };
let calls: Call[] = [];
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

function mockFetch() {
  calls = [];
  vi.stubGlobal("fetch", (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = (init?.method ?? "GET").toUpperCase();
    return new Promise((resolve, reject) => {
      init?.signal?.addEventListener("abort", () => reject(init.signal?.reason), { once: true });
      calls.push({
        url, method, headers: new Headers(init?.headers), signal: init?.signal,
        resolve: (value) => resolve({ ok: true, status: 200, json: async () => value }),
      });
    });
  });
}

const getCalls = (suffix: string) => calls.filter((call) => call.method === "GET" && call.url.endsWith(suffix));

describe("PF04 · credibilidad de la caché de lecturas", () => {
  beforeEach(() => {
    tokenHolder.value = "qa-token-000000000000000000000000";
    mockFetch();
  });

  it("deduplica lecturas simultáneas idénticas", async () => {
    const first = api<{ v: number }>("/v1/demo?x=1");
    const second = api<{ v: number }>("/v1/demo?x=1");
    await flush();
    expect(calls).toHaveLength(1);
    calls[0]!.resolve({ v: 1 });
    await expect(first).resolves.toEqual({ v: 1 });
    await expect(second).resolves.toEqual({ v: 1 });
  });

  it("el consumidor de una lectura anterior a la mutación recibe sólo el resultado fresco", async () => {
    const apply = vi.fn();
    const read = api<{ v: string }>("/v1/demo?x=2").then(apply);
    await flush();
    expect(getCalls("x=2")).toHaveLength(1);
    const mutation = api<{ ok: boolean }>("/v1/demo", { method: "POST" });
    await flush();
    // Respuesta recibida durante una escritura cuyo resultado aún es incierto.
    getCalls("x=2")[0]!.resolve({ v: "stale" });
    await flush();
    expect(apply).not.toHaveBeenCalled();
    expect(getCalls("x=2")).toHaveLength(1);
    calls.find((call) => call.method === "POST")!.resolve({ ok: true });
    await mutation;
    await flush();
    expect(getCalls("x=2")).toHaveLength(2);
    getCalls("x=2")[1]!.resolve({ v: "fresh" });
    await read;
    expect(apply.mock.calls).toEqual([[{ v: "fresh" }]]);
  });

  it("una lectura vieja que resuelve no elimina el registro en vuelo de una nueva", async () => {
    const oldRead = api<{ v: number }>("/v1/demo?x=3");
    await flush();
    const mutation = api<{ ok: boolean }>("/v1/demo", { method: "POST" });
    await flush();
    calls.find((call) => call.method === "POST")!.resolve({ ok: true });
    await mutation;
    const newRead1 = api<{ v: number }>("/v1/demo?x=3");
    const newRead2 = api<{ v: number }>("/v1/demo?x=3");
    await flush();
    expect(getCalls("x=3")).toHaveLength(2);
    getCalls("x=3")[0]!.resolve({ v: 0 });
    await flush();
    const newRead3 = api<{ v: number }>("/v1/demo?x=3");
    await flush();
    expect(getCalls("x=3")).toHaveLength(2);
    getCalls("x=3")[1]!.resolve({ v: 9 });
    await expect(oldRead).resolves.toEqual({ v: 9 });
    await expect(newRead1).resolves.toEqual({ v: 9 });
    await expect(newRead2).resolves.toEqual({ v: 9 });
    await expect(newRead3).resolves.toEqual({ v: 9 });
  });

  it("no sirve datos de una identidad previa tras cambiar el token", async () => {
    const one = api<{ v: number }>("/v1/demo?x=4");
    await flush();
    // Ambos tokens tienen el mismo sufijo. La lectura anterior está en vuelo.
    tokenHolder.value = "qa-other-000000000000000000000000";
    const prior = expect(one).rejects.toMatchObject({ name: "AbortError" });
    const two = api<{ v: number }>("/v1/demo?x=4");
    await flush();
    expect(calls).toHaveLength(2);
    calls[0]!.resolve({ v: 1 });
    calls[1]!.resolve({ v: 2 });
    await prior;
    await expect(two).resolves.toEqual({ v: 2 });
  });

  it("el contexto no espera consumos pendientes y las lecturas de stock cancelables sí respetan la barrera", async () => {
    const write = api("/v1/inventory/consumptions", { method: "POST" });
    await flush();
    const context = api("/v1/iam/context");
    const controller = new AbortController();
    const stock = api("/v1/inventory", { fresh: true, signal: controller.signal });
    const cancelled = expect(stock).rejects.toMatchObject({ name: "AbortError" });
    await flush();
    expect(getCalls("/v1/inventory")).toHaveLength(0);
    expect(getCalls("/v1/iam/context")).toHaveLength(1);
    getCalls("/v1/iam/context")[0]!.resolve({ role: "BARBER" });
    await expect(context).resolves.toEqual({ role: "BARBER" });
    controller.abort();
    await cancelled;
    calls.find((call) => call.method === "POST")!.resolve({ ok: true });
    await write;
    expect(getCalls("/v1/inventory")).toHaveLength(0);
  });

  it("un cambio de contexto sigue invalidando identidad y negocio", async () => {
    const previous = api("/v1/iam/context");
    await flush();
    const change = api("/v1/iam/context", { method: "PUT" });
    const business = api("/v1/inventory");
    await flush();
    getCalls("/v1/iam/context")[0]!.resolve({ id: "anterior" });
    await flush();
    expect(getCalls("/v1/iam/context")).toHaveLength(1);
    expect(getCalls("/v1/inventory")).toHaveLength(0);
    calls.find((call) => call.method === "PUT")!.resolve({ ok: true });
    await change;
    await flush();
    getCalls("/v1/iam/context")[1]!.resolve({ id: "nuevo" });
    getCalls("/v1/inventory")[0]!.resolve({ stock: 7 });
    await expect(previous).resolves.toEqual({ id: "nuevo" });
    await expect(business).resolves.toEqual({ stock: 7 });
  });

  it("dos fresh comparten la revalidación y una respuesta normal tardía no pisa el resultado", async () => {
    const path = "/v1/demo?fresh";
    const normal = api(path);
    await flush();
    const fresh1 = api(path, { fresh: true });
    const fresh2 = api(path, { fresh: true });
    await flush();
    expect(calls).toHaveLength(2);
    calls[1]!.resolve({ v: "current" });
    await expect(fresh1).resolves.toEqual({ v: "current" });
    await expect(fresh2).resolves.toEqual({ v: "current" });
    calls[0]!.resolve({ v: "old" });
    await expect(normal).resolves.toEqual({ v: "current" });
  });

  it("una respuesta privada terminada no se reutiliza y logout descarta un GET en vuelo", async () => {
    const path = "/v1/clients/private";
    const first = api(path);
    await flush();
    calls[0]!.resolve({ name: "Dato anterior del fixture" });
    await first;
    const next = api(path);
    await flush();
    expect(calls).toHaveLength(2);
    const logout = expect(next).rejects.toMatchObject({ name: "AbortError" });
    tokenHolder.value = undefined;
    calls[1]!.resolve({ name: "Dato privado tardío" });
    await logout;
  });

  it("GET con headers o señales distintos mantiene peticiones y cancelación separadas", async () => {
    const first = new AbortController();
    const second = new AbortController();
    const path = "/v1/demo?signal";
    const one = api(path, { headers: { "x-context-revision": "1" }, signal: first.signal });
    const two = api(path, { headers: { "x-context-revision": "2" }, signal: second.signal });
    await flush();
    expect(calls.map((call) => call.headers.get("x-context-revision"))).toEqual(["1", "2"]);
    expect(calls.map((call) => call.signal)).toEqual([first.signal, second.signal]);
    const aborted = expect(one).rejects.toMatchObject({ name: "AbortError" });
    first.abort();
    await aborted;
    calls[1]!.resolve({ v: 2 });
    await expect(two).resolves.toEqual({ v: 2 });
  });
});
