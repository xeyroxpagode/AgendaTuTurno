import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import "@/features/public-store/client-store.css";

export { Field } from "@youngkingz/ui";

export function ClientFrame({ eyebrow, title, description, children }: { eyebrow: string; title: string; description?: string; children: React.ReactNode }) {
  return <main className="client-shell">
    <a href="#client-content" className="client-skip-link">Saltar al contenido</a>
    <header className="client-header">
      <Link href="/?tienda=1" className="store-wordmark"><span className="prime-mark" aria-hidden="true" />AgendaTuTurno</Link>
      <div className="client-secure"><ShieldCheck size={16} aria-hidden="true" /> Seguridad de cuenta</div>
    </header>
    <section className="client-stage" id="client-content">
      <div className="client-intro"><p className="eyebrow">{eyebrow}</p><h1>{title}</h1>{description && <p>{description}</p>}</div>
      <div className="client-card">{children}</div>
    </section>
  </main>;
}

export function Message({ kind = "error", children }: { kind?: "error" | "success"; children: React.ReactNode }) {
  return <div className={`notice ${kind}`} role={kind === "error" ? "alert" : "status"}>{children}</div>;
}
