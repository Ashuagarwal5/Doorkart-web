import type { Shop } from "@/lib/types";
import { toShopInfo } from "@/lib/shop";

/**
 * Structured data for search engines, from the shop's own settings (GET /shop): the store with its address and
 * phone, and the website with its product search. Nothing is invented: opening hours are left out because the
 * shop stores them as free text, not in the machine format search engines need.
 */
export function SiteSchema({ shop }: { shop: Shop | null }) {
  const origin = (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  const info = toShopInfo(shop);
  const data = [
    {
      "@context": "https://schema.org",
      "@type": "Store",
      "@id": `${origin}/#store`,
      name: shop?.name || "DoorKart",
      url: origin,
      logo: `${origin}/assets/doorkart-logo.png`,
      image: `${origin}/assets/doorkart-logo-horizontal.png`,
      telephone: `+91${info.phone}`,
      email: info.email,
      address: { "@type": "PostalAddress", streetAddress: info.address, addressCountry: "IN" },
      paymentAccepted: "Cash",
      currenciesAccepted: "INR",
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": `${origin}/#website`,
      name: "DoorKart",
      url: origin,
      potentialAction: {
        "@type": "SearchAction",
        target: { "@type": "EntryPoint", urlTemplate: `${origin}/shop?search={search_term_string}` },
        "query-input": "required name=search_term_string",
      },
    },
  ];
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
