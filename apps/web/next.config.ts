import type { NextConfig } from "next";

/**
 * CL11 / PRO-10 / PRO-11 / PRO-12 / PRO-24 · headers de seguridad.
 *
 * La CSP estricta con nonce por request se emite en `proxy.ts` (única fuente:
 * dos cabeceras CSP se combinarían). Aquí sólo cabeceras estáticas.
 * HSTS sólo se emite cuando el entorno sirve HTTPS real (no en QA local HTTP).
 */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  ...(process.env.YKZ_HTTPS === "1"
    ? [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }]
    : []),
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  distDir: process.env.YKZ_WEB_DIST_DIR ?? ".next",
  transpilePackages: ["@youngkingz/ui", "@youngkingz/contracts"],
  // QA local: el browser se conecta por 127.0.0.1; Next 16 exige declarar
  // explícitamente el origen o no hidrata los componentes cliente.
  allowedDevOrigins: ["127.0.0.1", "localhost", "*.localhost"],
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
};
export default nextConfig;
