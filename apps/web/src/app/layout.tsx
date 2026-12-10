import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { ClientNavigation } from "@/features/public-store/ClientNavigation";
import { createClient } from "@/lib/supabase/server";
import "./globals.css";
import "./unified.css";

export const metadata: Metadata = { title: "Agenda · Turnos", description: "Reservas, agenda y atención de la barbería." };
export const viewport: Viewport = { viewportFit: "cover", themeColor: "#0B0A09" };

async function isStaffSession(): Promise<boolean> {
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) return false;
    const base = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:4100";
    const response = await fetch(`${base}/v1/iam/context`, {
      headers: { authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!response.ok) return false;
    const payload = await response.json().catch(() => ({}));
    const role = payload.context?.role ?? payload.role;
    return role === "OWNER" || role === "BARBER" || role === "RECEPTIONIST";
  } catch {
    return false;
  }
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const staff = await isStaffSession();
  return (
    <html lang="es">
      <body>
        {children}
        {!staff && (
          <Suspense fallback={<p role="status">Verificando tu función…</p>}>
            <ClientNavigation />
          </Suspense>
        )}
      </body>
    </html>
  );
}
