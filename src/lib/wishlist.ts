import type { Product } from "./types";

export const MAX_WISHLIST = 100;

/** GET /account/wishlist: saved product ids, newest first. */
export interface AccountWishlist {
  productIds: string[];
  limit: number;
}

/**
 * What to do with the list on this device when `accountId` is signed in. `owner` is the account the device's list
 * already belongs to ("" when it was saved without signing in).
 * - "merge": saved before signing in, so it is added to the account.
 * - "load": it is this account's list, or someone else's on a shared device, so the account's own list replaces it.
 */
export const wishlistPlan = (owner: string): "merge" | "load" => (owner ? "load" : "merge");

/** The account's list as products, in the account's order; ids with no product to show are left out. */
export function wishlistProducts(ids: string[], ...known: Product[][]): Product[] {
  const byId = new Map(known.flat().map((p) => [p.id, p]));
  return ids.flatMap((id) => byId.get(id) ?? []);
}

/** Product ids from a request body, or null when it isn't a list of plain ids. */
export function wishlistIds(value: unknown): string[] | null {
  if (!Array.isArray(value) || value.length > MAX_WISHLIST) return null;
  return value.every((id) => typeof id === "string" && /^[A-Za-z0-9_-]{1,100}$/.test(id)) ? (value as string[]) : null;
}
