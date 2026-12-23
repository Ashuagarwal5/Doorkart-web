"use client";
// The wishlist: kept on this device for visitors, and in the customer's account once they sign in.
// The hearts always answer at once; the account is updated behind them, and a change it refuses is undone.
// If the backend has no account wishlist (an older version), everything keeps working on the device as before.
import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { ApiError, api, useSession } from "./session";
import { storeRequest } from "@/lib/client-api";
import { MAX_WISHLIST, wishlistPlan, wishlistProducts, type AccountWishlist } from "@/lib/wishlist";
import type { Product } from "@/lib/types";

const OWNER_KEY = "doorkart.web.wishlist.owner.v1";
const readOwner = () => {
  try {
    return localStorage.getItem(OWNER_KEY) || "";
  } catch {
    return "";
  }
};
const writeOwner = (id: string) => {
  try {
    if (id) localStorage.setItem(OWNER_KEY, id);
    else localStorage.removeItem(OWNER_KEY);
  } catch {}
};

async function productsFor(ids: string[]): Promise<Product[]> {
  const pages = Array.from({ length: Math.ceil(ids.length / 50) }, (_, i) => ids.slice(i * 50, (i + 1) * 50));
  const found = await Promise.all(pages.map((page) => storeRequest(`/products?ids=${encodeURIComponent(page.join(","))}&limit=50`)));
  return found.flatMap((data: { items?: Product[] }) => data.items || []);
}

export function useWishlist(ready: boolean, saved: Product[], setSaved: Dispatch<SetStateAction<Product[]>>, say: (message: string) => void) {
  const { account, status, offline } = useSession();
  const accountId = account?.id ?? null;
  // The account whose list is on screen; null while on the device only.
  const [synced, setSynced] = useState<string | null>(null);
  const savedRef = useRef(saved);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  useEffect(() => {
    savedRef.current = saved;
  }, [saved]);

  useEffect(() => {
    if (!ready || status === "loading") return;
    let live = true;
    if (!accountId) {
      // Signed out: this list lives in the account, so it leaves a shared device. Not when we only lost the connection.
      if (!offline && readOwner()) {
        writeOwner("");
        queueMicrotask(() => {
          if (!live) return;
          setSaved([]);
          setSynced(null);
        });
      }
      return () => {
        live = false;
      };
    }
    void (async () => {
      const local = savedRef.current;
      try {
        const plan = wishlistPlan(readOwner());
        const list =
          plan === "merge" && local.length
            ? await api<AccountWishlist>("/api/account/wishlist/merge", "POST", { productIds: local.map((p) => p.id) })
            : await api<AccountWishlist>("/api/account/wishlist");
        const have = new Set(local.map((p) => p.id));
        const products = await productsFor(list.productIds.filter((id) => !have.has(id)));
        if (!live) return;
        writeOwner(accountId);
        setSaved(wishlistProducts(list.productIds, local, products));
        setSynced(accountId);
      } catch {
        // The device's list stays as it is; the next page load tries again.
      }
    })();
    return () => {
      live = false;
    };
  }, [ready, status, accountId, offline, setSaved]);

  const toggleSaved = useCallback(
    (product: Product) => {
      if (!ready) return;
      const before = savedRef.current;
      const remove = before.some((p) => p.id === product.id);
      if (!remove && before.length >= MAX_WISHLIST) return say(`Your wishlist can hold ${MAX_WISHLIST} products. Remove one to save another.`);
      const change = (list: Product[], out: boolean) => (out ? list.filter((p) => p.id !== product.id) : [product, ...list.filter((p) => p.id !== product.id)]);
      savedRef.current = change(before, remove);
      setSaved((list) => change(list, remove));
      if (!synced || synced !== accountId) return;
      // One at a time and in order, so quick taps on the same heart end up right.
      queue.current = queue.current
        .then(() => api(`/api/account/wishlist/${product.id}`, remove ? "DELETE" : "PUT", remove ? undefined : {}))
        .catch((error) => {
          if (error instanceof ApiError && error.status === 401) return; // signed out: handled above
          setSaved((list) => change(list, !remove));
          say(error instanceof ApiError && error.code === "WISHLIST_FULL" ? error.message : "Your wishlist couldn’t be updated. Please try again.");
        });
    },
    [ready, synced, accountId, setSaved, say],
  );

  return { toggleSaved, inAccount: synced !== null && synced === accountId };
}
