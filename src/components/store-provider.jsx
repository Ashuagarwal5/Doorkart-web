"use client";
import { createContext, useContext, useEffect, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { Check, ShoppingBag } from "lucide-react";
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
  const [toast, setToast] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const stored = JSON.parse(localStorage.getItem(KEY) || "[]");
        if (Array.isArray(stored)) {
          const unique = new Map();
          for (const line of stored.filter(validLine).slice(0, 50))
            unique.set(line.product.id, line);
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
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 3000);
    return () => clearTimeout(timer);
  }, [toast]);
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
    setToast(`${product.name} added to your bag`);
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
        }}
      >
        {children}
        <div className="pointer-events-none fixed bottom-7 left-1/2 z-80 w-max max-w-[calc(100%-32px)] -translate-x-1/2 max-[760px]:bottom-[18px]" role="status" aria-live="polite">
          <AnimatePresence>
            {toast && (
              <motion.div
                key={toast}
                className="flex items-center gap-[13px] rounded-[11px] bg-navy px-[19px] py-4 text-white shadow-[0_8px_35px_#08234c28]"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
              >
                <span className="grid size-[27px] place-items-center rounded-full bg-[#ffffff20]">
                  <Check size={17} />
                </span>
                <p className="text-sm">{toast}</p>
                <ShoppingBag size={18} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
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
