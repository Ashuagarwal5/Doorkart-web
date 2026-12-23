import Link from "next/link";
import { ChevronRight } from "lucide-react";

const origin = () => (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");

// items: [{ label, href? }]. The last item is the current page. Also emits BreadcrumbList JSON-LD.
export function Breadcrumb({ items, className = "", tone = "dark" }) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.label,
      ...(item.href ? { item: `${origin()}${item.href}` } : {}),
    })),
  };
  return (
    <nav aria-label="Breadcrumb" className={className}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
      <ol className={`flex flex-wrap items-center gap-1.5 text-[13px] ${tone === "dark" ? "text-muted" : "text-white/75"}`}>
        {items.map((item, i) => (
          <li key={`${item.label}-${i}`} className="flex min-w-0 items-center gap-1.5">
            {item.href && i < items.length - 1 ? (
              <Link href={item.href} className="underline-offset-4 hover:underline">{item.label}</Link>
            ) : (
              <span aria-current="page" className={`line-clamp-1 break-all ${tone === "dark" ? "text-navy" : "text-white"}`}>{item.label}</span>
            )}
            {i < items.length - 1 && <ChevronRight size={13} aria-hidden="true" />}
          </li>
        ))}
      </ol>
    </nav>
  );
}
