"use client";
import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { Check, Heart, ShoppingCart } from "lucide-react";
import { money, productImage } from "@/lib/format";
import { tagBase } from "@/lib/ui";
import { useCart } from "./store-provider";

export function StoreImage({
  src,
  alt,
  className = "",
  sizes = "(max-width: 600px) 50vw, 25vw",
  preload = false,
}) {
  const [failed, setFailed] = useState(false);
  return (
    <Image
      className={className}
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

export function ProductCard({ product }) {
  const { add, ready, lines } = useCart();
  const quantity = lines.find((l) => l.product.id === product.id)?.quantity || 0;
  const full = quantity >= Math.min(999, product.availableQuantity);
  const [added, setAdded] = useState(false);
  const [liked, setLiked] = useState(false); // visual only: there is no wishlist yet
  const discount =
    product.mrpPaise > product.sellingPricePaise
      ? Math.round((1 - product.sellingPricePaise / product.mrpPaise) * 100)
      : 0;
  const label = !product.inStock ? "Sold out" : full ? "Stock limit" : added ? "Added" : "Add to Cart";

  return (
    <article className="group flex h-full min-w-0 flex-col rounded-[22px] border border-[#eef1f7] bg-white p-2.5 shadow-[0_8px_24px_#0a234b0f] transition duration-300 hover:-translate-y-1 hover:shadow-lift">
      <div className="relative aspect-square overflow-hidden rounded-2xl bg-[#fdeef1]">
        <Link
          className="block size-full"
          href={`/products/${product.slug}`}
          aria-label={`View ${product.name}`}
        >
          <StoreImage
            className="object-cover transition-transform duration-[450ms] group-hover:scale-[1.05]"
            src={productImage(product)}
            alt={product.images[0]?.altText || product.name}
            sizes="(max-width: 600px) 45vw, 200px"
          />
        </Link>
        <button
          type="button"
          className="absolute top-2 right-2 grid size-7 place-items-center rounded-full bg-white/80 text-dk-navy backdrop-blur-sm"
          aria-label={liked ? `Remove ${product.name} from favourites` : `Add ${product.name} to favourites`}
          aria-pressed={liked}
          onClick={() => setLiked(!liked)}
        >
          <Heart size={16} className={liked ? "fill-orange text-orange" : ""} />
        </button>
        {(!product.inStock || discount > 0) && (
          <span
            className={`${tagBase} pointer-events-none absolute top-2 left-2 text-xs ${
              product.inStock ? "bg-[#fff0df] text-[#ad591f]" : "bg-white text-[#67717c]"
            }`}
          >
            {product.inStock ? `${discount}% off` : "Sold out"}
          </span>
        )}
      </div>
      <h3 className="mt-3 min-h-[2.6em] px-1 text-[13px] leading-[1.3] font-medium text-dk-navy">
        <Link className="line-clamp-2" href={`/products/${product.slug}`}>
          {product.name}
        </Link>
      </h3>
      <div className="mt-2 mb-3 flex items-baseline gap-2 px-1 text-xl font-extrabold text-dk-navy">
        {money(product.sellingPricePaise)}
        {discount > 0 && (
          <del className="text-xs font-medium text-[#8a929c]">{money(product.mrpPaise)}</del>
        )}
      </div>
      <button
        suppressHydrationWarning
        className="mt-auto inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#ff5a00] text-sm font-bold text-white transition duration-200 not-disabled:hover:bg-[#e65100] disabled:bg-[#9aa3b2] disabled:opacity-100"
        disabled={!ready || !product.inStock || full}
        aria-label={full ? `${product.name}: stock limit reached` : `Add ${product.name} to cart`}
        onClick={() => {
          add(product);
          setAdded(true);
          setTimeout(() => setAdded(false), 1500);
        }}
      >
        {added ? <Check size={17} /> : <ShoppingCart size={17} />}
        {label}
      </button>
    </article>
  );
}
