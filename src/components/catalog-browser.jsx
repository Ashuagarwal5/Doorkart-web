"use client";
import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Search, SearchX, SlidersHorizontal } from "lucide-react";
import { ProductCard } from "./product-card";
import { storeRequest } from "@/lib/client-api";
import {
  button,
  buttonOutline,
  buttonSmall,
  emptyState,
  emptyText,
  emptyTitle,
  listingGrid,
  notice,
  textButton,
} from "@/lib/ui";

const filterLink =
  "flex items-center justify-between gap-[5px] rounded-md p-[11px] text-sm max-[760px]:flex-none max-[760px]:rounded-3xl max-[760px]:border max-[760px]:border-[#dbe2e9] max-[760px]:whitespace-nowrap max-[760px]:[&>svg]:hidden";
const checkLabel = "mb-3.5 flex items-center gap-[9px] text-sm";

export function CatalogBrowser({ catalog, category }) {
  const params = useSearchParams();
  const router = useRouter();
  const search = params.get("search") || "";
  const selected = category || params.get("category") || "";
  const sort = ["newest", "price_asc", "price_desc", "name_asc"].includes(params.get("sort") || "")
    ? params.get("sort")
    : "newest";
  const pageNumber = Math.max(1, Math.floor(Number(params.get("page")) || 1));
  const isNew = params.get("new") === "true";
  const inStock = params.get("inStock") === "true";
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(!catalog.demo);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  const query = new URLSearchParams({ limit: "12", page: String(pageNumber), sort });
  if (selected) query.set("category", selected);
  if (search) query.set("search", search.slice(0, 100));
  if (isNew) query.set("new", "true");
  if (inStock) query.set("inStock", "true");
  const queryString = query.toString();

  useEffect(() => {
    if (catalog.demo) return;
    let cancelled = false;
    storeRequest(`/products?${queryString}`)
      .then((data) => {
        if (!cancelled) setResult(data);
      })
      .catch((e) => {
        if (!cancelled) setError(e.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [catalog.demo, queryString, retry]);

  let items = result?.items || [];
  let total = result?.pagination.total || 0;
  let totalPages = result?.pagination.totalPages || 0;
  if (catalog.demo) {
    items = catalog.products.filter(
      (p) =>
        (!selected || p.category.slug === selected) &&
        (!isNew || p.isNew) &&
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

  function change(key, value) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.delete("page");
    router.push(`${category ? `/categories/${category}` : "/shop"}?${next.toString()}`, {
      scroll: false,
    });
  }

  return (
    <div>
      {catalog.demo && (
        <p className={notice}>
          You’re exploring our sample collection. Products and prices are illustrative; checkout is
          not open yet.
        </p>
      )}
      <div className="flex items-center justify-between gap-6 border-b border-line pb-6 max-[760px]:flex-col max-[760px]:items-stretch max-[760px]:gap-[9px]">
        <form
          className="flex w-full max-w-[570px] items-center gap-[11px] rounded-lg border border-[#e0e5eb] bg-[#f1f2f4] px-[13px] py-2"
          key={search}
          onSubmit={(e) => {
            e.preventDefault();
            change("search", String(new FormData(e.currentTarget).get("search") || "").trim());
          }}
        >
          <Search size={18} />
          <input
            className="w-full min-w-0 bg-transparent py-2 text-sm"
            name="search"
            type="search"
            maxLength={100}
            defaultValue={search}
            placeholder="Search for your next find"
            aria-label="Search catalogue"
          />
          <button type="submit" className={textButton}>
            Search
          </button>
        </form>
        <label className="flex flex-none items-center gap-[7px] text-sm max-[760px]:self-end">
          <SlidersHorizontal size={17} />
          <span className="sr-only">Sort products</span>
          <select
            className="max-w-[190px] bg-transparent p-[9px] text-ink"
            value={sort}
            onChange={(e) => change("sort", e.target.value)}
          >
            <option value="newest">Newest first</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
            <option value="name_asc">Name: A–Z</option>
          </select>
        </label>
      </div>

      <div className="grid grid-cols-[200px_1fr] gap-[34px] pt-[27px] max-[1050px]:grid-cols-[175px_1fr] max-[1050px]:gap-6 max-[760px]:block max-[760px]:pt-3.5">
        <aside className="max-[760px]:flex max-[760px]:flex-wrap max-[760px]:gap-x-[19px]">
          <h2 className="mt-2 mb-6 text-base font-[550] max-[760px]:hidden">Find your favourites</h2>
          <div className="flex flex-col gap-1 max-[760px]:-mx-5 max-[760px]:basis-[calc(100%+40px)] max-[760px]:flex-row max-[760px]:gap-[7px] max-[760px]:overflow-x-auto max-[760px]:px-5 max-[760px]:pb-3.5">
            <Link
              className={`${filterLink} ${!selected ? "bg-[#e8f0fb] font-semibold text-blue" : "text-muted hover:bg-[#edf1f5]"}`}
              href="/shop"
            >
              All products
            </Link>
            {catalog.categories.map((c) => (
              <Link
                href={`/categories/${c.slug}`}
                key={c.id}
                className={`${filterLink} ${selected === c.slug ? "bg-[#e8f0fb] font-semibold text-blue" : "text-muted hover:bg-[#edf1f5]"}`}
              >
                {c.name}
                <ArrowRight size={14} />
              </Link>
            ))}
          </div>
          <h3 className="mt-[29px] mb-[17px] text-sm max-[760px]:hidden">A little more specific?</h3>
          <label className={checkLabel}>
            <input
              type="checkbox"
              checked={inStock}
              onChange={(e) => change("inStock", e.target.checked ? "true" : "")}
            />{" "}
            In stock only
          </label>
          <label className={checkLabel}>
            <input
              type="checkbox"
              checked={isNew}
              onChange={(e) => change("new", e.target.checked ? "true" : "")}
            />{" "}
            New arrivals
          </label>
        </aside>

        <div>
          <p className="mt-[7px] mb-6 text-sm text-muted" role="status">
            {loading
              ? "Finding your favourites…"
              : `${total} ${total === 1 ? "find" : "finds"}${search ? ` for “${search}”` : ""}`}
          </p>
          {error ? (
            <div className={emptyState} role="alert">
              <SearchX size={40} />
              <h2 className={emptyTitle}>We couldn’t load these finds.</h2>
              <p className={emptyText}>{error}</p>
              <button className={button} onClick={() => setRetry((n) => n + 1)}>
                Try again
              </button>
            </div>
          ) : loading ? (
            <div className={listingGrid} aria-label="Loading products">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n}>
                  <div className="aspect-[1/1.08] animate-pulse rounded-[10px] bg-[#e6e9ed]" />
                  <span className="mt-3.5 block h-3 w-4/5 animate-pulse rounded-[3px] bg-[#e6e9ed]" />
                  <span className="mt-3.5 block h-3 w-[45%] animate-pulse rounded-[3px] bg-[#e6e9ed]" />
                </div>
              ))}
            </div>
          ) : items.length ? (
            <>
              <div className={listingGrid}>
                {items.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
              {totalPages > 1 && (
                <nav
                  className="flex items-center justify-center gap-[18px] pt-[42px] text-sm"
                  aria-label="Product pages"
                >
                  <button
                    className={buttonSmall}
                    disabled={pageNumber <= 1}
                    onClick={() => change("page", String(pageNumber - 1))}
                  >
                    <ArrowLeft size={16} /> Previous
                  </button>
                  <span>
                    Page {pageNumber} of {totalPages}
                  </span>
                  <button
                    className={buttonSmall}
                    disabled={pageNumber >= totalPages}
                    onClick={() => change("page", String(pageNumber + 1))}
                  >
                    Next <ArrowRight size={16} />
                  </button>
                </nav>
              )}
            </>
          ) : (
            <div className={emptyState}>
              <SearchX size={42} />
              <h2 className={emptyTitle}>No finds this time.</h2>
              <p className={emptyText}>Try another search or explore a different category.</p>
              <Link href="/shop" className={buttonOutline}>
                Explore all products <ArrowRight size={17} />
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
