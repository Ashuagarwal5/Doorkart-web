"use client";
// Recently viewed products: the last 12 product pages opened in this browser (localStorage only).
import { useEffect, useState } from "react";
import { ProductCard } from "./product-card";
import { Row } from "./home/product-tabs";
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

/** Remembers `product` and shows the others viewed before it (prices are a snapshot from that visit). */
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

  if (!items.length) return null;
  return (
    <section className="mt-14" aria-labelledby="recent-title">
      <h2 id="recent-title" className="display mb-5 text-[clamp(1.375rem,2.2vw,1.75rem)] font-extrabold text-navy">
        Recently viewed
      </h2>
      <Row label="Recently viewed">
        {items.map((p) => (
          <ProductCard key={p.id} product={p} sizes="(max-width: 760px) 46vw, (max-width: 1050px) 31vw, 240px" />
        ))}
      </Row>
    </section>
  );
}
