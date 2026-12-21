import { connection } from "next/server";
import { MisReservasClient } from "./MisReservasClient";

// CSP con nonce: la página debe renderizarse dinámicamente.
export default async function MisReservasPage() {
  await connection();
  return <MisReservasClient />;
}
