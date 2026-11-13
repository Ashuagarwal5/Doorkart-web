"use client";
import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { Check, ShoppingBag } from "lucide-react";
import { discountPercent, loadUnoptimized, money, productImage, secondImage } from "@/lib/format";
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
      unoptimized={loadUnoptimized(src)}
      onError={() => setFailed(true)}
    />
  );
}

// Compact product card: framed square image, clear price hierarchy, quick add underneath.
export function ProductCard({ product, sizes = "(max-width: 760px) 50vw, (max-width: 1050px) 33vw, (max-width: 1280px) 25vw, 20vw", priority = false }) {
  const { add, ready, lines } = useCart();
  const quantity = lines.find((l) => l.product.id === product.id)?.quantity || 0;
  const full = quantity >= Math.min(999, product.availableQuantity);
  const [added, setAdded] = useState(false);
  const discount = discountPercent(product);
  const hover = secondImage(product);
  const canAdd = ready && product.inStock && !full;
  const label = !product.inStock ? "Sold out" : full ? "In your bag" : added ? "Added" : "Add to bag";
  const low = product.inStock && product.availableQuantity <= 5;

  return (
    <article className="group flex h-full min-w-0 flex-col">
      <Link
        className="relative block aspect-square overflow-hidden rounded-lg bg-white ring-1 ring-line transition-shadow duration-300 group-hover:ring-navy/25"
        href={`/products/${product.slug}`}
        aria-label={`View ${product.name}`}
      >
        <StoreImage
          className={`object-cover transition duration-500 ease-soft ${hover ? "group-hover:opacity-0" : "group-hover:scale-[1.04]"} ${product.inStock ? "" : "opacity-60"}`}
          src={productImage(product)}
          alt={product.images[0]?.altText || product.name}
          sizes={sizes}
          preload={priority}
        />
        {hover && (
          <StoreImage className="object-cover opacity-0 transition duration-500 ease-soft group-hover:opacity-100" src={hover} alt="" sizes={sizes} />
        )}
      </Link>
      <div className="flex flex-1 flex-col pt-2.5">
        <span className="truncate text-[11px] font-medium tracking-[0.08em] text-muted uppercase">{product.category.name}</span>
        <h3 className="mt-0.5 min-h-[2.5em] text-sm leading-[1.25] font-medium text-ink">
          <Link className="line-clamp-2 hover:text-blue" href={`/products/${product.slug}`}>
            {product.name}
          </Link>
        </h3>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-[17px] leading-none font-bold text-navy">{money(product.sellingPricePaise)}</span>
          {discount > 0 && product.inStock && (
            <>
              <del className="text-xs text-muted">{money(product.mrpPaise)}</del>
              <span className="rounded bg-[#e6f4ea] px-1.5 py-0.5 text-[11px] leading-none font-semibold text-[#1d6b3a]">{discount}% off</span>
            </>
          )}
        </div>
        <p className="mt-1.5 flex h-4 items-center gap-1.5 text-xs">
          {!product.inStock ? (
            <span className="text-muted">Out of stock</span>
          ) : low ? (
            <span className="flex items-center gap-1.5 font-medium text-orange-ink">
              <span className="size-1.5 rounded-full bg-orange" aria-hidden="true" />
              Only {product.availableQuantity} left
            </span>
          ) : null}
        </p>
        <button
          type="button"
          suppressHydrationWarning
          className="mt-2 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-md bg-navy text-[13px] font-semibold text-white transition duration-200 enabled:hover:bg-orange enabled:hover:text-navy enabled:active:scale-[0.98] disabled:bg-soft disabled:text-muted disabled:opacity-100"
          disabled={!canAdd}
          aria-label={`Add ${product.name} to bag`}
          onClick={() => {
            add(product);
            setAdded(true);
            setTimeout(() => setAdded(false), 1400);
          }}
        >
          {added ? <Check size={15} /> : <ShoppingBag size={15} />}
          {label}
        </button>
      </div>
    </article>
  );
}
