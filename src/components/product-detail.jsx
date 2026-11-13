"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Banknote, Check, Minus, Plus, ShoppingBag } from "lucide-react";
import { StoreImage } from "./product-card";
import { useCart } from "./store-provider";
import { money } from "@/lib/format";
import { button, eyebrow, imageBox, notice, qtyLarge } from "@/lib/ui";

export function ProductDetail({ product, demo }) {
  const [active, setActive] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const { add, ready, lines } = useCart();
  const media = product.images.length
    ? product.images
    : [{ url: "/assets/product-placeholder.svg", altText: product.name, mediaType: "IMAGE" }];
  const current = media[active];
  const inBag = lines.find((l) => l.product.id === product.id)?.quantity || 0;
  const available = Math.max(0, Math.min(999, product.availableQuantity) - inBag);
  const discount = product.mrpPaise > product.sellingPricePaise;

  return (
    <>
      <nav className="mb-[33px] flex flex-wrap gap-[11px] text-sm text-muted" aria-label="Breadcrumb">
        <Link href="/shop">Shop</Link>
        <span>/</span>
        <Link href={`/categories/${product.category.slug}`}>{product.category.name}</Link>
        <span>/</span>
        <span>{product.name}</span>
      </nav>
      <div className="grid grid-cols-[1.1fr_1fr] items-start gap-[62px] max-[1050px]:gap-[38px] max-[760px]:grid-cols-1 max-[760px]:gap-7">
        <div>
          <div className={`${imageBox} aspect-[1/1.05] rounded-[13px]`}>
            {current.mediaType === "VIDEO" ? (
              <video
                className="absolute size-full object-contain"
                src={current.url}
                controls
                playsInline
                aria-label={current.altText || product.name}
              />
            ) : (
              <StoreImage
                className="object-cover"
                key={current.url}
                src={current.url}
                alt={current.altText || product.name}
                preload
                sizes="(max-width: 760px) 100vw, 50vw"
              />
            )}
          </div>
          {media.length > 1 && (
            <div className="flex flex-wrap gap-2.5 pt-[13px]">
              {media.map((image, i) => (
                <button
                  key={`${image.url}-${i}`}
                  onClick={() => setActive(i)}
                  className={`relative size-[74px] overflow-hidden rounded-md bg-[#eee] text-sm ${
                    active === i ? "border-2 border-blue" : "border border-transparent"
                  }`}
                  aria-label={`View ${image.mediaType === "VIDEO" ? "video" : "image"} ${i + 1}`}
                  aria-pressed={active === i}
                >
                  {image.mediaType === "VIDEO" ? (
                    "Play video"
                  ) : (
                    <StoreImage className="object-cover" src={image.url} alt="" sizes="80px" />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="pt-[18px]">
          <span className={eyebrow}>{product.category.name}</span>
          <h1 className="mt-4 mb-[21px] text-4xl leading-[1.2] font-[550] tracking-[-1.4px] max-[760px]:text-[30px]">
            {product.name}
          </h1>
          <div className="flex items-center gap-3.5 text-[26px] font-semibold">
            {money(product.sellingPricePaise)}
            {discount && <del className="text-base font-normal text-muted">{money(product.mrpPaise)}</del>}
          </div>
          <span
            className={`mt-4 inline-flex items-center gap-1.5 rounded-sm px-[9px] py-[7px] text-sm ${
              product.inStock ? "bg-[#edf3eb] text-[#457551]" : "bg-[#eeeae7] text-[#776f68]"
            }`}
          >
            {product.inStock ? (
              <>
                <Check size={15} /> In stock
              </>
            ) : (
              "Currently out of stock"
            )}
          </span>
          <p className="my-[23px] text-[15px] leading-[1.95] whitespace-pre-line text-muted">
            {product.description}
          </p>
          {demo && (
            <p className={notice}>
              Sample product and price. You can try the shopping bag; purchases aren’t available yet.
            </p>
          )}
          <div className="mt-[26px] flex items-center gap-3.5">
            <div className={qtyLarge}>
              <button
                aria-label="Decrease quantity"
                disabled={quantity <= 1}
                onClick={() => setQuantity((n) => n - 1)}
              >
                <Minus size={16} />
              </button>
              <span aria-live="polite">{quantity}</span>
              <button
                aria-label="Increase quantity"
                disabled={quantity >= available}
                onClick={() => setQuantity((n) => n + 1)}
              >
                <Plus size={16} />
              </button>
            </div>
            <button
              className={`${button} flex-1`}
              disabled={!ready || !product.inStock || available < quantity}
              onClick={() => add(product, quantity)}
            >
              <ShoppingBag size={18} />{" "}
              {available === 0 && product.inStock
                ? "Stock limit reached"
                : product.inStock
                  ? "Add to bag"
                  : "Sold out"}
            </button>
          </div>
          {inBag > 0 && (
            <Link className="mt-4 flex items-center gap-[9px] text-sm text-blue" href="/cart">
              {inBag} in your bag · View bag <ArrowRight size={16} />
            </Link>
          )}
          <div className="mt-[29px] flex items-center gap-3.5 border-y border-line py-6 text-sm">
            <Banknote size={22} />
            <div>
              Cash on Delivery
              <small className="mt-[5px] block text-sm leading-[1.7] text-muted">
                Delivery availability and charges are checked at checkout.
              </small>
            </div>
          </div>
          <p className="mt-[19px] text-sm text-muted">Product reference: {product.sku}</p>
        </div>
      </div>
    </>
  );
}
