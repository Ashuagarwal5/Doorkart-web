"use client";
import { Suspense, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, ChevronDown, Search, SearchX, SlidersHorizontal, X } from "lucide-react";
import { ProductCard } from "./product-card";
import { SearchHelp } from "./search-help";
import { useShopInfo } from "./shop-info";
import { Presence } from "./transition";
import { storeRequest } from "@/lib/client-api";
import { whatsappLink } from "@/lib/shop";
import { PAGE_SIZE, topLevel } from "@/lib/merch";
import type { Catalog, Category, Product, ProductPage } from "@/lib/types";
import { button, buttonOutline } from "@/lib/ui";

const SORTS = [
  ["relevance", "Best match"], // only while searching
  ["newest", "Newest first"],
  ["price_asc", "Price: low to high"],
  ["price_desc", "Price: high to low"],
  ["name_asc", "Name: A to Z"],
] as const;
type Sort = (typeof SORTS)[number][0];

// Quick price ranges in whole rupees (the API takes paise).
const PRICE_CHIPS: { label: string; min?: number; max?: number }[] = [
  { label: "Under ₹99", max: 99 },
  { label: "₹100–₹199", min: 100, max: 199 },
  { label: "₹200–₹299", min: 200, max: 299 },
  { label: "₹300–₹499", min: 300, max: 499 },
  { label: "₹500 and above", min: 500 },
];

const FOCUSABLE = 'a[href],button:not(:disabled),input,select,[tabindex]:not([tabindex="-1"])';
const groupTitle = "font-heading text-sm font-bold text-navy";
const gridClass =
  "grid grid-cols-4 gap-4 max-[1280px]:grid-cols-3 max-[1050px]:grid-cols-3 max-[900px]:grid-cols-3 max-[760px]:grid-cols-2 max-[760px]:gap-3";

// Whole-rupee price bounds from the URL (?minPrice=99&maxPrice=199).
const rupees = (value: string | null) => {
  const n = Math.floor(Number(value));
  return Number.isFinite(n) && n > 0 && n <= 1000000 ? n : 0;
};

const priceLabel = (min: number, max: number) =>
  min && max ? `₹${min}–₹${max}` : max ? `Under ₹${max}` : `₹${min} and above`;

type CatalogProps = {
  catalog: Catalog;
  category?: string;
  initial?: ProductPage | null;
  brands?: string[];
};

/**
 * Product listing for /shop and /categories/[slug].
 * The listing renders the default view (first page, no filters) on the server, so the grid and its first photos are
 * in the prerendered HTML, and the browser hydrates that HTML. The query string is read by QuerySync in its own tiny
 * Suspense boundary: useSearchParams() makes its caller render only in the browser, and if the listing itself called
 * it, the browser would throw the server's grid away and render all of it again. Filters in the URL apply right
 * after hydration.
 */
export function CatalogBrowser(props: CatalogProps) {
  const [query, setQuery] = useState("");
  const params = useMemo(() => new URLSearchParams(query), [query]);
  return (
    <>
      <Suspense fallback={null}>
        <QuerySync onQuery={setQuery} />
      </Suspense>
      <CatalogView {...props} params={params} />
    </>
  );
}

/** Tells `onQuery` the page's query string, now and after every change. Render it inside its own Suspense. */
export function QuerySync({ onQuery }: { onQuery: (value: string) => void }) {
  const value = useSearchParams().toString();
  useEffect(() => {
    onQuery(value);
  }, [value, onQuery]);
  return null;
}

/**
 * The listing itself.
 * `initial` is the first unfiltered page (newest first), fetched and cached on the server, so the listing shows
 * products without waiting for a client request. Filters, search, sort and later pages use the live API.
 * Filters live in the URL, so every view can be shared and the back button works.
 */
