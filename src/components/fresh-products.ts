"use client";
// Products remembered on this device (wishlist, recently viewed) hold the price from that day. This asks the shop
// for today's price and stock; until it answers, or if it can't, the remembered ones are shown.
import { useEffect, useState } from "react";
import { storeRequest } from "@/lib/client-api";
import { mergeFresh } from "@/lib/cart";
import type { Product } from "@/lib/types";

export function useFreshProducts(list: Product[]) {
  const ids = list.map((p) => p.id).slice(0, 50).sort().join(",");
  const [fresh, setFresh] = useState<{ ids: string; items: Product[] } | null>(null);
  useEffect(() => {
    if (!ids) return;
    const controller = new AbortController();
    storeRequest(`/products?ids=${encodeURIComponent(ids)}&limit=50`, { signal: controller.signal })
      .then((data: { items?: Product[] }) => setFresh({ ids, items: data.items || [] }))
      .catch(() => {});
    return () => controller.abort();
  }, [ids]);
  return fresh ? mergeFresh(list, fresh.items, fresh.ids.split(",")) : list;
}
