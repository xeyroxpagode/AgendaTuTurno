import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { ClientNavigation } from "@/features/public-store/ClientNavigation";
import "./globals.css";
import "./unified.css";

export const metadata: Metadata = { title: "Agenda · Turnos", description: "Reservas, agenda y atención de la barbería." };
export const viewport: Viewport = { viewportFit: "cover", themeColor: "#0B0A09" };

export default function RootLayout({ children }: { children: React.ReactNode }) {

  return (
    <html lang="es">
      <body>
        {children}
        <Suspense fallback={null}>
          <ClientNavigation />
        </Suspense>
      </body>
    </html>
  );
}
