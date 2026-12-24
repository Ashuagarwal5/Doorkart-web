import "server-only";
import { cacheLife } from "next/cache";
import { sampleCategories as demoCategories, sampleProducts as demoProducts } from "./sample-catalog";
import { categoryLabel, isHiddenCategory } from "./labels";
import type { Catalog, Category, HomePageContent, Product, ProductPage, ReviewPage, Shop } from "./types";

// Isolated preview data (JS module with loosely inferred types), used only when no API is configured.
const sampleCategories = demoCategories as unknown as Category[];
const sampleProducts = demoProducts as unknown as Product[];

export const apiBase = () => process.env.DOORKART_API_URL?.replace(/\/$/, "") || "";

export function mediaUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value, `${new URL(apiBase()).origin}/`);
    return ["https:", "http:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

export class StoreError extends Error {
  status: number;
  /** The backend's error code (e.g. PRICE_CHANGED, OUT_OF_STOCK), when it sent one. */
  code: string | null;
  details: unknown;
  constructor(message: string, status = 502, code: string | null = null, details: unknown = null) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

// --- Build-time pacing -------------------------------------------------------------------------------------------
// `next build` prerenders every product, which takes several hundred catalogue requests, and the backend limits each
// address to a few hundred a minute (CATALOG_RATE_LIMIT_PER_MINUTE). Every response carries the backend's shared
// count ("RateLimit: limit=300, remaining=297, reset=28"), the same for all build workers, so each worker pauses until
// the window resets once `remaining` falls to a reserve, which stays free for the live site. A 429 during the build
// waits for the reset and retries instead of failing the build. Requests outside `next build` are never delayed.
const BUILDING = process.env.NEXT_PHASE === "phase-production-build";
const BUILD_RESERVE = Math.max(0, Number(process.env.BUILD_API_RESERVE) || 100);
const BUILD_RETRIES = 3;
let buildPause: Promise<void> | null = null;

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Seconds until the backend's rate window resets, from the draft-7 `RateLimit` header (default: a full minute). */
const resetSeconds = (response: Response) => {
  const reset = Number(/reset=(\d+)/.exec(response.headers.get("ratelimit") || "")?.[1]);
  return Number.isFinite(reset) && reset >= 0 ? Math.min(reset, 60) : 60;
};

function pauseBuild(seconds: number) {
  if (!buildPause) {
    console.info(`[build] Pausing backend requests for ${seconds + 1}s to stay under the catalogue rate limit.`);
    buildPause = sleep((seconds + 1) * 1000).then(() => {
      buildPause = null;
    });
  }
  return buildPause;
}

function paceBuild(response: Response) {
  if (!BUILDING) return;
  const remaining = Number(/remaining=(\d+)/.exec(response.headers.get("ratelimit") || "")?.[1]);
  if (Number.isFinite(remaining) && remaining <= BUILD_RESERVE) void pauseBuild(resetSeconds(response));
}

export async function backend<T = unknown>(path: string, init: RequestInit = {}): Promise<T> {
  if (!apiBase()) throw new StoreError("The store is not connected yet. Please check back soon.", 503);
  let response: Response;
  for (let attempt = 0; ; attempt++) {
    if (BUILDING && buildPause) await buildPause;
    try {
      response = await fetch(`${apiBase()}${path}`, {
        ...init,
        cache: "no-store",
        signal: AbortSignal.timeout(25000),
        redirect: "error",
      });
    } catch {
      throw new StoreError("We couldn’t reach the store. Please try again.", 503);
    }
    paceBuild(response);
    if (!(BUILDING && response.status === 429 && attempt < BUILD_RETRIES)) break;
    await response.body?.cancel();
    await pauseBuild(resetSeconds(response));
  }
  let body: { success?: boolean; data?: T; error?: { message?: string; code?: string; details?: unknown } };
  try {
    body = await response.json();
  } catch {
    throw new StoreError("The store returned an unreadable response.");
  }
  if (!response.ok || body.success !== true || body.data === undefined) {
    throw new StoreError(
      body.error?.message || "The store could not complete this request.",
      response.ok ? 502 : response.status,
      typeof body.error?.code === "string" ? body.error.code : null,
      body.error?.details ?? null,
    );
  }
  return body.data;
}

export const normalizeProduct = (p: Product): Product => ({
  ...p,
  category: { ...p.category, name: categoryLabel(p.category.slug, p.category.name) },
  images: p.images.map((i) => ({ ...i, url: mediaUrl(i.url) || "/assets/product-placeholder.svg" })),
});

/** Lists (cards, rows, listings) never show the description, so it is left out to keep pages light. */
const toListItem = (p: Product): Product => {
  const item = normalizeProduct(p);
  delete item.description;
  return item;
};

/** What the browser-side listing needs from the catalogue: categories only (products come per page). */
export const listingCatalog = (catalog: Catalog): Catalog => ({
  ...catalog,
  products: catalog.demo ? catalog.products : [],
  shop: null,
});

const visibleCategories = (list: Category[]) => list.filter((c) => !isHiddenCategory(c.slug));

// Caching rule: the cached ("use cache") functions below THROW when the store fails, because a thrown error is
// not stored in the cache. The exported wrappers catch it and return a fallback. This way a short API outage is
// shown only while it lasts, instead of being cached for minutes as an empty or failed result.

async function loadCatalog(): Promise<Catalog> {
  "use cache";
  cacheLife({ stale: 30, revalidate: 60, expire: 300 });
  const [categories, page, shop] = await Promise.all([
    backend<Category[]>("/categories"),
    backend<ProductPage>("/products?limit=50&sort=newest"),
    backend<Shop>("/shop").catch(() => null),
  ]);
  // Development-only QA aid: MOCK_CATEGORIES=40 appends fake categories (never in production builds).
  const mockCount = Number(process.env.MOCK_CATEGORIES);
  const mock: Category[] =
    process.env.NODE_ENV !== "production" && mockCount > 0
      ? Array.from({ length: Math.min(mockCount, 60) }, (_, i) => ({
          id: `mock-${i}`,
          name: `Mock Category ${String(i + 1).padStart(2, "0")}${i % 7 === 0 ? " Gifts & Accessories" : ""}`,
          slug: `mock-category-${i + 1}`,
          description: null,
          imageUrl: null,
          displayOrder: 99,
          parentId: null,
        }))
      : [];
  return {
    categories: visibleCategories([...categories, ...mock]).map((c) => ({
      ...c,
      name: categoryLabel(c.slug, c.name),
      imageUrl: mediaUrl(c.imageUrl),
    })),
    products: page.items.filter((p) => !isHiddenCategory(p.category.slug)).map(toListItem),
    demo: false,
    error: null,
    shop,
  };
}

export async function getCatalog(): Promise<Catalog> {
  if (!apiBase()) return { categories: sampleCategories, products: sampleProducts, demo: true, error: null, shop: null };
  try {
    return await loadCatalog();
  } catch (error) {
    return {
      categories: [],
      products: [],
      demo: false,
      error: error instanceof Error ? error.message : "The store is temporarily unavailable.",
      shop: null,
    };
  }
}

// null = the shop has not changed its home page, or its backend is older than this feature (404).
async function loadHomePage(): Promise<HomePageContent | null> {
  "use cache";
  cacheLife({ stale: 30, revalidate: 60, expire: 300 });
  let content: HomePageContent | null;
  try {
    ({ content } = await backend<{ content: HomePageContent | null }>("/home-page"));
  } catch (error) {
    if (error instanceof StoreError && error.status === 404) return null;
    throw error;
  }
  if (!content) return null;
  const image = content.banner.image;
  const url = mediaUrl(image?.url);
  return {
    ...content,
    banner: { ...content.banner, image: image && url ? { ...image, url } : null },
    collections: { ...content.collections, items: content.collections.items.map((c) => ({ ...c, imageUrl: mediaUrl(c.imageUrl) })) },
  };
}

// The last page this server read, so one failed request does not swap the shop's page for the standard one.
let lastHomePage: HomePageContent | null = null;

/** The shop's own home page (admin panel: Website home page). Null: show the standard page. */
export async function getHomePage(): Promise<HomePageContent | null> {
  if (!apiBase()) return null;
  try {
    lastHomePage = await loadHomePage();
  } catch {
    // Keep the last one.
  }
  return lastHomePage;
}

const LIST_KEYS = new Set(["page", "limit", "category", "featured", "new", "sort", "minPrice", "maxPrice", "inStock", "search", "brand"]);

async function loadProductPage(query: string): Promise<ProductPage> {
  "use cache";
  cacheLife({ stale: 30, revalidate: 60, expire: 300 });
  const page = await backend<ProductPage>(`/products?${query}`);
  return { ...page, items: page.items.map(toListItem) };
}

/**
 * One page of GET /products, cached like the catalogue. Used for the first, unfiltered page of the shop and
 * category listings (so they render on the server instead of waiting on a client fetch) and for homepage rows.
 * Returns null when the store is not connected or the request fails; callers then fall back to the client.
 */
export async function getProductPage(params: Record<string, string>): Promise<ProductPage | null> {
  if (!apiBase()) return null;
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params).sort()) if (LIST_KEYS.has(key) && value) query.set(key, value);
  try {
    return await loadProductPage(query.toString());
  } catch {
    return null;
  }
}

