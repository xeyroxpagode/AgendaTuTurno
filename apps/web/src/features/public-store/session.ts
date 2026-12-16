import { createClient } from "@/lib/supabase/server";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:4100";

/**
 * Estado de presentación del Cliente ("Mis turnos" vs "Ingresar").
 * Nunca redirige ni autoriza: sólo decide el copy del footer comercial.
 * Un fallo de red devuelve false; ninguna sesión cambia por esto.
 */
export async function clientSignedIn(): Promise<boolean> {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return false;
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return false;
    const response = await fetch(`${apiUrl}/v1/client-auth/status`, {
      headers: { authorization: `Bearer ${session.access_token}` },
      cache: "no-store",
    });
    if (!response.ok) return false;
    const profile = await response.json() as { status: string };
    return profile.status === "ACTIVE";
  } catch {
    return false;
  }
}
