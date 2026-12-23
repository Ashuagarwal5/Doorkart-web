"use client";
// "Buy again" on an order: puts the same products in the bag at today's price, and names any the shop no longer has.
import { useState } from "react";
import { RotateCw } from "lucide-react";
import { useCart } from "./store-provider";
import { storeRequest } from "@/lib/client-api";
import { buyAgain } from "@/lib/cart";
import type { OrderItem } from "@/lib/account-types";
import type { Product } from "@/lib/types";

export function BuyAgain({ items }: { items: OrderItem[] }) {
  const { add, openCart, ready } = useCart();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function run() {
    setBusy(true);
    setMessage("");
    try {
      const ids = [...new Set(items.map((i) => i.productId))].slice(0, 50);
      const data: { items: Product[] } = await storeRequest(`/products?ids=${encodeURIComponent(ids.join(","))}&limit=50`);
      const { lines, missing } = buyAgain(items, data.items || []);
      for (const line of lines) add(line.product, line.quantity, line.variant, "silent");
      if (missing.length) setMessage(`Not available now: ${missing.join(", ")}.`);
      if (lines.length) openCart();
    } catch {
      setMessage("We couldn’t check these products just now. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <button type="button" onClick={run} disabled={!ready || busy} className="inline-flex h-11 items-center gap-2 rounded-full bg-blue px-5 text-sm font-semibold text-white enabled:hover:bg-blue-hover">
        <RotateCw size={16} className={busy ? "animate-spin" : ""} aria-hidden="true" /> {busy ? "Adding…" : "Buy again"}
      </button>
      <p role="status" className="text-sm text-text-muted empty:hidden">
        {message}
      </p>
    </div>
  );
}
