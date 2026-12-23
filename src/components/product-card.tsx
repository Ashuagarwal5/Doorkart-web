"use client";
import Link from "next/link";
import Image from "next/image";
import { useState, type CSSProperties } from "react";
import { Bell, Heart, Minus, Plus, ShoppingBag } from "lucide-react";
import { discountPercent, loadUnoptimized, money, productImage } from "@/lib/format";
import { TINT_CLASS, productTint } from "@/lib/merch";
import type { Product } from "@/lib/types";
import { maxQuantity, minQuantity } from "@/lib/cart";
import { useCart } from "./store-provider";
import { useShopInfo } from "./shop-info";
import { RatingBadge } from "./rating";
import { whatsappLink } from "@/lib/shop";

export function StoreImage({
  src,
  alt,
  className = "",
  sizes = "(max-width: 600px) 50vw, 25vw",
  preload = false,
  eager = false,
  style,
}: {
  src: string;
  alt: string;
  className?: string;
  sizes?: string;
  preload?: boolean;
  /** Above-the-fold image already in the HTML: fetch it at once, at high priority (no head preload needed). */
  eager?: boolean;
  style?: CSSProperties;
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
      preload={eager ? false : preload}
      {...(eager ? { loading: "eager" as const, fetchPriority: "high" as const } : {})}
      unoptimized={loadUnoptimized(src)}
      onError={() => setFailed(true)}
    />
  );
}

const LOW_STOCK = 5;

/**
 * Product card: tinted 1:1 image well, real discount badge (only when MRP > price), wishlist heart,
 * two-line name, navy price with struck MRP, stock note and a full-width blue "Add to bag" pill.
 * No category label, no shadow.
 */
export function ProductCard({
  product,
  sizes = "(max-width: 760px) 50vw, (max-width: 1050px) 33vw, (max-width: 1280px) 25vw, 240px",
  priority = false,
}: {
  product: Product;
  sizes?: string;
  priority?: boolean;
}) {
  const { add, update, remove, ready, lines, toggleSaved, isSaved } = useCart();
  const shop = useShopInfo();
  const quantity = lines.find((l) => l.key === product.id)?.quantity || 0;
  const full = quantity >= maxQuantity({ product, variant: null });
  // The first tap adds the product's minimum order quantity (usually 1); going below it takes the product out.
  const min = minQuantity({ product, variant: null });
  // "Add to bag" and the − 1 + control replace each other: keep keyboard focus on the one that appears.
  const [touched, setTouched] = useState(false);
  const discount = discountPercent(product);
  const canAdd = ready && product.inStock && !full;
  const low = product.inStock && product.availableQuantity > 0 && product.availableQuantity <= LOW_STOCK;
  const saved = ready && isSaved(product.id);
  const tint = TINT_CLASS[productTint(product.category)];
  const href = `/products/${product.slug}`;

  return (
    <article className="group relative flex h-full min-w-0 flex-col rounded-[14px] border border-border bg-white p-2 transition-colors duration-200 hover:border-[#c9d3e3]">
      <div className={`relative aspect-square overflow-hidden rounded-[10px] ${tint.bg}`}>
        <Link href={href} aria-label={`View ${product.name}`} className="absolute inset-0 block">
          <StoreImage
            className={`object-contain p-[8%] mix-blend-multiply transition-transform duration-300 ease-out group-hover:scale-[1.04] ${product.inStock ? "" : "opacity-55 grayscale"}`}
            src={productImage(product)}
            alt={product.images[0]?.altText || product.name}
            sizes={sizes}
            eager={priority}
          />
        </Link>
        {discount > 0 && product.inStock && (
          <span className="pointer-events-none absolute top-2 left-2 rounded-full bg-orange px-2 py-0.5 text-xs leading-5 font-bold text-navy">
            −{discount}%
          </span>
        )}
        {!product.inStock && (
          <span className="pointer-events-none absolute top-2 left-2 rounded-full bg-navy px-2 py-0.5 text-xs leading-5 font-semibold text-white">
            Sold out
          </span>
        )}
        <RatingBadge rating={product.rating} />
        <button
          type="button"
          suppressHydrationWarning
          onClick={() => toggleSaved(product)}
          aria-pressed={saved}
          aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          className="absolute top-1.5 right-1.5 grid size-9 place-items-center rounded-full bg-white/90 text-navy transition-colors hover:text-blue"
        >
          <Heart size={17} className={saved ? "fill-orange text-orange" : ""} aria-hidden="true" />
        </button>
      </div>

      <div className="flex flex-1 flex-col px-1 pt-2.5">
        <h3 className="min-h-[2.6em] text-sm leading-[1.3] font-medium text-text">
          <Link className="line-clamp-2 hover:text-blue" href={href}>
            {product.name}
          </Link>
        </h3>
        <p className="mt-1.5 flex flex-wrap items-baseline gap-x-2">
          <span className="font-heading text-[17px] leading-none font-extrabold text-navy">{money(product.sellingPricePaise)}</span>
          {discount > 0 && (
            <del className="text-[13px] text-text-muted">
              <span className="sr-only">MRP </span>
              {money(product.mrpPaise)}
            </del>
          )}
        </p>
        {(low || product.isBackorder) && product.inStock && (
          <p className="mt-1 text-xs leading-[18px] font-semibold text-orange-text">{product.isBackorder ? "Delivered after restock" : `Only ${product.availableQuantity} left`}</p>
        )}
        <div className="mt-auto pt-3">
          {product.inStock && quantity > 0 ? (
            <div role="group" aria-label={`${product.name} in your bag`} className="flex h-10 items-center justify-between overflow-hidden rounded-full bg-blue-tint text-navy">
              <button
                type="button"
                className="grid h-full w-11 place-items-center hover:bg-blue hover:text-white"
                aria-label={quantity > min ? `One less ${product.name}` : `Remove ${product.name} from bag`}
                onClick={() => {
                  setTouched(true);
                  if (quantity > min) update(product.id, quantity - 1);
                  else remove(product.id);
                }}
              >
                <Minus size={16} aria-hidden="true" />
              </button>
              <span className="text-sm font-bold" aria-live="polite">
                {quantity}
                <span className="sr-only"> in your bag</span>
              </span>
              <button
                type="button"
                autoFocus={touched}
                className="grid h-full w-11 place-items-center enabled:hover:bg-blue enabled:hover:text-white"
                aria-label={full ? `No more ${product.name} available` : `One more ${product.name}`}
                disabled={full}
                onClick={() => update(product.id, quantity + 1)}
              >
                <Plus size={16} aria-hidden="true" />
              </button>
            </div>
          ) : product.inStock ? (
            <button
              type="button"
              suppressHydrationWarning
              className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-blue text-[13px] font-semibold text-white transition-colors duration-200 enabled:hover:bg-blue-hover enabled:active:scale-[0.98] disabled:bg-blue-tint disabled:text-blue disabled:opacity-100"
              disabled={ready && !canAdd}
              autoFocus={touched}
              aria-label={`Add ${product.name} to bag`}
              onClick={() => {
                if (!canAdd) return;
                setTouched(true);
                add(product, min, null, "notice");
              }}
            >
              <ShoppingBag size={15} aria-hidden="true" /> Add to bag
            </button>
          ) : (
            <a
              href={whatsappLink(shop.whatsapp, `Hi DoorKart, please tell me when "${product.name}" is back in stock.`)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full border border-border bg-white text-[13px] font-semibold text-navy transition-colors hover:border-navy"
              aria-label={`Sold out. Ask on WhatsApp to be told when ${product.name} is back`}
            >
              <Bell size={15} aria-hidden="true" /> Sold out · notify me
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