async function loadMostBought(): Promise<Product[]> {
  "use cache";
  cacheLife({ stale: 30, revalidate: 60, expire: 300 });
  try {
    const { items } = await backend<{ items: Product[] }>("/most-bought");
    return items.map(toListItem);
  } catch (error) {
    // A backend older than this feature.
    if (error instanceof StoreError && error.status === 404) return [];
    throw error;
  }
}

/**
 * What customers really bought most (delivered orders, counted by the backend). Empty until enough has been sold, and
 * whenever the backend cannot say: the website never fills this list with something else.
 */
export async function getMostBought(): Promise<Product[]> {
  if (!apiBase()) return [];
  try {
    return await loadMostBought();
  } catch {
    return [];
  }
}

const MAX_LIST_PAGES = 40; // 40 x 50 = 2,000 products, far above today's catalogue.

/** Every active product, read page by page from GET /products (each page cached like the rest of the catalogue). */
export async function getAllProducts(): Promise<Product[]> {
  const first = await getProductPage({ limit: "50", page: "1", sort: "newest" });
  if (!first) return [];
  const pages = Math.min(first.pagination.totalPages || 1, MAX_LIST_PAGES);
  const rest = await Promise.all(
    Array.from({ length: pages - 1 }, (_, i) => getProductPage({ limit: "50", page: String(i + 2), sort: "newest" })),
  );
  const seen = new Map<string, Product>();
  for (const page of [first, ...rest]) for (const p of page?.items || []) seen.set(p.id, p);
  return [...seen.values()];
}

