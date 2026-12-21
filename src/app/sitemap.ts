import type { MetadataRoute } from "next";
import { getCatalog, getProductPage } from "@/lib/store-api";
import type { Product } from "@/lib/types";

const MAX_PAGES = 40; // 40 x 50 = 2,000 products, far above today's catalogue.

/** Every active product, read page by page from GET /products (cached like the rest of the catalogue). */
async function allProducts(): Promise<Product[]> {
  const first = await getProductPage({ limit: "50", page: "1", sort: "newest" });
  if (!first) return [];
  const pages = Math.min(first.pagination.totalPages || 1, MAX_PAGES);
  const rest = await Promise.all(Array.from({ length: pages - 1 }, (_, i) => getProductPage({ limit: "50", page: String(i + 2), sort: "newest" })));
  const seen = new Map<string, Product>();
  for (const page of [first, ...rest]) for (const p of page?.items || []) seen.set(p.id, p);
  return [...seen.values()];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  const [catalog, products] = await Promise.all([getCatalog(), allProducts()]);
  const pages = ["/", "/shop", "/categories", "/about", "/faq", "/contact", "/privacy-policy", "/terms-and-conditions"];
  const fallback = products.length ? products : catalog.products;
  return [
    ...pages.map((path) => ({ url: `${origin}${path}`, changeFrequency: "weekly" as const, priority: path === "/" ? 1 : 0.5 })),
    ...catalog.categories.map((c) => ({ url: `${origin}/categories/${c.slug}`, changeFrequency: "daily" as const, priority: c.parentId ? 0.7 : 0.8 })),
    ...fallback.map((p) => ({
      url: `${origin}/products/${p.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.6,
      ...(p.images[0]?.url && p.images[0].url.startsWith("http") ? { images: [p.images[0].url] } : {}),
    })),
  ];
}
