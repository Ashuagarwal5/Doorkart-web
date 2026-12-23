"use client";
// Recently viewed products: the last 12 product pages opened in this browser (localStorage only).
import { useEffect, useState } from "react";
import { ProductCard } from "./product-card";
import { Row } from "./home/product-tabs";
import { useCart } from "./store-provider";
import { useFreshProducts } from "./fresh-products";
import type { Product } from "@/lib/types";

const KEY = "doorkart.web.recent.v1";
const MAX = 12;

const valid = (p: unknown): p is Product => {
  const x = p as Product;
  return (
    !!x &&
    typeof x.id === "string" &&
    typeof x.slug === "string" &&
    typeof x.name === "string" &&
    Number.isSafeInteger(x.sellingPricePaise) &&
    Number.isSafeInteger(x.mrpPaise) &&
    Number.isSafeInteger(x.availableQuantity) &&
    !!x.category &&
    typeof x.category.slug === "string" &&
    Array.isArray(x.images)
  );
};

function read(): Product[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(list) ? list.filter(valid).slice(0, MAX) : [];
  } catch {
    return [];
  }
}

/** Remembers `product` and shows the others viewed before it (prices are refreshed when shown). */
export function RecentlyViewed({ product }: { product: Product }) {
  const [items, setItems] = useState<Product[]>([]);
  useEffect(() => {
    const previous = read().filter((p) => p.id !== product.id);
    const snapshot: Product = {
      id: product.id,
      name: product.name,
      slug: product.slug,
      mrpPaise: product.mrpPaise,
      sellingPricePaise: product.sellingPricePaise,
      isFeatured: product.isFeatured,
      isNew: product.isNew,
      inStock: product.inStock,
      availableQuantity: product.availableQuantity,
      category: product.category,
      images: product.images.slice(0, 1),
    };
    try {
      localStorage.setItem(KEY, JSON.stringify([snapshot, ...previous].slice(0, MAX)));
    } catch {}
    const timer = window.setTimeout(() => setItems(previous), 0);
    return () => window.clearTimeout(timer);
  }, [product]);

  return <Shelf id="recent-title" title="Recently viewed" products={items} />;
}

/** Under the bag: products saved to the wishlist, then recently viewed ones, leaving out what is already in the bag. */
export function BagIdeas() {
  const { lines, saved } = useCart();
  const [recent, setRecent] = useState<Product[]>([]);
  useEffect(() => {
    const timer = window.setTimeout(() => setRecent(read()), 0);
    return () => window.clearTimeout(timer);
  }, []);
  const inBag = new Set(lines.map((l) => l.product.id));
  const wished = saved.filter((p) => !inBag.has(p.id)).slice(0, 12);
  const shown = new Set([...inBag, ...wished.map((p) => p.id)]);
  return (
    <>
      <Shelf id="wished-title" title="From your wishlist" products={wished} />
      <Shelf id="recent-title" title="Recently viewed" products={recent.filter((p) => !shown.has(p.id))} />
    </>
  );
}

function Shelf({ id, title, products }: { id: string; title: string; products: Product[] }) {
  const items = useFreshProducts(products);
  if (!items.length) return null;
  return (
    <section className="mt-14" aria-labelledby={id}>
      <h2 id={id} className="display mb-5 text-[clamp(1.375rem,2.2vw,1.75rem)] font-extrabold text-navy">
        {title}
      </h2>
      <Row label={title}>
        {items.map((p) => (
          <ProductCard key={p.id} product={p} sizes="(max-width: 760px) 46vw, (max-width: 1050px) 31vw, 240px" />
        ))}
      </Row>
    </section>
  );
}