// null = no such (active) product; other failures throw so they are not cached.
async function loadProduct(slug: string): Promise<Product | null> {
  "use cache";
  cacheLife({ stale: 30, revalidate: 60, expire: 300 });
  try {
    return normalizeProduct(await backend<Product>(`/products/${encodeURIComponent(slug)}`));
  } catch (error) {
    if (error instanceof StoreError && error.status === 404) return null;
    throw error;
  }
}

export async function getProduct(slug: string): Promise<{ product: Product | null; error: string | null; demo: boolean }> {
  if (!apiBase()) return { product: sampleProducts.find((p) => p.slug === slug) || null, error: null, demo: true };
  try {
    return { product: await loadProduct(slug), error: null, demo: false };
  } catch {
    return { product: null, error: "This product couldn’t be loaded. Please try again.", demo: false };
  }
}

async function loadBrands(): Promise<string[]> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 600, expire: 3600 });
  const brands = await backend<string[]>("/brands");
  return Array.isArray(brands) ? brands.filter((b) => typeof b === "string" && b.trim()) : [];
}

/** Brand names from GET /brands, for the listing filter. Empty when the store is not connected. */
export async function getBrands(): Promise<string[]> {
  if (!apiBase()) return [];
  try {
    return await loadBrands();
  } catch {
    return [];
  }
}

async function loadReviews(productId: string): Promise<ReviewPage> {
  "use cache";
  cacheLife({ stale: 30, revalidate: 60, expire: 300 });
  return backend<ReviewPage>(`/products/${encodeURIComponent(productId)}/reviews?limit=6&sort=recent`);
}

/**
 * Published reviews for a product (GET /products/:id/reviews). Shown exactly as the API returns them;
 * null when reviews are switched off or the request fails, so the page simply leaves the section out.
 */
export async function getReviews(productId: string): Promise<ReviewPage | null> {
  if (!apiBase()) return null;
  try {
    const page = await loadReviews(productId);
    return page && page.enabled !== false ? page : null;
  } catch {
    return null;
  }
}

export interface AuthConfig {
  emailEnabled: boolean;
  google: { enabled: boolean; webClientId: string | null };
  otp: { expiresInSeconds: number; resendInSeconds: number; maxAttempts: number };
}

async function loadAuthConfig(): Promise<AuthConfig> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  return backend<AuthConfig>("/auth/config");
}

/** Which sign-in methods the shop has switched on (GET /auth/config). Null when unavailable. */
export async function getAuthConfig(): Promise<AuthConfig | null> {
  if (!apiBase()) return null;
  try {
    return await loadAuthConfig();
  } catch {
    return null;
  }
}
