import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { Suspense } from "react";
import { ClientNavigation } from "@/features/public-store/ClientNavigation";
import "./globals.css";
import "./unified.css";

export const metadata: Metadata = { title: "Agenda · Turnos", description: "Reservas, agenda y atención de la barbería." };
export const viewport: Viewport = { viewportFit: "cover", themeColor: "#0B0A09" };

// CSP sin 'unsafe-eval': el JIT de Zod usa `new Function`. Se desactiva antes
// de que cualquier script de la aplicación cargue (global que Zod lee al
// inicializarse), mediante un inline script habilitado por nonce.
const ZOD_CSP_BOOTSTRAP = "globalThis.__zod_globalConfig=Object.assign(globalThis.__zod_globalConfig||{},{jitless:true})";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  return (
    <html lang="es">
      <head>
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: ZOD_CSP_BOOTSTRAP }} />
      </head>
      <body>
        {children}
        <Suspense fallback={null}>
          {(await headers()).get("x-commercial-slug") && <ClientNavigation />}
        </Suspense>
      </body>
    </html>
  );
}
