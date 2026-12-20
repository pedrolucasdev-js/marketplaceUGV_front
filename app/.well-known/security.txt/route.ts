import { SITE_URL } from "@/lib/site";

/**
 * /.well-known/security.txt (RFC 9116): diz a pesquisadores como reportar falhas de segurança.
 * Configure SECURITY_CONTACT (e-mail ou URL) no ambiente do front. O arquivo expira em 1 ano
 * a partir de cada build/requisição, como a RFC exige um campo Expires.
 */
export const dynamic = "force-dynamic";

export function GET() {
  const contact = process.env.SECURITY_CONTACT?.trim() || `mailto:security@${new URL(SITE_URL).hostname}`;
  const expires = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();
  const body = [
    `Contact: ${contact.includes(":") ? contact : `mailto:${contact}`}`,
    `Expires: ${expires}`,
    "Preferred-Languages: pt-BR, en",
    `Canonical: ${SITE_URL}/.well-known/security.txt`,
    `Policy: ${SITE_URL}/faq`,
    "",
  ].join("\n");
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=86400" },
  });
}
