"use client";

import { CalendarDays, House, ShoppingBag, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { internalPath } from "@/lib/commercial-routes";
import { usePathname, useSearchParams } from "next/navigation";
import { BottomNavigation } from "@/components/BottomNavigation";
import { clientApi } from "@/features/client-auth/api";
import { createClient } from "@/lib/supabase/client";
import { businessHref } from "./api";

export function ClientNavigation() {
  const route = internalPath(usePathname());
  const businessId = useSearchParams().get("businessId") ?? "";
  const products = route.startsWith("/productos") || route.startsWith("/pedidos");
  const privateAccount = ["/cliente/mis-cosas", "/cliente/mis-reservas", "/cliente/cuenta"].includes(route);
  const account = route === "/mis-reservas" || privateAccount;
  const storefront = route === "/" || route === "/cursos/publicos";
  const storefrontSurface = products || account || storefront;
  const [registeredClient, setRegisteredClient] = useState(false);

  useEffect(() => {
    if (!storefrontSurface || privateAccount) return;
    let current = true;
    const auth = createClient().auth;
    void auth.getSession().then(async ({ data }) => {
      const profile = data.session ? await clientApi.status() : null;
      if (current) setRegisteredClient(profile?.status === "ACTIVE");
    }).catch(() => { if (current) setRegisteredClient(false); });
    return () => { current = false; };
  }, [route, storefrontSurface, privateAccount]);

  if (!storefrontSurface) return null;

  const homeHref = businessHref("/", businessId, { tienda: "1" });
  const productHref = businessHref("/productos", businessId);
  const reservationsHref = businessHref(privateAccount || registeredClient ? "/cliente/mis-cosas" : "/mis-reservas", businessId);
  const items = [
    { href: homeHref, label: "Inicio", icon: <House size={20} aria-hidden="true" /> },
    { href: productHref, label: "Productos", icon: <ShoppingBag size={20} aria-hidden="true" /> },
    { href: reservationsHref, label: "Mis turnos", icon: <UserRound size={20} aria-hidden="true" /> },
    { href: businessHref("/reservar", businessId), label: "Reservar", icon: <CalendarDays size={20} aria-hidden="true" />, action: true },
  ];
  return <BottomNavigation items={items} active={products ? productHref : account ? reservationsHref : homeHref} label="Navegación de clientes" />;
}
