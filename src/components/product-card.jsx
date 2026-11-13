"use client";
import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { Check, Plus } from "lucide-react";
import { discountPercent, money, productImage, secondImage } from "@/lib/format";
import { useCart } from "./store-provider";

export function StoreImage({
  src,
  alt,
  className = "",
  sizes = "(max-width: 600px) 50vw, 25vw",
  preload = false,
  style,
}) {
  const [failed, setFailed] = useState(false);
  return (
    <Image
      className={className}
      style={style}
      src={failed ? "/assets/product-placeholder.svg" : src}
      alt={alt}
      fill
      sizes={sizes}
      preload={preload}
      unoptimized={src.startsWith("http")}
      onError={() => setFailed(true)}
    />
  );
}

export function ProductCard({ product, sizes = "(max-width: 760px) 50vw, (max-width: 1050px) 33vw, 25vw", priority = false }) {
  const { add, ready, lines } = useCart();
  const quantity = lines.find((l) => l.product.id === product.id)?.quantity || 0;
  const full = quantity >= Math.min(999, product.availableQuantity);
  const [added, setAdded] = useState(false);
  const discount = discountPercent(product);
  const hover = secondImage(product);
  const canAdd = ready && product.inStock && !full;

  return (
    <article className="group relative flex h-full min-w-0 flex-col">
      <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-soft">
        <Link className="block size-full" href={`/products/${product.slug}`} aria-label={`View ${product.name}`}>
          <StoreImage
            className={`object-cover transition duration-700 ease-soft ${hover ? "group-hover:opacity-0" : "group-hover:scale-[1.05]"}`}
            src={productImage(product)}
            alt={product.images[0]?.altText || product.name}
            sizes={sizes}
            preload={priority}
          />
          {hover && (
            <StoreImage
              className="object-cover opacity-0 transition duration-700 ease-soft group-hover:scale-[1.03] group-hover:opacity-100"
              src={hover}
              alt=""
              sizes={sizes}
            />
          )}
        </Link>
        {(!product.inStock || discount > 0) && (
          <span
            className={`pointer-events-none absolute top-3 left-3 rounded-full px-3 py-1 text-[11px] font-semibold tracking-wide ${
              product.inStock ? "bg-white text-navy" : "bg-navy text-white"
            }`}
          >
            {product.inStock ? `Save ${discount}%` : "Sold out"}
          </span>
        )}
        <button
          type="button"
          suppressHydrationWarning
          className="absolute right-3 bottom-3 inline-flex h-11 items-center gap-1.5 rounded-full bg-white pr-4 pl-3.5 text-[13px] font-semibold text-navy shadow-soft transition duration-300 ease-soft hover:bg-orange focus-visible:translate-y-0 focus-visible:opacity-100 enabled:active:scale-95 disabled:hidden max-[1050px]:translate-y-0 max-[1050px]:opacity-100 min-[1051px]:translate-y-2 min-[1051px]:opacity-0 min-[1051px]:group-hover:translate-y-0 min-[1051px]:group-hover:opacity-100"
          disabled={!canAdd}
          aria-label={`Add ${product.name} to bag`}
          onClick={() => {
            add(product);
            setAdded(true);
            setTimeout(() => setAdded(false), 1400);
          }}
        >
          {added ? <Check size={16} /> : <Plus size={16} />}
          {added ? "Added" : "Add"}
        </button>
      </div>
      <div className="mt-4 flex flex-1 flex-col px-0.5">
        <span className="text-[11px] font-semibold tracking-[0.14em] text-muted uppercase">{product.category.name}</span>
        <h3 className="mt-1 text-[15px] leading-snug font-medium text-ink">
          <Link className="line-clamp-2 hover:text-blue" href={`/products/${product.slug}`}>
            {product.name}
          </Link>
        </h3>
        <div className="mt-auto flex items-baseline gap-2 pt-2">
          <span className="text-base font-semibold text-navy">{money(product.sellingPricePaise)}</span>
          {discount > 0 && <del className="text-[13px] text-muted">{money(product.mrpPaise)}</del>}
        </div>
        {product.inStock && product.availableQuantity <= 5 && (
          <span className="mt-1 text-xs font-medium text-orange-ink">Only {product.availableQuantity} left</span>
        )}
      </div>
    </article>
  );
}
