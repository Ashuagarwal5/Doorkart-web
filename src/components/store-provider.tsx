"use client";
import { createContext, useCallback, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { categoryLabel } from "@/lib/labels";
import { MAX_LINES, MAX_PER_LINE, lineKey, maxQuantity, type CartLine, type CartVariant } from "@/lib/cart";
import type { Product } from "@/lib/types";
import { useWishlist } from "./use-wishlist";

// The bag lives on this device (same as the app): a snapshot of each product for display, re-checked against
// the live API on the bag and checkout pages. The backend is the only authority on price and stock.
const KEY = "doorkart.web.cart.v1";
const SAVED_KEY = "doorkart.web.wishlist.v1";

const validProduct = (p: unknown): p is Product => {
  const x = p as Product;
  return (
    !!x &&
    typeof x.id === "string" &&
    typeof x.slug === "string" &&
    typeof x.name === "string" &&
    Number.isSafeInteger(x.sellingPricePaise) &&
    x.sellingPricePaise >= 0 &&
    Number.isSafeInteger(x.availableQuantity) &&
    x.availableQuantity >= 0 &&
    !!x.category &&
    typeof x.category.name === "string" &&
    Array.isArray(x.images) &&
    x.images.every((i) => typeof i?.url === "string")
  );
};

const validVariant = (v: unknown): v is CartVariant => {
  const x = v as CartVariant;
  return !!x && typeof x.id === "string" && typeof x.label === "string" && Number.isSafeInteger(x.sellingPricePaise) && x.sellingPricePaise > 0 && Number.isSafeInteger(x.unitsPerPack) && x.unitsPerPack > 0 && Number.isSafeInteger(x.availableQuantity);
};

/** Reads stored lines, including bags saved before pack sizes existed (no key, no variant). */
function readLines(raw: unknown): CartLine[] {
  if (!Array.isArray(raw)) return [];
  const unique = new Map<string, CartLine>();
  for (const item of raw.slice(0, MAX_LINES)) {
    const line = item as Partial<CartLine>;
    if (!validProduct(line?.product) || !Number.isInteger(line.quantity) || (line.quantity ?? 0) < 1 || (line.quantity ?? 0) > MAX_PER_LINE * 10) continue;
    const variant = line.variant && validVariant(line.variant) ? line.variant : null;
    const product = { ...line.product, category: { ...line.product.category, name: categoryLabel(line.product.category.slug, line.product.category.name) } };
    const key = lineKey(product.id, variant?.id);
    unique.set(key, { key, product, variant, quantity: Math.min(MAX_PER_LINE, line.quantity!) });
  }
  return [...unique.values()];
}

/** What the shopper sees after adding: the bag drawer, a small message, or nothing. */
type AddFeedback = "drawer" | "notice" | "silent";

type CartContextValue = {
  lines: CartLine[];
  ready: boolean;
  storageError: boolean;
  count: number;
  add: (product: Product, quantity?: number, variant?: CartVariant | null, feedback?: AddFeedback) => void;
  update: (key: string, quantity: number) => void;
  remove: (key: string) => void;
  replaceLines: (lines: CartLine[]) => void;
  clear: () => void;
  saved: Product[];
  /** The wishlist is kept in the signed-in customer's account (otherwise on this device). */
  savedInAccount: boolean;
  toggleSaved: (product: Product) => void;
  isSaved: (id: string) => boolean;
  drawerOpen: boolean;
  lastAdded: string | null;
  openCart: () => void;
  closeCart: () => void;
  /** "Added …" after a product card, or a message about the wishlist or a sold-out product. */
  notice: { name: string } | { message: string } | null;
  /** Shows a small message for a few seconds. */
  say: (message: string) => void;
  dismissNotice: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [lastAdded, setLastAdded] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ name: string } | { message: string } | null>(null);
  const say = useCallback((message: string) => setNotice({ message }), []);
  const dismissNotice = useCallback(() => setNotice(null), []);
  // Wishlist: on this device, and in the account while signed in (use-wishlist.ts).
  const [saved, setSaved] = useState<Product[]>([]);
  const { toggleSaved, inAccount } = useWishlist(ready, saved, setSaved, say);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        setLines(readLines(JSON.parse(localStorage.getItem(KEY) || "[]")));
        const wished = JSON.parse(localStorage.getItem(SAVED_KEY) || "[]");
        if (Array.isArray(wished)) setSaved(wished.filter(validProduct).slice(0, 100));
      } catch {
        setStorageError(true);
      }
      setReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(lines));
    } catch {
      window.setTimeout(() => setStorageError(true), 0);
    }
  }, [lines, ready]);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(SAVED_KEY, JSON.stringify(saved));
    } catch {
      // The wishlist is a convenience; a full storage quota should not break shopping.
    }
  }, [saved, ready]);

  const add = (product: Product, quantity = 1, variant: CartVariant | null = null, feedback: AddFeedback = "drawer") => {
    if (!ready || !product.inStock || !Number.isInteger(quantity) || quantity < 1) return;
    const key = lineKey(product.id, variant?.id);
    setLines((current) => {
      const existing = current.find((l) => l.key === key);
      if (!existing && current.length >= MAX_LINES) return current;
      const limit = maxQuantity({ product, variant });
      const next = Math.min(limit, (existing?.quantity || 0) + quantity);
      if (next < 1) return current;
      return existing ? current.map((l) => (l.key === key ? { key, product, variant, quantity: next } : l)) : [...current, { key, product, variant, quantity: next }];
    });
    setLastAdded(key);
    if (feedback === "drawer") setDrawerOpen(true);
    if (feedback === "notice") setNotice({ name: product.name });
  };

  const update = (key: string, quantity: number) => {
    if (!Number.isInteger(quantity) || quantity < 1) return;
    setLines((current) => current.map((l) => (l.key === key ? { ...l, quantity: Math.max(1, Math.min(quantity, maxQuantity(l) || 1)) } : l)));
  };

  return (
    <>
      <CartContext.Provider
        value={{
          lines,
          ready,
          storageError,
          count: lines.reduce((n, l) => n + l.quantity, 0),
          add,
          update,
          remove: (key) => setLines((current) => current.filter((l) => l.key !== key)),
          replaceLines: (next) => setLines(next),
          clear: () => setLines([]),
          saved,
          savedInAccount: inAccount,
          toggleSaved,
          isSaved: (id) => saved.some((p) => p.id === id),
          drawerOpen,
          lastAdded,
          openCart: () => setDrawerOpen(true),
          closeCart: () => setDrawerOpen(false),
          notice,
          say,
          dismissNotice,
        }}
      >
        {children}
      </CartContext.Provider>
    </>
  );
}

// Until the calling component has hydrated it sees an empty bag and wishlist and `ready` false, exactly as the
// server rendered it. This matters for parts that stream in after the bag was loaded from storage (no mismatch).
export function useCart() {
  const value = useContext(CartContext);
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  if (!value) throw new Error("Cart provider is missing");
  if (!hydrated) return { ...value, lines: [] as CartLine[], saved: [] as Product[], count: 0, ready: false };
  return { ...value, ready: value.ready && hydrated };
}
