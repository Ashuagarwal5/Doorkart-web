import type { MetadataRoute } from "next";

// Personal and transactional pages are kept out of search results (they are also marked noindex).
export default function robots(): MetadataRoute.Robots {
  const origin = (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/cart", "/checkout", "/account", "/signin", "/wishlist", "/orders", "/order-success"],
    },
    sitemap: `${origin}/sitemap.xml`,
  };
}
