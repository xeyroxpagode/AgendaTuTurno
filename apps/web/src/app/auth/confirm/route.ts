import { type EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeReturnTo } from "@/lib/return-to";

// REV-S06.03 · `next` es query no confiable: sólo superficies Staff internas.
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const host = request.headers.get("host")!;
  const origin = new URL(request.url);
  origin.host = host;
  if (origin.hostname.endsWith(".agendatuturno.qd.je")) origin.protocol = "https:";
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;
  const next = safeReturnTo(url.searchParams.get("next"), "STAFF", "/team");
  if (tokenHash && type) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) return NextResponse.redirect(new URL(next, origin));
  }
  return NextResponse.redirect(new URL("/login?reason=invalid-invitation", origin));
}
