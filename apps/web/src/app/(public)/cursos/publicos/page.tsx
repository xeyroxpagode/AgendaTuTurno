import { connection } from "next/server";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { EmptyState } from "@youngkingz/ui";
import { businessHref } from "@/features/public-store/api";
import "@/features/public-store/client-store.css";

/**
 * TP27 · REV-C08.02 · La discovery pública de cursos está apagada por defecto
 * en el MVP (flag server-side `PUBLIC_COURSES_ENABLED`). Esta ruta no consulta
 * la API ni muestra datos; la administración Staff vive en /cursos.
 */
export default async function PublicCoursesPage() {
  await connection();
  return (
    <main className="store-content store-courses">
      <header className="store-page-heading">
        <Link className="button ghost" href={businessHref("/", "", { tienda: "1" })}>
          <ArrowLeft size={18} aria-hidden="true" /> Volver al inicio
        </Link>
        <h1>Cursos</h1>
      </header>
      <EmptyState title="Cursos no disponibles" detail="La publicación de cursos está deshabilitada por ahora. Si sos del equipo, administralos desde el acceso Staff." />
    </main>
  );
}
