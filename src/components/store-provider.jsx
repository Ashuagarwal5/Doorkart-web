"use client";
import { createContext, useContext, useEffect, useState, useSyncExternalStore } from "react";
import { MotionConfig } from "motion/react";
import { categoryLabel } from "@/lib/labels";
const CartContext = createContext(null);
const KEY = "doorkart.web.cart.v1";
const validLine = (value) => {
  if (!value || typeof value !== "object") return false;
  const line = value;
  const p = line.product;
  return (
    !!p &&
    typeof p.id === "string" &&
    typeof p.slug === "string" &&
    typeof p.name === "string" &&
    Number.isSafeInteger(p.sellingPricePaise) &&
    p.sellingPricePaise >= 0 &&
    Number.isSafeInteger(p.availableQuantity) &&
    p.availableQuantity >= 0 &&
    !!p.category &&
    typeof p.category.name === "string" &&
    Array.isArray(p.images) &&
    p.images.every((i) => typeof i?.url === "string") &&
    Number.isInteger(line.quantity) &&
    (line.quantity ?? 0) > 0 &&
    (line.quantity ?? 0) <= 999
  );
};
export function StoreProvider({ children }) {
  const [lines, setLines] = useState([]);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [lastAdded, setLastAdded] = useState(null);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const stored = JSON.parse(localStorage.getItem(KEY) || "[]");
        if (Array.isArray(stored)) {
          const unique = new Map();
          for (const line of stored.filter(validLine).slice(0, 50))
            unique.set(line.product.id, {
              ...line,
              product: { ...line.product, category: { ...line.product.category, name: categoryLabel(line.product.category.slug, line.product.category.name) } },
            });
          setLines([...unique.values()]);
        }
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
  const add = (product, quantity = 1) => {
    if (
      !ready ||
      !product.inStock ||
      !Number.isInteger(quantity) ||
      quantity < 1
    )
      return;
    setLines((current) => {
      const existing = current.find((l) => l.product.id === product.id);
      if (!existing && current.length >= 50) return current;
      const next = Math.min(
        999,
        product.availableQuantity,
        (existing?.quantity || 0) + quantity,
      );
      return existing
        ? current.map((l) =>
            l.product.id === product.id ? { product, quantity: next } : l,
          )
        : [...current, { product, quantity: next }];
    });
    setLastAdded(product.id);
    setDrawerOpen(true);
  };
  const update = (id, quantity) => {
    if (!Number.isInteger(quantity) || quantity < 1) return;
    setLines((current) =>
      current.map((l) =>
        l.product.id === id
          ? {
              ...l,
              quantity: Math.min(
                quantity,
                999,
                Math.max(1, l.product.availableQuantity),
              ),
            }
          : l,
      ),
    );
  };
  return (
    <MotionConfig reducedMotion="user">
      <CartContext.Provider
        value={{
          lines,
          ready,
          storageError,
          count: lines.reduce((n, l) => n + l.quantity, 0),
          add,
          update,
          remove: (id) =>
            setLines((current) => current.filter((l) => l.product.id !== id)),
          clear: () => setLines([]),
          drawerOpen,
          lastAdded,
          openCart: () => setDrawerOpen(true),
          closeCart: () => setDrawerOpen(false),
        }}
      >
        {children}
      </CartContext.Provider>
    </MotionConfig>
  );
}
// `ready` is only reported true once this component has hydrated, so buttons that depend on it
// render the same on the server and on the first client render (no hydration mismatch).
export function useCart() {
  const value = useContext(CartContext);
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  if (!value) throw new Error("Cart provider is missing");
  return { ...value, ready: value.ready && hydrated };
}
