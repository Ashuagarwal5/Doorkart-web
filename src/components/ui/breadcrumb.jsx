import Link from "next/link";
import { ChevronRight } from "lucide-react";

const origin = () => (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");

// items: [{ label, href? }]. The last item is the current page. Also emits BreadcrumbList JSON-LD.
// Phones: always one line. A long trail leaves out the current page, whose name is the title right below it.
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
  const long = items.length > 3;
  return (
    <nav aria-label="Breadcrumb" className={className}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
      <ol className={`flex flex-wrap items-center gap-1.5 text-[13px] max-[760px]:flex-nowrap max-[760px]:overflow-x-auto max-[760px]:whitespace-nowrap max-[760px]:no-scrollbar ${tone === "dark" ? "text-muted" : "text-white/75"}`}>
        {items.map((item, i) => (
          <li key={`${item.label}-${i}`} className={`flex items-center gap-1.5 ${i < items.length - 1 ? "max-[760px]:flex-none" : `min-w-0 ${long ? "max-[760px]:hidden" : ""}`}`}>
            {item.href && i < items.length - 1 ? (
              <Link href={item.href} className="underline-offset-4 hover:underline max-[760px]:py-1.5">{item.label}</Link>
            ) : (
              <span aria-current="page" className={`line-clamp-1 break-all whitespace-normal ${tone === "dark" ? "text-navy" : "text-white"}`}>{item.label}</span>
            )}
            {i < items.length - 1 && <ChevronRight size={13} className={long && i === items.length - 2 ? "max-[760px]:hidden" : ""} aria-hidden="true" />}
          </li>
        ))}
      </ol>
    </nav>
  );
}
