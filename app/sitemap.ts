import type { MetadataRoute } from "next";
import { NO_INDEX, SERVER_API_URL, SITE_URL } from "@/lib/site";

/** Regenera o sitemap no máximo uma vez por hora. */
export const revalidate = 3600;

const PAGE_SIZE = 100;
const MAX_PAGES = 50; // até 5.000 produtos (limite do protocolo: 50.000 URLs)

interface SitemapProduct {
  item_id: number;
  creator_id?: number;
  updated_at?: string;
}

async function fetchPublicProducts(): Promise<SitemapProduct[]> {
  const products: SitemapProduct[] = [];
  try {
    for (let page = 0; page < MAX_PAGES; page++) {
      const response = await fetch(
        `${SERVER_API_URL}/api/products?limit=${PAGE_SIZE}&offset=${page * PAGE_SIZE}`,
        { signal: AbortSignal.timeout(5000), next: { revalidate } },
      );
      if (!response.ok) break;
      const body = (await response.json()) as { data?: { products?: SitemapProduct[]; total?: number } };
      const batch = body.data?.products ?? [];
      products.push(...batch);
      if (batch.length < PAGE_SIZE || products.length >= (body.data?.total ?? 0)) break;
    }
  } catch {
    // API indisponível (ex.: durante o build do Docker): publica só as páginas fixas.
  }
  return products;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (NO_INDEX) return [];

  const now = new Date();
  const staticPages: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/client/home`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/client/produtos_view`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/faq`, lastModified: now, changeFrequency: "monthly", priority: 0.4 },
  ];

  const products = await fetchPublicProducts();
  const sellers = new Set<number>();
  const productPages: MetadataRoute.Sitemap = products.map((product) => {
    if (product.creator_id) sellers.add(product.creator_id);
    return {
      url: `${SITE_URL}/client/produtos/${product.item_id}`,
      lastModified: product.updated_at ? new Date(product.updated_at) : now,
      changeFrequency: "weekly",
      priority: 0.7,
    };
  });
  const sellerPages: MetadataRoute.Sitemap = [...sellers].map((id) => ({
    url: `${SITE_URL}/client/vendedor/${id}`,
    changeFrequency: "weekly",
    priority: 0.5,
  }));

  return [...staticPages, ...productPages, ...sellerPages];
}
