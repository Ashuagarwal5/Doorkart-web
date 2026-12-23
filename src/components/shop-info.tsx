"use client";
// Shop contact details from GET /shop, available to client components (e.g. asking on WhatsApp about a sold-out product).
import { createContext, useContext, type ReactNode } from "react";
import { toShopInfo, type ShopInfo } from "@/lib/shop";
import type { Shop } from "@/lib/types";

const ShopContext = createContext<ShopInfo>(toShopInfo(null));

export function ShopInfoProvider({ shop, children }: { shop: Shop | null; children: ReactNode }) {
  return <ShopContext.Provider value={toShopInfo(shop)}>{children}</ShopContext.Provider>;
}

export const useShopInfo = () => useContext(ShopContext);
