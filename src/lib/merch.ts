// Storefront merchandising content that the API does not (yet) hold: category colours, homepage collections
// and budget tiles. Product data, prices and counts always come from the live API.
// When the admin CMS from the master plan exists, these move there.
import { discountPercent } from "./format.js";
import type { Category, CategoryRef, Product } from "./types";

// Products per listing page (shop and category pages; the API allows up to 50).
export const PAGE_SIZE = 24;

export type Tint = "peach" | "sky" | "yellow" | "mint" | "lilac" | "pink";

// Full class strings so Tailwind can see them.
export const TINT_CLASS: Record<Tint, { bg: string; icon: string }> = {
  peach: { bg: "bg-tint-peach", icon: "text-icon-peach" },
  sky: { bg: "bg-tint-sky", icon: "text-icon-sky" },
  yellow: { bg: "bg-tint-yellow", icon: "text-icon-yellow" },
  mint: { bg: "bg-tint-mint", icon: "text-icon-mint" },
  lilac: { bg: "bg-tint-lilac", icon: "text-icon-lilac" },
  pink: { bg: "bg-tint-pink", icon: "text-icon-pink" },
};

// Top-level categories get a fixed colour; subcategories inherit their parent's. Unknown slugs cycle.
const CATEGORY_TINT: Record<string, Tint> = {
  stationery: "sky",
  "gift-items": "pink",
  toys: "yellow",
  "sports-items": "mint",
  "decoration-items": "lilac",
  perfumes: "peach",
};
const CYCLE: Tint[] = ["peach", "sky", "yellow", "mint", "lilac", "pink"];

const hash = (s: string) => [...s].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);

export function tintFor(slug: string, parentSlug?: string | null): Tint {
  return CATEGORY_TINT[slug] || (parentSlug && CATEGORY_TINT[parentSlug]) || CYCLE[hash(slug) % CYCLE.length];
}

export const productTint = (category: CategoryRef): Tint => tintFor(category.slug, category.parent?.slug);

export function categoryTint(category: Category, all: Category[]): Tint {
  const parent = category.parentId ? all.find((c) => c.id === category.parentId) : null;
  return tintFor(category.slug, parent?.slug);
}

export const topLevel = (categories: Category[]) =>
  categories.filter((c) => !c.parentId || !categories.some((p) => p.id === c.parentId));

// Homepage collection cards: real categories in the store, shown only when they exist and have products.
export const COLLECTIONS = [
  { slug: "wedding-festive-decor", title: "Wedding & festive decoration", blurb: "Diyas, lights, backdrops and entrance sets." },
  { slug: "party-lights-props", title: "Party lights & props", blurb: "Fairy lights, disco balls, balloons and more." },
  { slug: "baby-shower-decor", title: "Baby shower", blurb: "Welcome-home and baby shower decoration." },
] as const;

// Category rail on the homepage (the "Fragrance corner").
export const RAIL = { slug: "perfumes", title: "Fragrance corner", blurb: "Deodorants, perfumes and attars." } as const;

// Shop-by-budget tiles. Prices in whole rupees; links use the shop's real price filter.
export const BUDGETS = [
  { label: "Under ₹99", maxPrice: 99, tint: "peach" as Tint },
  { label: "Under ₹199", maxPrice: 199, tint: "sky" as Tint },
  { label: "Under ₹299", maxPrice: 299, tint: "mint" as Tint },
  { label: "Under ₹999", maxPrice: 999, category: "gift-items", tint: "pink" as Tint },
];

// "Best offers": the biggest real savings (MRP vs selling price, both from the API), in-stock items only.
export const bestOffers = (items: Product[], max = 10) =>
  [...items]
    .filter((p) => p.inStock && discountPercent(p) > 0)
    .sort((a, b) => discountPercent(b) - discountPercent(a))
    .slice(0, max);
