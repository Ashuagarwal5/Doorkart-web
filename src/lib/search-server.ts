import "server-only";
import { StoreError, getAllProducts, getCatalog, getProductPage } from "./store-api";
import { closestProducts, correctSpelling, rankProducts } from "./search";
import type { Product, ProductPage } from "./types";

/** What the shopper is seeing when nothing matched exactly what they typed. */
export type SearchHelp = { corrected: string | null; closest: boolean };

const FULL_PAGE = 50; // the backend's largest page
const MAX_PAGES = 6; // a search with more results than this is left in the backend's order
const FILTERS = ["category", "brand", "featured", "new", "minPrice", "maxPrice", "inStock"];

/** Every result of a search (best match first), or null when there are too many to order. */
async function ranked(search: string, filters: Record<string, string>): Promise<Product[] | null> {
  const load = async (page: number) => {
    const data = await getProductPage({ ...filters, search, limit: String(FULL_PAGE), page: String(page), sort: "newest" });
    if (!data) throw new StoreError("Search isn’t working just now. Please try again.", 503);
    return data;
  };
  const first = await load(1);
  const pages = first.pagination.totalPages || 1;
  if (pages > MAX_PAGES) return null;
  const rest = await Promise.all(Array.from({ length: pages - 1 }, (_, i) => load(i + 2)));
  const items = new Map([first, ...rest].flatMap((p) => p.items).map((p) => [p.id, p]));
  return rankProducts([...items.values()], search);
}

/**
 * Search for the listing and the search box: best match first, and help when nothing is found — the shop's own word
 * for a misspelt one, then products that fit part of the search. Uses the cached catalogue calls.
 */
export async function searchProducts(params: URLSearchParams): Promise<(ProductPage & { help: SearchHelp }) | null> {
  const search = (params.get("search") || "").trim().replace(/\s+/g, " ").slice(0, 100);
  if (!search) return null;
  const limit = Math.min(50, Math.max(1, Math.floor(Number(params.get("limit"))) || 20));
  const page = Math.max(1, Math.floor(Number(params.get("page"))) || 1);
  const filters = Object.fromEntries(FILTERS.flatMap((key) => (params.get(key) ? [[key, params.get(key)!.slice(0, 100)]] : [])));

  let items = await ranked(search, filters);
  if (!items) return null;
  const help: SearchHelp = { corrected: null, closest: false };
  if (!items.length) {
    const [all, catalog] = await Promise.all([getAllProducts(), getCatalog()]);
    const corrected = correctSpelling(search, all, catalog.categories);
    if (corrected) items = (await ranked(corrected, filters)) || [];
    if (items.length) help.corrected = corrected;
    // Filters stay exact: "nothing under ₹99" must not turn into other products.
    else if (!Object.keys(filters).length) {
      items = closestProducts(all, corrected || search);
      help.closest = items.length > 0;
    }
  }
  return {
    items: items.slice((page - 1) * limit, page * limit),
    pagination: { page, limit, total: items.length, totalPages: Math.ceil(items.length / limit) },
    help,
  };
}
