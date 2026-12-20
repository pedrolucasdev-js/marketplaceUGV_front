import type { MetadataRoute } from "next";
import { NO_INDEX, PRIVATE_PATHS, SITE_URL } from "@/lib/site";

/** Robôs de IA/raspagem que não devem coletar o catálogo. */
const BLOCKED_SCRAPERS = ["GPTBot", "CCBot", "Bytespider", "ClaudeBot", "anthropic-ai", "Google-Extended", "PerplexityBot"];

export default function robots(): MetadataRoute.Robots {
  if (NO_INDEX) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVATE_PATHS },
      { userAgent: BLOCKED_SCRAPERS, disallow: "/" },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
