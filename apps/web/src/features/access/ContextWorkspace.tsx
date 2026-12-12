"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, IconButton, StatusPill } from "@youngkingz/ui";
import { ChevronLeft } from "lucide-react";
import { roleName } from "@/components/staff-navigation";
import { api, ApiError } from "@/lib/api/client";

type Context = { roleAssignmentId: string; role: string };
type ActiveContext = Context & { revision: number };

async function readContexts(signal?: AbortSignal) {
  const [items, active] = await Promise.all([
    api<Context[]>("/v1/iam/contexts", { signal }),
    api<ActiveContext>("/v1/iam/context", { signal }),
  ]);
  return { items, active };
}

function openActiveContext({ roleAssignmentId, revision }: ActiveContext) {
  try {
    window.localStorage.setItem("yk-context-revision", `${roleAssignmentId}:${revision}`);
  } catch { /* Esta pestaña vuelve a leer el contexto al navegar. */ }
  window.location.replace("/inicio-equipo");
}

export function ContextWorkspace() {
  const [contexts, setContexts] = useState<Awaited<ReturnType<typeof readContexts>>>();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState<string>();
  const [attempt, setAttempt] = useState(0);
  const router = useRouter();

  useEffect(() => {
    const controller = new AbortController();
    readContexts(controller.signal).then(setContexts).catch(() => {
      if (!controller.signal.aborted) setError("No pudimos cargar tus funciones.");
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [attempt]);

  async function change(roleAssignmentId: string) {
    if (!contexts || pending || roleAssignmentId === contexts.active.roleAssignmentId) return;
    setPending(roleAssignmentId);
    setError("");
    try {
      const active = await api<ActiveContext>("/v1/iam/context", {
        method: "PUT",
        operationId: crypto.randomUUID(),
        body: JSON.stringify({ roleAssignmentId, revision: contexts.active.revision }),
      });
      openActiveContext(active);
    } catch (error) {
      const refreshed = await readContexts().catch(() => undefined);
      if (refreshed?.active.roleAssignmentId === roleAssignmentId) {
        openActiveContext(refreshed.active);
        return;
      }
      setError(error instanceof ApiError && error.code === "STALE_REVISION"
        ? "La función activa cambió en otra pestaña. Revisá la selección antes de volver a intentarlo."
        : "No se pudo cambiar la función activa.");
      setContexts(refreshed);
      setPending(undefined);
    }
  }

  return <div className="content narrow-content context-workspace">
    <header className="page-header"><div>
      <h1 className="page-title">Cambiar función</h1>
      <p>Cada función tiene sus propios accesos. Tu cuenta sigue siendo la misma.</p>
    </div></header>
    {error && <p className="notice error" role="alert">{error}</p>}
    {loading ? <p role="status">Cargando funciones…</p> : contexts ? (
      <ul className="context-options" aria-label="Funciones disponibles">
        {contexts.items.map((item) => {
          const isActive = item.roleAssignmentId === contexts.active.roleAssignmentId;
          const name = roleName(item.role);
          return <li key={item.roleAssignmentId}>
            <strong>{name}</strong>
            {isActive ? <StatusPill tone="positive">Activa</StatusPill> : (
              <Button type="button" variant="secondary" aria-label={`Cambiar a ${name}`}
                disabled={Boolean(pending)} loading={pending === item.roleAssignmentId}
                onClick={() => change(item.roleAssignmentId)}>Cambiar</Button>
            )}
          </li>;
        })}
      </ul>
    ) : <Button type="button" variant="secondary" onClick={() => {
      setLoading(true);
      setError("");
      setAttempt((value) => value + 1);
    }}>Reintentar</Button>}
    <IconButton label="Volver a Más" onClick={() => router.push("/mas")}><ChevronLeft size={18} /></IconButton>
  </div>;
}
