import { connection } from "next/server";
import Link from "next/link";

// CSP con nonce: la página de error también se renderiza dinámicamente para
// recibir el nonce de sus scripts de framework.
export default async function NotFound() {
  await connection();
  return (
    <main className="content">
      <h1>404</h1>
      <p>No encontramos esta página.</p>
      <Link className="button secondary" href="/">Volver al inicio</Link>
    </main>
  );
}
