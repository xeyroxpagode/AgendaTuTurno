import { Suspense } from "react";
import { ClientsWorkspace } from "@/features/clients/ClientsWorkspace";

export default function ClientsPage() {
  return <Suspense fallback={<p role="status">Cargando clientes…</p>}><ClientsWorkspace /></Suspense>;
}
