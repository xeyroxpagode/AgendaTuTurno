/** Orígenes HTTPS aprobados para fotos históricas previas a Storage. */
export function legacyImageOrigins(config: string | undefined): string[] {
  const origins = new Set<string>();
  for (const entry of config?.split(",") ?? []) {
    const url = URL.parse(entry.trim());
    if (url?.protocol === "https:" && !url.hostname.includes("*") && url.pathname === "/" && !url.username && !url.password && !url.search && !url.hash) {
      origins.add(url.origin);
    }
  }
  return [...origins];
}
