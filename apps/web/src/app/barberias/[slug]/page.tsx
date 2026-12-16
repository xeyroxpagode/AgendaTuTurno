import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Storefront } from "@/features/public-store/Storefront";
import type { PublicBusiness } from "@/features/public-store/api";
import { clientSignedIn } from "@/features/public-store/session";

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:4100";
type Params = { params: Promise<{ slug: string }> };

/**
 * Resuelve el enlace público individual. Distingue tres resultados reales:
 * negocio visible, negocio inexistente/no publicado (404 neutro) y fallo de
 * infraestructura (error honesto, nunca un 404 que oculte la caída).
 */
async function resolve(slug: string): Promise<PublicBusiness | "missing"> {
  if (!SLUG.test(slug) || slug.length > 60) return "missing";
  const response = await fetch(`${apiUrl}/v1/public/businesses/by-slug/${encodeURIComponent(slug)}`, { cache: "no-store" });
  if (response.status === 404) return "missing";
  if (!response.ok) throw new Error(`No pudimos consultar la barbería (${response.status}).`);
  return (await response.json() as { business: PublicBusiness }).business;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const business = await resolve(slug).catch(() => "missing" as const);
  const name = business === "missing" ? null : business.name;
  return {
    title: name ? `${name} · Turnos y productos` : "AgendaTuTurno · Turnos y productos",
    description: name ? `Reservá turno en ${name}.` : "Encontrá tu barbería y reservá tu turno.",
    alternates: { canonical: `/barberias/${slug}` },
    robots: { index: Boolean(name), follow: Boolean(name) },
  };
}

export default async function Page({ params }: Params) {
  const { slug } = await params;
  const business = await resolve(slug);
  if (business === "missing") notFound();
  return <Storefront businessId={business.id} signedIn={await clientSignedIn()} />;
}
