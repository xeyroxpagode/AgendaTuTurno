import type { Metadata } from "next";
import { cache } from "react";
import { Storefront } from "@/features/public-store/Storefront";
import { publicStore } from "@/features/public-store/api";
import { clientSignedIn } from "@/features/public-store/session";

const loadDirectory = cache(() => publicStore.businesses().catch(() => null));
type HomeParams = { businessId?: string; elegir?: string };

// La raíz nunca elige barbería por su cuenta: sin elección explícita es la
// landing general con directorio, aunque exista una sola barbería pública.
function storefrontId(params: HomeParams) {
  if (params.elegir === "1") return "";
  return typeof params.businessId === "string" ? params.businessId : "";
}

/**
 * CL24 · Metadata comercial real de la portada: título/descripción del
 * negocio, canonical y robots por entorno. Las superficies privadas
 * (/cliente, Staff) declaran noindex en sus propios layouts.
 */
export async function generateMetadata({ searchParams }: { searchParams: Promise<HomeParams> }): Promise<Metadata> {
  const [params, directory] = await Promise.all([searchParams, loadDirectory()]);
  const id = storefrontId(params);
  const business = directory?.businesses.find((entry) => entry.id === id);
  const title = business ? `${business.name} · Turnos y productos` : "AgendaTuTurno · Turnos y productos";
  const description = business?.tagline ?? "Reservá tu turno y prepará tu pedido en la barbería.";
  const indexable = process.env.NEXT_PUBLIC_ROBOTS_INDEX !== "0";
  return {
    title, description,
    alternates: { canonical: "/" },
    robots: { index: indexable, follow: indexable },
    openGraph: { title, description, type: "website", ...(business?.coverUrl ? { images: [business.coverUrl] } : {}) },
  };
}

/**
 * REV-S07.02 · La raíz es SIEMPRE la tienda comercial, con sesión o sin ella.
 *
 * No se consulta IAM Staff, no hay chooser de contexto y no existe redirect
 * automático hacia superficies Staff: el acceso del equipo es una URL directa
 * e independiente (`/login`). Una identidad dual conserva sus roles; sólo ve
 * la tienda aquí. La autorización real de superficies privadas vive en el
 * servidor/API, nunca en esta página.
 */
export default async function Home({ searchParams }: { searchParams: Promise<HomeParams> }) {
  const [params, directory] = await Promise.all([searchParams, loadDirectory()]);
  const businessId = storefrontId(params);

  // Estado sólo para presentación ("Mis turnos" vs "Ingresar"): nunca redirige.
  const signedIn = await clientSignedIn();

  return <Storefront businessId={businessId} signedIn={signedIn} />;
}
