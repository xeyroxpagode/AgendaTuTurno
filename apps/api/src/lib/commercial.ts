import { commercialSlug } from "@youngkingz/contracts";
import { database, runtime } from "./runtime.js";

export function tenantOrigin(origin?: string) {
  if (!origin) return null;
  try {
    const url = new URL(origin);
    if (url.origin !== origin) return null;
    const local = url.protocol === "http:" && url.hostname.endsWith(".localhost")
      && runtime.corsAllowlist.includes(`http://localhost:${url.port}`);
    if (!local && (url.protocol !== "https:" || url.port)) return null;
    return commercialSlug(url.host, local);
  } catch { return null; }
}

export async function businessOrigin(businessId: string) {
  const [row] = await database.client`select public_slug from business.businesses where id=${businessId}`;
  const slug = row?.public_slug;
  if (!slug || commercialSlug(slug + ".localhost", true) !== slug) throw Error("Missing commercial slug");
  const web = new URL(runtime.webOrigin);
  return web.protocol === "http:" && ["localhost", "127.0.0.1"].includes(web.hostname)
    ? `http://${slug}.localhost:${web.port}` : `https://${slug}.agendatuturno.qd.je`;
}
