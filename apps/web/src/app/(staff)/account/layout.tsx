"use client";

import { internalPath } from "@/lib/commercial-routes";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStaffAccess } from "@/components/AppShell";

export default function AccountAreaLayout({ children }: { children: React.ReactNode }) {
  const pathname = internalPath(usePathname());
  const role = useStaffAccess()?.context.role;
  const localBackLink = pathname === "/account/schedule" || pathname === "/account/economia"
    || (pathname === "/account" && role === "BARBER");
  return <>{!localBackLink && <nav className="staff-section-nav" aria-label="Volver a herramientas y cuenta">
    <Link className="button ghost" href="/mas">Volver a Más</Link>
  </nav>}{children}</>;
}
