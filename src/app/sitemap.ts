import type { MetadataRoute } from "next";
import { getAllProducts, getCatalog } from "@/lib/store-api";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  const [catalog, products] = await Promise.all([getCatalog(), getAllProducts()]);
  const pages = ["/", "/shop", "/categories", "/about", "/faq", "/contact", "/returns-and-replacements", "/privacy-policy", "/terms-and-conditions"];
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