function CatalogView({
  catalog,
  category,
  initial = null,
  brands = [],
  params,
}: CatalogProps & { params: Pick<URLSearchParams, "get" | "toString"> }) {
  const router = useRouter();
  const shop = useShopInfo();
  const search = params.get("search") || "";
  const selected = category || params.get("category") || "";
  const sortParam = params.get("sort");
  const sorts = SORTS.filter(([v]) => v !== "relevance" || search);
  const defaultSort: Sort = search ? "relevance" : "newest";
  const sort: Sort = sorts.some(([v]) => v === sortParam) ? (sortParam as Sort) : defaultSort;
  const pageNumber = Math.max(1, Math.floor(Number(params.get("page")) || 1));
  const isNew = params.get("new") === "true";
  const inStock = params.get("inStock") === "true";
  const featured = params.get("featured") === "true";
  const minPrice = rupees(params.get("minPrice"));
  const maxPrice = rupees(params.get("maxPrice"));
  const brandParam = params.get("brand") || "";
  const brand = brands.length && !brands.includes(brandParam) ? "" : brandParam.slice(0, 100);
  const [state, setState] = useState<{ key: string; data: ProductPage | null; error: string }>({ key: "", data: null, error: "" });
  const [retry, setRetry] = useState(0);
  const [sheet, setSheet] = useState<"filter" | "sort" | null>(null);
  // Which sheet to draw, kept while it slides away after closing.
  const [shownSheet, setShownSheet] = useState<"filter" | "sort">("filter");
  if (sheet && sheet !== shownSheet) setShownSheet(sheet);
  const sheetRef = useRef<HTMLDivElement>(null);
  const topRef = useRef<HTMLDivElement>(null);

  const query = new URLSearchParams({ limit: String(PAGE_SIZE), page: String(pageNumber), sort });
  if (selected) query.set("category", selected);
  if (search) query.set("search", search.slice(0, 100));
  if (isNew) query.set("new", "true");
  if (inStock) query.set("inStock", "true");
  if (featured) query.set("featured", "true");
  if (minPrice) query.set("minPrice", String(minPrice * 100));
  if (maxPrice) query.set("maxPrice", String(maxPrice * 100));
  if (brand) query.set("brand", brand);
  const queryString = query.toString();
  const requestKey = `${queryString}#${retry}`;
  const filtered = !!(search || isNew || inStock || featured || minPrice || maxPrice || brand || sort !== "newest" || pageNumber > 1 || (!category && params.get("category")));
  const instant = !filtered && initial ? initial : null;
  const hasInstant = instant !== null;
  const loading = !catalog.demo && !instant && state.key !== requestKey;
  const result = instant || (state.key === requestKey ? state.data : null);
  const error = !instant && state.key === requestKey ? state.error : "";

  useEffect(() => {
    if (catalog.demo || hasInstant) return;
    let cancelled = false;
    storeRequest(`/products?${queryString}`)
      .then((data: ProductPage) => !cancelled && setState({ key: requestKey, data, error: "" }))
      .catch((e: Error) => !cancelled && setState({ key: requestKey, data: null, error: e.message }));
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
    const frame = requestAnimationFrame(() => sheetRef.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus());
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSheet(null);
      if (e.key === "Tab" && sheetRef.current) {
        const items = [...sheetRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
        if (e.shiftKey && document.activeElement === items[0]) {
          e.preventDefault();
          items.at(-1)?.focus();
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

  let items: Product[] = result?.items || [];
  let total = result?.pagination.total || 0;
  let totalPages = result?.pagination.totalPages || 0;
  if (catalog.demo) {
    let list = catalog.products.filter(
      (p) =>
        (!selected || p.category.slug === selected) &&
        (!isNew || p.isNew) &&
        (!featured || p.isFeatured) &&
        (!inStock || p.inStock) &&
        (!minPrice || p.sellingPricePaise >= minPrice * 100) &&
        (!maxPrice || p.sellingPricePaise <= maxPrice * 100) &&
        `${p.name} ${p.description || ""}`.toLowerCase().includes(search.toLowerCase()),
    );
    if (sort === "price_asc") list = [...list].sort((a, b) => a.sellingPricePaise - b.sellingPricePaise);
    if (sort === "price_desc") list = [...list].sort((a, b) => b.sellingPricePaise - a.sellingPricePaise);
    if (sort === "name_asc") list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    total = list.length;
    totalPages = Math.ceil(total / PAGE_SIZE);
    items = list.slice((pageNumber - 1) * PAGE_SIZE, pageNumber * PAGE_SIZE);
  }

  const base = category ? `/categories/${category}` : "/shop";
  function update(changes: Record<string, string>) {
    const next = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    if (!("page" in changes)) next.delete("page");
    const qs = next.toString();
    router.push(qs ? `${base}?${qs}` : base, { scroll: false });
    if ("page" in changes) topRef.current?.scrollIntoView({ block: "start" });
  }
  const reset = () => router.push(base, { scroll: false });

  const categoryName = (slug: string) => catalog.categories.find((c) => c.slug === slug)?.name || slug;
  type Chip = { key: string; label: string; clear: Record<string, string> };
  const activeFilters: Chip[] = [];
  if (search) activeFilters.push({ key: "search", label: `“${search}”`, clear: { search: "" } });
  if (!category && selected) activeFilters.push({ key: "category", label: categoryName(selected), clear: { category: "" } });
  if (minPrice || maxPrice) activeFilters.push({ key: "price", label: priceLabel(minPrice, maxPrice), clear: { minPrice: "", maxPrice: "" } });
  if (brand) activeFilters.push({ key: "brand", label: brand, clear: { brand: "" } });
  if (inStock) activeFilters.push({ key: "inStock", label: "In stock", clear: { inStock: "" } });
  if (isNew) activeFilters.push({ key: "new", label: "New arrivals", clear: { new: "" } });
  if (featured) activeFilters.push({ key: "featured", label: "Featured", clear: { featured: "" } });
  const hasFilters = activeFilters.length > 0 || sort !== defaultSort;

  const filters = (
    <FilterPanel
      categories={catalog.categories}
      selected={selected}
      brands={brands}
      brand={brand}
      minPrice={minPrice}
      maxPrice={maxPrice}
      inStock={inStock}
      isNew={isNew}
      featured={featured}
      update={update}
      onNavigate={() => setSheet(null)}
    />
  );

  return (
    <div ref={topRef} className="scroll-mt-40">
      {/* Filtered views are useful to shoppers but should not be indexed as separate pages. */}
      {(filtered || (!category && selected)) && <meta name="robots" content="noindex, follow" />}
      {catalog.demo && (
        <p className="mb-6 rounded-[12px] border border-orange/30 bg-orange-tint px-4 py-3 text-sm">
          You’re exploring our sample collection. Products and prices are illustrative; checkout is not open yet.
        </p>
      )}

      <div className="grid grid-cols-[248px_1fr] gap-8 max-[1050px]:grid-cols-[220px_1fr] max-[1050px]:gap-6 max-[900px]:block">
        <aside className="max-[900px]:hidden" aria-label="Filters">
          <div className="sticky top-36 max-h-[calc(100vh-10rem)] overflow-y-auto pr-2 pb-6 no-scrollbar">
            <SearchBox search={search} onSearch={(v) => update({ search: v })} />
            {filters}
          </div>
        </aside>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-text-muted" role="status">
              {loading ? (
                "Finding products…"
              ) : (
                <>
                  <strong className="font-semibold text-navy">{total}</strong> {total === 1 ? "product" : "products"}
                  {totalPages > 1 && ` · page ${pageNumber} of ${totalPages}`}
                </>
              )}
            </p>
            <div className="flex items-center gap-2">
              <button type="button" className={`${pill} min-[901px]:hidden`} onClick={() => setSheet("filter")} aria-haspopup="dialog">
                <SlidersHorizontal size={15} /> Filters{activeFilters.length > 0 ? ` (${activeFilters.length})` : ""}
              </button>
              <button type="button" className={`${pill} min-[901px]:hidden`} onClick={() => setSheet("sort")} aria-haspopup="dialog">
                Sort <ChevronDown size={15} />
              </button>
              <label className="flex items-center gap-2 text-sm text-text-muted max-[900px]:hidden">
                Sort by
                <span className="relative">
                  <select
                    className="h-10 appearance-none rounded-full border border-border bg-white pr-9 pl-4 text-sm font-medium text-navy hover:border-navy"
                    value={sort}
                    onChange={(e) => update({ sort: e.target.value === defaultSort ? "" : e.target.value })}
                  >
                    {sorts.map(([v, l]) => (
                      <option key={v} value={v}>
                        {l}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={15} className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-navy" aria-hidden="true" />
                </span>
              </label>
            </div>
          </div>

          {activeFilters.length > 0 && (
            <ul className="mt-3 flex flex-wrap items-center gap-2" aria-label="Active filters">
              {activeFilters.map((f) => (
                <li key={f.key}>
                  <button
                    type="button"
                    onClick={() => update(f.clear)}
                    className="tap relative inline-flex h-8 items-center gap-1.5 rounded-full bg-blue px-3 text-[13px] font-medium text-white hover:bg-blue-hover"
                    aria-label={`Remove filter ${f.label}`}
                  >
                    {f.label} <X size={13} aria-hidden="true" />
                  </button>
                </li>
              ))}
              <li>
                <button type="button" onClick={reset} className="tap relative px-2 text-[13px] font-semibold text-blue underline-offset-4 hover:underline">
                  Clear all
                </button>
              </li>
            </ul>
          )}

          <div className="mt-5">
            {error ? (
              <Empty
                title="We couldn’t load these products."
                text={error}
                actions={
                  <button type="button" className={button} onClick={() => setRetry((n) => n + 1)}>
                    Try again
                  </button>
                }
              />
            ) : loading ? (
              <div className={gridClass} aria-label="Loading products" aria-busy="true">
                {Array.from({ length: 8 }, (_, n) => (
                  <div key={n} className="rounded-[14px] border border-border p-2">
                    <div className="aspect-square animate-pulse rounded-[10px] bg-surface-soft" />
                    <span className="mt-3 block h-3 w-4/5 animate-pulse rounded bg-surface-soft" />
                    <span className="mt-2 block h-3 w-2/5 animate-pulse rounded bg-surface-soft" />
                    <span className="mt-4 block h-11 animate-pulse rounded-full bg-surface-soft" />
                  </div>
                ))}
              </div>
            ) : items.length ? (
              <>
                <SearchHelp term={search} help={result?.help} className="mb-5" />
                <h2 className="sr-only">Products</h2>
                <div className={gridClass}>
                  {items.map((p, i) => (
                    <ProductCard key={p.id} product={p} priority={i < 4} sizes="(max-width: 760px) 46vw, (max-width: 1280px) 30vw, 230px" />
                  ))}
                </div>
                {totalPages > 1 && <Pager page={pageNumber} pages={totalPages} onPage={(n) => update({ page: n > 1 ? String(n) : "" })} />}
              </>
            ) : (
              <Empty
                title={search ? `Nothing found for “${search}”.` : "No products match these filters."}
                text={search ? "Check the spelling or try a shorter word. The shop may still have it, so you can also ask us." : "Try removing a filter, or start from one of these categories."}
                actions={
                  <>
                    {hasFilters && (
                      <button type="button" onClick={reset} className={button}>
                        Clear filters
                      </button>
                    )}
                    <Link href="/shop" className={buttonOutline}>
                      All products <ArrowRight size={16} />
                    </Link>
                    {search && (
                      <a href={whatsappLink(shop.whatsapp, `Hi DoorKart, do you have "${search}"?`)} target="_blank" rel="noopener noreferrer" className={buttonOutline}>
                        Ask on WhatsApp
                      </a>
                    )}
                  </>
                }
              >
                <ul className="mt-2 flex flex-wrap justify-center gap-2">
                  {topLevel(catalog.categories).map((c) => (
                    <li key={c.id}>
                      <Link href={`/categories/${c.slug}`} className="inline-flex h-9 items-center rounded-full bg-surface-soft px-4 text-[13px] font-medium text-navy hover:bg-blue-tint">
                        {c.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </Empty>
            )}
          </div>
        </div>
      </div>

      <Presence show={sheet !== null}>
        {(visible) => (
          <>
            <div className={`fixed inset-0 z-[80] bg-navy/50 transition-opacity duration-200 ${visible ? "opacity-100" : "opacity-0"}`} onClick={() => setSheet(null)} aria-hidden="true" />
            <div
              ref={sheetRef}
              role="dialog"
              aria-modal="true"
              aria-label={shownSheet === "filter" ? "Filters" : "Sort"}
              className={`fixed inset-x-0 bottom-0 z-[85] flex max-h-[88svh] flex-col rounded-t-[20px] bg-white shadow-lift transition-transform duration-200 ease-out ${visible ? "translate-y-0" : "translate-y-full"}`}
            >
              <div className="flex items-center justify-between px-5 pt-4 pb-2">
                <h2 className="font-heading text-lg font-bold text-navy">{shownSheet === "filter" ? "Filters" : "Sort by"}</h2>
                <button data-autofocus className="grid size-10 place-items-center rounded-full hover:bg-surface-soft" aria-label="Close" onClick={() => setSheet(null)}>
                  <X size={20} />
                </button>
              </div>
              <div className="overflow-y-auto px-5 pb-4">
                {shownSheet === "filter" ? (
                  <>
                    <SearchBox
                      search={search}
                      onSearch={(v) => {
                        update({ search: v });
                        setSheet(null);
                      }}
                    />
                    {filters}
                  </>
                ) : (
                  <ul className="grid gap-1">
                    {sorts.map(([v, l]) => (
                      <li key={v}>
                        <button
                          type="button"
                          onClick={() => {
                            update({ sort: v === defaultSort ? "" : v });
                            setSheet(null);
                          }}
                          aria-pressed={sort === v}
                          className={`flex min-h-12 w-full items-center justify-between rounded-[12px] px-3 text-left text-[15px] ${sort === v ? "bg-blue-tint font-semibold text-navy" : "text-text"}`}
                        >
                          {l} {sort === v && <Check size={17} className="text-blue" aria-hidden="true" />}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="flex gap-3 border-t border-border p-4">
                <button
                  type="button"
                  className={`${buttonOutline} flex-none`}
                  onClick={() => {
                    reset();
                    setSheet(null);
                  }}
                >
                  Clear all
                </button>
                <button type="button" className="inline-flex min-h-11 flex-1 items-center justify-center rounded-full bg-blue px-4 text-sm font-semibold whitespace-nowrap text-white" onClick={() => setSheet(null)}>
                  Show {loading ? "results" : `${total} ${total === 1 ? "product" : "products"}`}
                </button>
              </div>
            </div>
          </>
        )}
      </Presence>
    </div>
  );
}

const pill =
  "inline-flex h-11 items-center gap-1.5 rounded-full border border-border bg-white px-4 text-sm font-semibold text-navy hover:border-navy";

function SearchBox({ search, onSearch }: { search: string; onSearch: (value: string) => void }) {
  return (
    <form
      className="mb-6 flex h-11 items-center gap-2 rounded-full border border-border bg-surface-soft pr-1 pl-4 focus-within:border-blue"
      key={search}
      role="search"
      onSubmit={(e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        onSearch(String(new FormData(e.currentTarget).get("search") || "").trim());
      }}
    >
      <Search size={16} className="flex-none text-navy" aria-hidden="true" />
      <input
        className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-text-muted max-[760px]:text-base"
        name="search"
        type="search"
        maxLength={100}
        defaultValue={search}
        placeholder="Search in these products"
        aria-label="Search products"
      />
    </form>
  );
}

function FilterPanel({
  categories,
  selected,
  brands,
  brand,
  minPrice,
  maxPrice,
  inStock,
  isNew,
  featured,
  update,
  onNavigate,
}: {
  categories: Category[];
  selected: string;
  brands: string[];
  brand: string;
  minPrice: number;
  maxPrice: number;
  inStock: boolean;
  isNew: boolean;
  featured: boolean;
  update: (changes: Record<string, string>) => void;
  onNavigate: () => void;
}) {
  const [brandTerm, setBrandTerm] = useState("");
  const shownBrands = brandTerm ? brands.filter((b) => b.toLowerCase().includes(brandTerm.toLowerCase())) : brands;
  const tops = topLevel(categories);
  const current = categories.find((c) => c.slug === selected);
  // Keep the branch of the current category open.
  const openTop = current ? (current.parentId ? categories.find((c) => c.id === current.parentId)?.slug : current.slug) : "";

  return (
    <div className="grid gap-7">
      <section>
        <h3 className={groupTitle}>Category</h3>
        <ul className="mt-2 grid gap-0.5 text-[14px]">
          <li>
            <Link
              href="/shop"
              onClick={onNavigate}
              aria-current={!selected ? "page" : undefined}
              className={`flex items-center rounded-full px-3 py-2 ${!selected ? "bg-blue font-semibold text-white" : "text-text hover:bg-surface-soft"}`}
            >
              All products
            </Link>
          </li>
          {tops.map((t) => {
            const kids = categories.filter((c) => c.parentId === t.id);
            const open = openTop === t.slug;
            return (
              <li key={t.id}>
                <CategoryLink category={t} selected={selected} onNavigate={onNavigate} strong />
                {open && kids.length > 0 && (
                  <ul className="mt-0.5 mb-1 ml-3 grid gap-0.5 border-l border-border pl-2">
                    {kids.map((k) => (
                      <li key={k.id}>
                        <CategoryLink category={k} selected={selected} onNavigate={onNavigate} />
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section>
        <h3 className={groupTitle}>Price</h3>
        <div className="mt-3 flex flex-wrap gap-2">
          {PRICE_CHIPS.map((c) => {
            const on = (c.min || 0) === minPrice && (c.max || 0) === maxPrice;
            return (
              <button
                key={c.label}
                type="button"
                aria-pressed={on}
                onClick={() => update(on ? { minPrice: "", maxPrice: "" } : { minPrice: c.min ? String(c.min) : "", maxPrice: c.max ? String(c.max) : "" })}
                className={`h-8 rounded-full border px-3 text-[13px] font-medium ${on ? "border-blue bg-blue text-white" : "border-border bg-white text-navy hover:border-navy"}`}
              >
                {c.label}
              </button>
            );
          })}
        </div>
        <form
          key={`${minPrice}-${maxPrice}`}
          className="mt-3 flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            const min = rupees(String(data.get("min") || ""));
            const max = rupees(String(data.get("max") || ""));
            update({ minPrice: min ? String(min) : "", maxPrice: max ? String(Math.max(max, min)) : "" });
          }}
        >
          <label className="sr-only" htmlFor="price-min">Minimum price in rupees</label>
          <input id="price-min" name="min" inputMode="numeric" defaultValue={minPrice || ""} placeholder="₹ Min" className="h-10 w-full min-w-0 rounded-full border border-border px-3 text-sm outline-none focus:border-blue max-[760px]:text-base" />
          <span className="text-text-muted" aria-hidden="true">–</span>
          <label className="sr-only" htmlFor="price-max">Maximum price in rupees</label>
          <input id="price-max" name="max" inputMode="numeric" defaultValue={maxPrice || ""} placeholder="₹ Max" className="h-10 w-full min-w-0 rounded-full border border-border px-3 text-sm outline-none focus:border-blue max-[760px]:text-base" />
          <button type="submit" className="h-10 flex-none rounded-full bg-navy px-3.5 text-sm font-semibold text-white hover:bg-blue" aria-label="Apply price range">
            Go
          </button>
        </form>
      </section>

      {brands.length > 0 && (
        <section>
          <h3 className={groupTitle}>Brand</h3>
          {brands.length > 8 && (
            <input
              type="search"
              value={brandTerm}
              onChange={(e) => setBrandTerm(e.target.value)}
              placeholder={`Find a brand (${brands.length})`}
              aria-label="Filter brands"
              className="mt-3 h-9 w-full rounded-full border border-border bg-surface-soft px-3.5 text-sm outline-none focus:border-blue max-[760px]:text-base"
            />
          )}
          <ul className="mt-2 grid max-h-56 gap-0.5 overflow-y-auto pr-1 text-[14px]" role="radiogroup" aria-label="Brand">
            {shownBrands.map((b) => (
              <li key={b}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={brand === b}
                  onClick={() => update({ brand: brand === b ? "" : b })}
                  className={`flex w-full items-center justify-between rounded-full px-3 py-1.5 text-left ${brand === b ? "bg-blue-tint font-semibold text-navy" : "text-text hover:bg-surface-soft"}`}
                >
                  {b} {brand === b && <Check size={15} className="text-blue" aria-hidden="true" />}
                </button>
              </li>
            ))}
            {shownBrands.length === 0 && <li className="px-3 py-1.5 text-sm text-text-muted">No brand matches.</li>}
          </ul>
        </section>
      )}

      <section>
        <h3 className={groupTitle}>Show only</h3>
        <div className="mt-2 grid gap-1">
          <Toggle label="In stock" checked={inStock} onChange={(v) => update({ inStock: v ? "true" : "" })} />
          <Toggle label="New arrivals" checked={isNew} onChange={(v) => update({ new: v ? "true" : "" })} />
          <Toggle label="Featured" checked={featured} onChange={(v) => update({ featured: v ? "true" : "" })} />
        </div>
      </section>
    </div>
  );
}

function CategoryLink({
  category,
  selected,
  onNavigate,
  strong = false,
}: {
  category: Category;
  selected: string;
  onNavigate: () => void;
  strong?: boolean;
}) {
  const on = selected === category.slug;
  const cls = `flex items-center rounded-full px-3 py-2 ${on ? "bg-blue font-semibold text-white" : `${strong ? "font-medium text-navy" : "text-text-muted"} hover:bg-surface-soft`}`;
  return (
    <Link href={`/categories/${category.slug}`} onClick={onNavigate} aria-current={on ? "page" : undefined} className={cls}>
      <span className="truncate">{category.name}</span>
    </Link>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex min-h-10 cursor-pointer items-center justify-between gap-3 rounded-full px-3 text-[14px] text-text hover:bg-surface-soft">
      {label}
      <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span
        className="relative h-6 w-10 flex-none rounded-full bg-border transition-colors peer-checked:bg-blue peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-4"
        aria-hidden="true"
      />
    </label>
  );
}

function Pager({ page, pages, onPage }: { page: number; pages: number; onPage: (n: number) => void }) {
  // 1 … 4 5 6 … 12
  const numbers = [...new Set([1, page - 1, page, page + 1, pages])].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  const cell = "inline-flex h-11 min-w-11 items-center justify-center rounded-full px-3 text-sm font-semibold whitespace-nowrap";
  return (
    <nav className="mt-10 flex flex-wrap items-center justify-center gap-1.5" aria-label="Product pages">
      <button type="button" className={`${cell} gap-1 border border-border text-navy enabled:hover:border-navy`} disabled={page <= 1} onClick={() => onPage(page - 1)}>
        <ArrowLeft size={15} /> <span className="max-[560px]:sr-only">Previous</span>
      </button>
      {numbers.map((n, i) => (
        <span key={n} className="flex items-center gap-1.5">
          {i > 0 && n - numbers[i - 1] > 1 && <span className="px-1 text-text-muted" aria-hidden="true">…</span>}
          <button
            type="button"
            onClick={() => onPage(n)}
            aria-current={n === page ? "page" : undefined}
            aria-label={`Page ${n}`}
            className={`${cell} ${n === page ? "bg-blue text-white" : "text-navy hover:bg-surface-soft"}`}
          >
            {n}
          </button>
        </span>
      ))}
      <button type="button" className={`${cell} gap-1 border border-border text-navy enabled:hover:border-navy`} disabled={page >= pages} onClick={() => onPage(page + 1)}>
        <span className="max-[560px]:sr-only">Next</span> <ArrowRight size={15} />
      </button>
    </nav>
  );
}

function Empty({ title, text, actions, children }: { title: string; text: string; actions?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-[14px] bg-surface-soft px-5 py-12 text-center" role={title.startsWith("We couldn") ? "alert" : undefined}>
      <SearchX size={40} className="text-blue/60" aria-hidden="true" />
      <h2 className="font-heading text-xl font-bold text-navy">{title}</h2>
      <p className="max-w-md text-[15px] leading-[1.7] text-text-muted">{text}</p>
      {children}
      {actions && <div className="mt-2 flex flex-wrap justify-center gap-3">{actions}</div>}
    </div>
  );
}
