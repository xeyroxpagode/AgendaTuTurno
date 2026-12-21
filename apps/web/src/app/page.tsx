import { headers } from "next/headers";
import { Storefront } from "@/features/public-store/Storefront";
import { clientSignedIn } from "@/features/public-store/session";
import type { PublicBusiness } from "@/features/public-store/api";

async function currentBusiness(): Promise<PublicBusiness | null> {
  const value = (await headers()).get("x-store-data");
  return value ? JSON.parse(decodeURIComponent(value)) : null;
}

export async function generateMetadata() {
  const business = await currentBusiness();
  const title = business ? business.name + " · Turnos y productos" : "AgendaTuTurno";
  const description = business?.tagline ?? "Reservá tu próximo turno en tu barbería.";
  const index = process.env.NEXT_PUBLIC_ROBOTS_INDEX !== "0";
  return { title, description, robots: { index, follow: index },
    openGraph: { title, description, ...(business?.coverUrl ? { images: [business.coverUrl] } : {}) } };
}

export default async function Home() {
  const business = await currentBusiness();
  if (!business) return <main className="content">
    <h1>AgendaTuTurno</h1>
    <h2>Reservá tu próximo turno</h2>
    <p>Para ver servicios, horarios y productos, abrí el enlace de tu barbería.</p>
  </main>;
  return <Storefront businessId={business.id} directory={{ businesses: [business] }} signedIn={await clientSignedIn()} />;
}
