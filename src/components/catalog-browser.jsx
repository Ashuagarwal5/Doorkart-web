"use client";
import { useEffect, useRef, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, Search, SearchX, SlidersHorizontal, X } from "lucide-react";
import { ProductCard } from "./product-card";
import { storeRequest } from "@/lib/client-api";
import { button, buttonOutline, buttonSmall, emptyState, emptyText, emptyTitle, listingGrid, notice, shimmer } from "@/lib/ui";

const SORTS = [
  ["newest", "Newest first"],
  ["price_asc", "Price: low to high"],
  ["price_desc", "Price: high to low"],
  ["name_asc", "Name: A to Z"],
];
const sectionTitle = "mb-3 text-xs font-semibold tracking-[0.16em] text-muted uppercase";
const FOCUSABLE = 'a[href],button:not(:disabled),input,select,[tabindex]:not([tabindex="-1"])';

// Whole-rupee price bounds from the URL (?minPrice=99&maxPrice=199), sent to the API in paise.
const rupees = (value) => {
  const n = Math.floor(Number(value));
  return Number.isFinite(n) && n > 0 && n <= 1000000 ? n : 0;
};

// `initial` is the first unfiltered page (newest first), fetched and cached on the server, so the listing shows
// products without waiting for a client request. Filters, search, sort and later pages use the live API.
export function CatalogBrowser({ catalog, category, initial = null }) {
  const params = useSearchParams();
  const router = useRouter();
  const search = params.get("search") || "";
  const selected = category || params.get("category") || "";
  const sort = SORTS.some(([v]) => v === params.get("sort")) ? params.get("sort") : "newest";
  const pageNumber = Math.max(1, Math.floor(Number(params.get("page")) || 1));
  const isNew = params.get("new") === "true";
  const inStock = params.get("inStock") === "true";
  const featured = params.get("featured") === "true";
  const minPrice = rupees(params.get("minPrice"));
  const maxPrice = rupees(params.get("maxPrice"));
  const [state, setState] = useState({ key: "", data: null, error: "" });
  const [retry, setRetry] = useState(0);
  const [sheet, setSheet] = useState(null); // "filter" | "sort" | null
  const sheetRef = useRef(null);

  const query = new URLSearchParams({ limit: "12", page: String(pageNumber), sort });
  if (selected) query.set("category", selected);
  if (search) query.set("search", search.slice(0, 100));
  if (isNew) query.set("new", "true");
  if (inStock) query.set("inStock", "true");
  if (featured) query.set("featured", "true");
  if (minPrice) query.set("minPrice", String(minPrice * 100));
  if (maxPrice) query.set("maxPrice", String(maxPrice * 100));
  const queryString = query.toString();
  const requestKey = `${queryString}#${retry}`;
  // The unfiltered first page comes from the server (`initial`). It used to be derived from the cached catalogue,
  // but only while the store had fewer than 50 products; with more, every visit waited on a client fetch and
  // showed skeletons until it returned (or forever when the page never hydrated, e.g. on a LAN address).
  const baseView =
    !search && !isNew && !inStock && !featured && !minPrice && !maxPrice && sort === "newest" && pageNumber === 1 &&
    (category || !params.get("category"));
  const instant = baseView && initial ? initial : null;
  const hasInstant = instant !== null;
  const loading = !catalog.demo && !instant && state.key !== requestKey;
  const result = instant || (state.key === requestKey ? state.data : null);
  const error = !instant && state.key === requestKey ? state.error : "";

  useEffect(() => {
    if (catalog.demo || hasInstant) return;
    let cancelled = false;
    storeRequest(`/products?${queryString}`)
      .then((data) => !cancelled && setState({ key: requestKey, data, error: "" }))
      .catch((e) => !cancelled && setState({ key: requestKey, data: null, error: e.message }));
    return () => {
      cancelled = true;
    };
  }, [catalog.demo, hasInstant, queryString, requestKey]);

  // Bottom sheet: scroll lock, Esc, focus trap.
  useEffect(() => {
    if (!sheet) return;
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const frame = requestAnimationFrame(() => sheetRef.current?.querySelector("[data-autofocus]")?.focus());
    const onKey = (e) => {
      if (e.key === "Escape") setSheet(null);
      if (e.key === "Tab" && sheetRef.current) {
        const items = [...sheetRef.current.querySelectorAll(FOCUSABLE)];
        if (e.shiftKey && document.activeElement === items[0]) {
          e.preventDefault();
          items.at(-1).focus();
        } else if (!e.shiftKey && document.activeElement === items.at(-1)) {
          e.preventDefault();
          items[0].focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, [sheet]);

  let items = result?.items || [];
  let total = result?.pagination.total || 0;
  let totalPages = result?.pagination.totalPages || 0;
  if (catalog.demo) {
    items = catalog.products.filter(
      (p) =>
        (!selected || p.category.slug === selected) &&
        (!isNew || p.isNew) &&
        (!featured || p.isFeatured) &&
        (!inStock || p.inStock) &&
        `${p.name} ${p.description}`.toLowerCase().includes(search.toLowerCase()),
    );
    if (sort === "price_asc") items = [...items].sort((a, b) => a.sellingPricePaise - b.sellingPricePaise);
    if (sort === "price_desc") items = [...items].sort((a, b) => b.sellingPricePaise - a.sellingPricePaise);
    if (sort === "name_asc") items = [...items].sort((a, b) => a.name.localeCompare(b.name));
    total = items.length;
    totalPages = Math.ceil(total / 12);
    items = items.slice((pageNumber - 1) * 12, pageNumber * 12);
  }

  const base = category ? `/categories/${category}` : "/shop";
  function change(key, value) {
    const next = new URLSearchParams(params.toString());
    if (key === "price") {
      next.delete("minPrice");
      next.delete("maxPrice");
    } else if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.delete("page");
    const qs = next.toString();
    router.push(qs ? `${base}?${qs}` : base, { scroll: false });
  }
  const reset = () => router.push(category ? base : "/shop", { scroll: false });

  const activeFilters = [
    search && { key: "search", label: `“${search}”` },
    inStock && { key: "inStock", label: "In stock" },
    isNew && { key: "new", label: "New arrivals" },
    featured && { key: "featured", label: "Best sellers" },
    (minPrice || maxPrice) && {
      key: "price",
      label: minPrice && maxPrice ? `₹${minPrice}–₹${maxPrice}` : maxPrice ? `Under ₹${maxPrice}` : `₹${minPrice} and above`,
    },
    !category && selected && { key: "category", label: catalog.categories.find((c) => c.slug === selected)?.name || selected },
  ].filter(Boolean);
  const hasFilters = activeFilters.length > 0 || sort !== "newest";

  const filters = (
    <div className="grid gap-6">
      <div>
        <h3 className={sectionTitle}>Category</h3>
        <ul className="grid gap-0.5">
          {[{ id: "all", slug: "", name: "All products" }, ...catalog.categories].map((c) => {
            const on = (selected || "") === c.slug;
            return (
              <li key={c.id}>
                <Link
                  href={c.slug ? `/categories/${c.slug}` : "/shop"}
                  onClick={() => setSheet(null)}
                  aria-current={on ? "page" : undefined}
                  className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-[15px] transition-colors ${on ? "bg-mist font-semibold text-navy" : "text-sub hover:bg-ivory hover:text-navy"}`}
                >
                  {c.name}
                  {on && <span className="size-1.5 rounded-full bg-orange" aria-hidden="true" />}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
      <div>
        <h3 className={sectionTitle}>Availability</h3>
        <label className="flex min-h-11 items-center gap-3 text-[15px] text-ink">
          <input type="checkbox" checked={inStock} onChange={(e) => change("inStock", e.target.checked ? "true" : "")} />
          In stock only
        </label>
        <label className="flex min-h-11 items-center gap-3 text-[15px] text-ink">
          <input type="checkbox" checked={isNew} onChange={(e) => change("new", e.target.checked ? "true" : "")} />
          New arrivals
        </label>
      </div>
    </div>
  );

  const sortSelect = (
    <label className="inline-flex items-center gap-2 text-sm text-sub">
      <span className="max-[760px]:sr-only">Sort by</span>
      <select
        className="rounded-full border border-navy/55 bg-white py-2.5 pr-8 pl-4 text-sm font-medium text-navy"
        value={sort}
        onChange={(e) => change("sort", e.target.value === "newest" ? "" : e.target.value)}
      >
        {SORTS.map(([v, l]) => (
          <option key={v} value={v}>{l}</option>
        ))}
      </select>
    </label>
  );

  return (
    <div>
      {catalog.demo && (
        <p className={notice}>You’re exploring our sample collection. Products and prices are illustrative; checkout is not open yet.</p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 border-y border-line py-3">
        <p className="text-sm text-sub" role="status">
          {loading ? "Finding your favourites…" : <><strong className="font-semibold text-navy">{total}</strong> {total === 1 ? "product" : "products"}</>}
        </p>
        <div className="flex items-center gap-3">
          <button type="button" className={`${buttonSmall} min-[901px]:hidden`} onClick={() => setSheet("filter")} aria-haspopup="dialog">
            <SlidersHorizontal size={16} /> Filters{activeFilters.length > 0 ? ` (${activeFilters.length})` : ""}
          </button>
          <button type="button" className={`${buttonSmall} min-[901px]:hidden`} onClick={() => setSheet("sort")} aria-haspopup="dialog">
            Sort
          </button>
          <div className="max-[900px]:hidden">{sortSelect}</div>
        </div>
      </div>

      {activeFilters.length > 0 && (
        <ul className="flex flex-wrap items-center gap-2 pt-4" aria-label="Active filters">
          {activeFilters.map((f) => (
            <li key={f.key}>
              <button type="button" onClick={() => change(f.key, "")} className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-mist px-3.5 text-[13px] font-medium text-navy hover:bg-navy hover:text-white" aria-label={`Remove filter ${f.label}`}>
                {f.label} <X size={13} />
              </button>
            </li>
          ))}
          <li>
            <button type="button" onClick={reset} className="px-2 text-[13px] font-semibold text-blue underline-offset-4 hover:underline">Reset all</button>
          </li>
        </ul>
      )}

      <div className="grid grid-cols-[200px_1fr] gap-8 pt-6 max-[1050px]:grid-cols-[180px_1fr] max-[1050px]:gap-6 max-[900px]:block">
        <aside className="max-[900px]:hidden" aria-label="Filters">
          <div className="sticky top-24">
            <form
              className="mb-6 flex items-center gap-2 rounded-full border border-navy/55 bg-white pr-1 pl-4 focus-within:border-blue"
              key={search}
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                change("search", String(new FormData(e.currentTarget).get("search") || "").trim());
              }}
            >
              <Search size={16} className="flex-none text-muted" aria-hidden="true" />
              <input className="h-10 min-w-0 flex-1 bg-transparent text-sm outline-none" name="search" type="search" maxLength={100} defaultValue={search} placeholder="Search this collection" aria-label="Search catalogue" />
            </form>
            {filters}
          </div>
        </aside>

        <div>
          {error ? (
            <div className={emptyState} role="alert">
              <SearchX size={40} />
              <h2 className={emptyTitle}>We couldn’t load these products.</h2>
              <p className={emptyText}>{error}</p>
              <button className={button} onClick={() => setRetry((n) => n + 1)}>Try again</button>
            </div>
          ) : loading ? (
            <div className={listingGrid} aria-label="Loading products" aria-busy="true">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n}>
                  <div className={`aspect-[4/5] rounded-2xl ${shimmer}`} />
                  <span className={`mt-4 block h-3 w-4/5 rounded ${shimmer}`} />
                  <span className={`mt-3 block h-3 w-2/5 rounded ${shimmer}`} />
                </div>
              ))}
            </div>
          ) : items.length ? (
            <>
              <div className={listingGrid}>
                {items.map((p, i) => (
                  <ProductCard key={p.id} product={p} priority={i < 4} sizes="(max-width: 760px) 50vw, (max-width: 1280px) 30vw, 20vw" />
                ))}
              </div>
              {totalPages > 1 && (
                <nav className="flex items-center justify-center gap-5 pt-10 text-sm" aria-label="Product pages">
                  <button className={buttonSmall} disabled={pageNumber <= 1} onClick={() => change("page", String(pageNumber - 1))}>
                    <ArrowLeft size={16} /> Previous
                  </button>
                  <span className="text-sub">Page {pageNumber} of {totalPages}</span>
                  <button className={buttonSmall} disabled={pageNumber >= totalPages} onClick={() => change("page", String(pageNumber + 1))}>
                    Next <ArrowRight size={16} />
                  </button>
                </nav>
              )}
            </>
          ) : (
            <div className={emptyState}>
              <SearchX size={42} />
              <h2 className={emptyTitle}>No products found.</h2>
              <p className={emptyText}>Nothing matches these filters just now. Try removing a filter or exploring another category.</p>
              <div className="flex flex-wrap justify-center gap-3">
                {hasFilters && <button type="button" onClick={reset} className={button}>Reset filters</button>}
                <Link href="/shop" className={buttonOutline}>Explore all products <ArrowRight size={17} /></Link>
              </div>
            </div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {sheet && (
          <>
            <motion.div className="fixed inset-0 z-[80] bg-deep/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSheet(null)} aria-hidden="true" />
            <motion.div
              ref={sheetRef}
              role="dialog"
              aria-modal="true"
              aria-label={sheet === "filter" ? "Filters" : "Sort"}
              className="fixed inset-x-0 bottom-0 z-[85] flex max-h-[88svh] flex-col rounded-t-3xl bg-white shadow-lift"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "tween", duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="flex items-center justify-between px-6 pt-5 pb-3">
                <h2 className="display text-xl text-navy">{sheet === "filter" ? "Filters" : "Sort by"}</h2>
                <button data-autofocus className="grid size-11 place-items-center rounded-full hover:bg-mist" aria-label="Close" onClick={() => setSheet(null)}>
                  <X size={22} />
                </button>
              </div>
              <div className="overflow-y-auto px-6 pb-4">
                {sheet === "filter" ? (
                  <>
                    <form
                      className="mb-6 flex items-center gap-2 rounded-full border border-navy/55 pr-1 pl-4"
                      role="search"
                      onSubmit={(e) => {
                        e.preventDefault();
                        change("search", String(new FormData(e.currentTarget).get("search") || "").trim());
                        setSheet(null);
                      }}
                    >
                      <Search size={16} className="flex-none text-muted" aria-hidden="true" />
                      <input className="h-12 min-w-0 flex-1 bg-transparent text-base outline-none" name="search" type="search" maxLength={100} defaultValue={search} placeholder="Search this collection" aria-label="Search catalogue" />
                    </form>
                    {filters}
                  </>
                ) : (
                  <ul className="grid gap-1">
                    {SORTS.map(([v, l]) => (
                      <li key={v}>
                        <button
                          type="button"
                          onClick={() => { change("sort", v === "newest" ? "" : v); setSheet(null); }}
                          aria-pressed={sort === v}
                          className={`flex min-h-12 w-full items-center justify-between rounded-xl px-3 text-left text-[15px] ${sort === v ? "bg-mist font-semibold text-navy" : "text-ink"}`}
                        >
                          {l} {sort === v && <span className="size-2 rounded-full bg-orange" aria-hidden="true" />}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="flex gap-3 border-t border-line p-4">
                <button type="button" className={`${buttonOutline} flex-1`} onClick={() => { reset(); setSheet(null); }}>Reset</button>
                <button type="button" className={`${button} flex-1`} onClick={() => setSheet(null)}>
                  Show {loading ? "results" : `${total} ${total === 1 ? "product" : "products"}`}
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
