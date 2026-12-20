import type { NextConfig } from "next";

/**
 * URL usada pelo servidor Next para falar com a API.
 *  - API_INTERNAL_URL: rede interna (ex.: http://api:3333 no Docker). Preferida no servidor.
 *  - NEXT_PUBLIC_API_URL: URL pública (embutida no bundle do navegador no momento do build).
 * Observação: rewrites são resolvidos no `next build`, então essas variáveis precisam existir no build.
 */
const backendUrl = (
  process.env.API_INTERNAL_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:3333"
).replace(/\/$/, "");

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
];

const nextConfig: NextConfig = {
  // Gera .next/standalone com um server.js mínimo: imagem Docker pequena, sem node_modules completo.
  output: "standalone",
  poweredByHeader: false,
  compress: true,
  async headers() {
    const noIndex = [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/admin/:path*", headers: noIndex },
      { source: "/auth/:path*", headers: noIndex },
      { source: "/client/(carrinho|pedidos|perfil|mensagens|favoritos)/:path*", headers: noIndex },
      { source: "/client/(carrinho|pedidos|perfil|mensagens|favoritos)", headers: noIndex },
      { source: "/parcerias", headers: noIndex },
      ...(process.env.NEXT_PUBLIC_NO_INDEX === "true" ? [{ source: "/:path*", headers: noIndex }] : []),
    ];
  },
  async rewrites() {
    return [
      { source: "/uploads/images/:path*", destination: `${backendUrl}/uploads/images/:path*` },
      { source: "/api/backend/:path*", destination: `${backendUrl}/api/:path*` },
    ];
  },
  async redirects() {
    return [
      { source: "/login", destination: "/auth/login", permanent: true },
      { source: "/register", destination: "/auth/register", permanent: true },
    ];
  },
};

export default nextConfig;
