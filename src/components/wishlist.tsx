"use client";
import Link from "next/link";
import { Heart } from "lucide-react";
import { ProductCard } from "./product-card";
import { useCart } from "./store-provider";
import { useFreshProducts } from "./fresh-products";
import { button, emptyState, emptyText, emptyTitle } from "@/lib/ui";
import type { Product } from "@/lib/types";

// Products saved with the heart on a product card. Stored in this browser only: the store API has no wishlist yet.
export function WishlistPage() {
  const { saved, ready } = useCart();
  const items = useFreshProducts(saved);
  if (!ready) return <p className="py-10 text-center text-text-muted">Opening your wishlist…</p>;
  if (!saved.length)
    return (
      <div className={emptyState}>
        <Heart size={40} />
        <h2 className={emptyTitle}>Nothing saved yet.</h2>
        <p className={emptyText}>Tap the heart on any product to keep it here for later.</p>
        <Link href="/shop" className={button}>Start browsing</Link>
      </div>
    );
  return (
    <>
    <h2 className="sr-only">Saved products</h2>
    <div className="grid grid-cols-5 gap-4 max-[1280px]:grid-cols-4 max-[1050px]:grid-cols-3 max-[760px]:grid-cols-2 max-[760px]:gap-3">
      {items.map((p: Product) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
    </>
  );
}
