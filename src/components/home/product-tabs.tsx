"use client";
// Homepage product row: tabs (Most bought / Featured / New arrivals / Best offers) and category chips over one scrolling row.
// The "All" view of each tab arrives from the server; picking a chip loads that category live from the API.
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { ProductCard } from "../product-card";
import { storeRequest } from "@/lib/client-api";
import { bestOffers } from "@/lib/merch";
import type { Product } from "@/lib/types";

export type TabKey = "bought" | "featured" | "new" | "offers";
// A tab without products is not shown. "Most bought" has no page of its own, so no "View all".
const TABS: { key: TabKey; label: string; href: string | null; note?: string }[] = [
  { key: "bought", label: "Most bought", href: null, note: "Bought by the most customers in the last 90 days." },
  { key: "featured", label: "Featured", href: "/shop?featured=true" },
  { key: "new", label: "New arrivals", href: "/shop?new=true" },
  { key: "offers", label: "Best offers", href: "/shop" },
];

export function ProductTabs({
  initial,
  chips,
}: {
  initial: Record<TabKey, Product[]>;
  chips: { slug: string; name: string }[];
}) {
  const available = TABS.filter((t) => initial[t.key].length > 0);
  const [tab, setTab] = useState<TabKey>(available[0]?.key || "featured");
  const [chip, setChip] = useState("");
  const [live, setLive] = useState<{ key: string; items: Product[] | null; error: boolean }>({ key: "", items: null, error: false });
  const key = `${tab}|${chip}`;

  useEffect(() => {
    if (!chip) return;
    const controller = new AbortController();
    const query = new URLSearchParams({ category: chip, limit: tab === "offers" ? "50" : "10", sort: "newest" });
    if (tab === "featured") query.set("featured", "true");
    if (tab === "new") query.set("new", "true");
    storeRequest(tab === "bought" ? `/most-bought?category=${encodeURIComponent(chip)}` : `/products?${query}`, { signal: controller.signal })
      .then((data: { items: Product[] }) => setLive({ key, items: tab === "offers" ? bestOffers(data.items) : data.items.slice(0, 10), error: false }))
      .catch(() => !controller.signal.aborted && setLive({ key, items: null, error: true }));
    return () => controller.abort();
  }, [chip, tab, key]);

  const items = chip ? (live.key === key ? live.items : null) : initial[tab];
  const loading = chip !== "" && live.key !== key;
  const current = TABS.find((t) => t.key === tab)!;
  const viewAll = tab === "bought" ? null : chip ? `/categories/${chip}${tab === "featured" ? "?featured=true" : tab === "new" ? "?new=true" : ""}` : current.href;
  if (!available.length) return null;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Product lists" className="flex max-w-full gap-1 overflow-x-auto rounded-full bg-surface-soft p-1 no-scrollbar">
          {available.map((t) => (
            <button
              key={t.key}
              role="tab"
              type="button"
              aria-selected={tab === t.key}
              onClick={() => setTab(t.key)}
              className={`h-10 flex-none rounded-full px-4 text-sm font-semibold transition-colors max-[560px]:px-3 ${tab === t.key ? "bg-blue text-white" : "text-navy hover:bg-white"}`}
            >
              {t.label}
            </button>
          ))}
        </div>
        {viewAll && (
          <Link href={viewAll} className="group inline-flex items-center gap-1 text-sm font-semibold text-blue hover:text-blue-hover max-[560px]:hidden">
            View all <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
          </Link>
        )}
      </div>
      {current.note && <p className="mt-3 text-sm text-text-muted">{current.note}</p>}
      <div className="relative mt-4 flex gap-2 overflow-x-auto pb-1 no-scrollbar" role="group" aria-label="Filter by category">
        {[{ slug: "", name: "All" }, ...chips].map((c) => (
          <button
            key={c.slug || "all"}
            type="button"
            aria-pressed={chip === c.slug}
            onClick={() => setChip(c.slug)}
            className={`h-9 flex-none rounded-full border px-4 text-[13px] font-medium transition-colors ${
              chip === c.slug ? "border-blue bg-blue text-white" : "border-border bg-white text-navy hover:border-navy"
            }`}
          >
            {c.name}
          </button>
        ))}
      </div>
      <div className="mt-5" role="tabpanel" aria-label={current.label} aria-busy={loading}>
        {loading ? (
          <Row>
            {[0, 1, 2, 3, 4].map((n) => (
              <div key={n} className="aspect-[3/4.6] animate-pulse rounded-[14px] bg-surface-soft" />
            ))}
          </Row>
        ) : items && items.length ? (
          <Row label={current.label}>
            {items.map((p, i) => (
              <ProductCard key={p.id} product={p} priority={i < 2} sizes="(max-width: 760px) 46vw, (max-width: 1050px) 31vw, 240px" />
            ))}
          </Row>
        ) : (
          <p className="rounded-[14px] bg-surface-soft px-5 py-10 text-center text-sm text-text-muted">
            {live.error ? "We couldn’t load these products. Please try again." : "Nothing here in this category yet. Try another chip."}
          </p>
        )}
      </div>
      {viewAll && (
        <Link href={viewAll} className="mt-4 flex h-11 items-center justify-center gap-1.5 rounded-full border border-border text-sm font-semibold text-navy min-[561px]:hidden">
          View all <ArrowRight size={15} aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}

/**
 * Full-width product row: exactly 5 / 4 / 3 cards fill the row on desktop and tablet (2.2 on phones),
 * and any extra cards scroll sideways, with arrow buttons on wider screens.
 */
export function Row({ children, label }: { children: ReactNode; label?: string }) {
  const track = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: true });
  const measure = () => {
    const el = track.current;
    if (el) setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 8 });
  };
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      const fits = el.scrollLeft + el.clientWidth >= el.scrollWidth - 8;
      setEdge({ start: el.scrollLeft < 8, end: fits });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const scroll = (dir: number) => {
    const el = track.current;
    if (!el) return;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * el.clientWidth, behavior: smooth ? "smooth" : "auto" });
  };
  const arrow =
    "absolute top-[32%] z-10 grid size-11 place-items-center rounded-full border border-border bg-white text-navy shadow-lift transition-opacity hover:border-navy max-[760px]:hidden";
  return (
    <div className="relative">
      <div
        ref={track}
        onScroll={measure}
        role={label ? "region" : undefined}
        aria-label={label}
        tabIndex={label ? 0 : undefined}
        className="relative grid snap-x snap-mandatory auto-cols-[calc((100%-64px)/5)] grid-flow-col gap-4 overflow-x-auto pb-1 no-scrollbar max-[1280px]:auto-cols-[calc((100%-48px)/4)] max-[1050px]:auto-cols-[calc((100%-32px)/3)] max-[760px]:auto-cols-[44%] max-[760px]:gap-3 [&>*]:snap-start"
      >
        {children}
      </div>
      {!edge.start && (
        <button type="button" aria-label="Scroll back" onClick={() => scroll(-1)} className={`${arrow} -left-4`}>
          <ChevronLeft size={20} />
        </button>
      )}
      {!edge.end && (
        <button type="button" aria-label="Scroll forward" onClick={() => scroll(1)} className={`${arrow} -right-4`}>
          <ChevronRight size={20} />
        </button>
      )}
    </div>
  );
}
