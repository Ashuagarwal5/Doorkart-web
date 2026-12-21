import "server-only";
import { cacheLife } from "next/cache";
import { sampleCategories as demoCategories, sampleProducts as demoProducts } from "./sample-catalog";
import { categoryLabel, isHiddenCategory } from "./labels";
import type { Catalog, Category, Product, ProductPage, Shop } from "./types";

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
  constructor(message: string, status = 502) {
    super(message);
    this.status = status;
  }
}

export async function backend<T = unknown>(path: string, init: RequestInit = {}): Promise<T> {
  if (!apiBase()) throw new StoreError("The store is not connected yet. Please check back soon.", 503);
  let response: Response;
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
  let body: { success?: boolean; data?: T; error?: { message?: string } };
  try {
    body = await response.json();
  } catch {
    throw new StoreError("The store returned an unreadable response.");
  }
  if (!response.ok || body.success !== true || body.data === undefined) {
    throw new StoreError(
      body.error?.message || "The store could not complete this request.",
      response.ok ? 502 : response.status,
    );
  }
  return body.data;
}

export const normalizeProduct = (p: Product): Product => ({
  ...p,
  category: { ...p.category, name: categoryLabel(p.category.slug, p.category.name) },
  images: p.images.map((i) => ({ ...i, url: mediaUrl(i.url) || "/assets/product-placeholder.svg" })),
});

const visibleCategories = (list: Category[]) => list.filter((c) => !isHiddenCategory(c.slug));

export async function getCatalog(): Promise<Catalog> {
  "use cache";
  cacheLife({ stale: 30, revalidate: 60, expire: 300 });
  if (!apiBase())
    return { categories: sampleCategories, products: sampleProducts, demo: true, error: null, shop: null };
  try {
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
      products: page.items.filter((p) => !isHiddenCategory(p.category.slug)).map(normalizeProduct),
      demo: false,
      error: null,
      shop,
    };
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

const LIST_KEYS = new Set(["page", "limit", "category", "featured", "new", "sort", "minPrice", "maxPrice", "inStock", "search"]);

/**
 * One page of GET /products, cached like the catalogue. Used for the first, unfiltered page of the shop and
 * category listings (so they render on the server instead of waiting on a client fetch) and for homepage rows.
 * Returns null when the store is not connected or the request fails; callers then fall back to the client.
 */
export async function getProductPage(params: Record<string, string>): Promise<ProductPage | null> {
  "use cache";
  cacheLife({ stale: 30, revalidate: 60, expire: 300 });
  if (!apiBase()) return null;
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (LIST_KEYS.has(key) && value) query.set(key, value);
  try {
    const page = await backend<ProductPage>(`/products?${query}`);
    return { ...page, items: page.items.map(normalizeProduct) };
  } catch {
    return null;
  }
}

export async function getProduct(slug: string) {
  "use cache";
  cacheLife({ stale: 30, revalidate: 60, expire: 300 });
  if (!apiBase())
    return { product: sampleProducts.find((p) => p.slug === slug) || null, error: null, demo: true };
  try {
    return {
      product: normalizeProduct(await backend<Product>(`/products/${encodeURIComponent(slug)}`)),
      error: null,
      demo: false,
    };
  } catch (error) {
    return {
      product: null,
      error:
        error instanceof StoreError && error.status === 404 ? null : "This product couldn’t be loaded. Please try again.",
      demo: false,
    };
  }
}
