import { supabaseAdmin } from "../../lib/runtime.js";

export const MEDIA_PUBLIC_URL_TTL_SECONDS = 300;
const SIGNING_BATCH_SIZE = 100;

/** Sign only the public derivatives selected by the caller for this response. */
export async function signPublicDerivatives(paths: Iterable<string>) {
  const requested = [...new Set(paths)];
  const signed = new Map<string, string>();
  const storage = supabaseAdmin.storage.from("media");
  for (let from = 0; from < requested.length; from += SIGNING_BATCH_SIZE) {
    const batch = requested.slice(from, from + SIGNING_BATCH_SIZE);
    const { data } = await storage.createSignedUrls(batch, MEDIA_PUBLIC_URL_TTL_SECONDS);
    for (const entry of data ?? []) {
      if (!entry.error && entry.path && entry.signedUrl) signed.set(entry.path, entry.signedUrl);
    }
  }
  return signed;
}
