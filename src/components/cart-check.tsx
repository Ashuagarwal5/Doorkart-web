"use client";
// Re-checks the bag against the live API (GET /products?ids=) when the bag or checkout page opens, and on demand.
// Prices, stock and packs are updated in place; what changed is returned so the page can point it out.
import { useCallback, useEffect, useRef, useState } from "react";
import { useCart } from "./store-provider";
import { storeRequest } from "@/lib/client-api";
import { revalidateLines, type LineChange } from "@/lib/cart";
import type { Product } from "@/lib/types";

export function useCartCheck() {
  const { lines, ready, replaceLines } = useCart();
  const [state, setState] = useState<{ status: "idle" | "checking" | "done" | "error"; changes: Record<string, LineChange> }>({ status: "idle", changes: {} });
  const linesRef = useRef(lines);
  useEffect(() => {
    linesRef.current = lines;
  }, [lines]);

  const check = useCallback(async () => {
    const current = linesRef.current;
    if (!current.length) {
      setState({ status: "done", changes: {} });
      return { ok: true, changes: {} as Record<string, LineChange> };
    }
    setState((s) => ({ ...s, status: "checking" }));
    try {
      const ids = [...new Set(current.map((l) => l.product.id))].slice(0, 50);
      const data: { items: Product[] } = await storeRequest(`/products?ids=${encodeURIComponent(ids.join(","))}&limit=50`);
      const { lines: next, changes } = revalidateLines(linesRef.current, data.items || []);
      replaceLines(next);
      setState({ status: "done", changes });
      return { ok: true, changes };
    } catch {
      setState((s) => ({ ...s, status: "error" }));
      return { ok: false, changes: {} as Record<string, LineChange> };
    }
  }, [replaceLines]);

  const started = useRef(false);
  useEffect(() => {
    if (!ready || started.current) return;
    started.current = true;
    void check();
  }, [ready, check]);

  return { ...state, check };
}
