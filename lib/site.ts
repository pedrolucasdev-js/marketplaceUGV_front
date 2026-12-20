/**
 * Informações públicas do site usadas em SEO e arquivos de segurança.
 *
 * NEXT_PUBLIC_SITE_URL: URL pública do site (ex.: https://seudominio.com.br).
 * Sem ela: o domínio de produção da Vercel (se houver) e depois NEXT_PUBLIC_API_URL (no VPS é o mesmo domínio).
 */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  // Na Vercel: domínio de produção do projeto (sem protocolo), definido automaticamente.
  (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`) ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:3000"
).replace(/\/$/, "");

/** URL usada pelo servidor Next para consultar a API (rede interna no Docker). */
export const SERVER_API_URL = (
  process.env.API_INTERNAL_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:3333"
).replace(/\/$/, "");

/** true quando o site não deve ser indexado (homologação, previews). */
export const NO_INDEX = process.env.NEXT_PUBLIC_NO_INDEX === "true";

/**
 * Áreas privadas ou sem valor para buscadores. As rotas autenticadas já são protegidas
 * pelo proxy (proxy.ts); aqui apenas pedimos aos robôs que não as rastreiem.
 */
export const PRIVATE_PATHS = [
  "/admin/",
  "/api/",
  "/auth/",
  "/client/carrinho",
  "/client/pedidos",
  "/client/perfil",
  "/client/mensagens",
  "/client/favoritos",
  "/parcerias",
  "/uploads/models/",
];
