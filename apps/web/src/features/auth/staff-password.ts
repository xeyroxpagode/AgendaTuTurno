import { createClient } from "@supabase/supabase-js";

export function createStaffProofClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:55321",
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "local-anon-key-required",
    {
      auth: {
        storageKey: "ykz-staff-password-proof",
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    },
  );
}
