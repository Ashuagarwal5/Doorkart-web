"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Bell, Check, ChevronLeft, ChevronRight, Heart, Maximize2, MessageCircle, Minus, PackageOpen, Plus, RotateCcw, ShoppingBag, Store, Truck, Wallet, X, Zap } from "lucide-react";
import { StoreImage } from "./product-card";
import { Presence } from "./transition";
import { NotifyPanel } from "./notify-me";
import { useCart } from "./store-provider";
import { useShopInfo } from "./shop-info";
import { DeliveryAnswer, PinPicker } from "./pin-picker";
import { ShareButton } from "./share-button";
import { RatingLink } from "./rating";
import { useDelivery } from "./delivery-store";
import { discountPercent, money } from "@/lib/format";
import { TINT_CLASS, productTint } from "@/lib/merch";
import { buyableVariants, lineKey, maxQuantity, minQuantity } from "@/lib/cart";
import { whatsappLink } from "@/lib/shop";
import { descriptionBlocks } from "@/lib/description";
import type { Product, ProductImage } from "@/lib/types";

const LOW_STOCK = 5;
const saleEnd = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
const placeholder = (product: Product): ProductImage[] => [{ url: "/assets/product-placeholder.svg", altText: product.name, mediaType: "IMAGE" }];

function Lightbox({ media, index, onIndex, onClose, name, visible }: { media: ProductImage[]; index: number; onIndex: (i: number) => void; onClose: () => void; name: string; visible: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") onIndex((index + 1) % media.length);
      if (e.key === "ArrowLeft") onIndex((index - 1 + media.length) % media.length);
      if (e.key === "Tab" && ref.current) {
        const items = [...ref.current.querySelectorAll<HTMLElement>("button")];
        if (e.shiftKey && document.activeElement === items[0]) {
          e.preventDefault();
          items.at(-1)?.focus();
        } else if (!e.shiftKey && document.activeElement === items.at(-1)) {
          e.preventDefault();
          items[0].focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, [index, media.length, onClose, onIndex]);
  const item = media[index];
  // Outside the page: the photo column is sticky, so a viewer inside it would stay under the site header.
  return createPortal(
    <div ref={ref} role="dialog" aria-modal="true" aria-label={`${name} images`} className={`fixed inset-0 z-[95] flex flex-col bg-navy/95 transition-opacity duration-200 ${visible ? "opacity-100" : "opacity-0"}`}>
      <div className="flex items-center justify-between px-5 py-4 text-white">
        <span className="text-sm">
          {index + 1} / {media.length}
        </span>
        <button data-autofocus onClick={onClose} aria-label="Close image viewer" className="grid size-11 place-items-center rounded-full hover:bg-white/15">
          <X size={24} />
        </button>
      </div>
      <div className="relative flex-1" onClick={onClose}>
        {item.mediaType !== "VIDEO" && <StoreImage key={item.url} className="object-contain p-4" src={item.url} alt={item.altText || name} sizes="100vw" />}
      </div>
      {media.length > 1 && (
        <>
          <button onClick={() => onIndex((index - 1 + media.length) % media.length)} aria-label="Previous image" className="absolute top-1/2 left-3 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-white hover:bg-white/30">
            <ChevronLeft size={24} />
          </button>
          <button onClick={() => onIndex((index + 1) % media.length)} aria-label="Next image" className="absolute top-1/2 right-3 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-white hover:bg-white/30">
            <ChevronRight size={24} />
          </button>
        </>
      )}
    </div>,
    document.body,
  );
}

function Gallery({ product, media, tint }: { product: Product; media: ProductImage[]; tint: string }) {
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [lightbox, setLightbox] = useState(false);
  const [origin, setOrigin] = useState("50% 50%");
  const track = useRef<HTMLDivElement>(null);
  const current = media[active];

  const go = (i: number) => {
    setActive(i);
    const el = track.current;
    if (el) el.scrollTo({ left: el.clientWidth * i, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  // Keep the thumbnail state in sync while swiping on touch screens.
  const onScroll = () => {
    const el = track.current;
    if (!el) return;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    if (i !== active) setActive(i);
  };

  return (
    <div className={media.length > 1 ? "grid grid-cols-[72px_1fr] gap-3 max-[760px]:block" : ""}>
      {/* Phones swipe the photo instead, with a counter on it. */}
      {media.length > 1 && (
        <div className="flex flex-col gap-2.5 max-[760px]:hidden" role="group" aria-label="Product images">
          {media.map((image, i) => (
            <button
              key={`${image.url}-${i}`}
              onClick={() => go(i)}
              className={`relative aspect-square w-[72px] flex-none overflow-hidden rounded-[10px] text-xs ${tint} ${active === i ? "ring-2 ring-blue ring-offset-2" : "opacity-75 hover:opacity-100"}`}
              aria-label={`Show ${image.mediaType === "VIDEO" ? "video" : "image"} ${i + 1} of ${media.length}`}
              aria-pressed={active === i}
            >
              {image.mediaType === "VIDEO" ? "Video" : <StoreImage className="object-contain p-1.5 mix-blend-multiply" src={image.url} alt="" sizes="72px" />}
            </button>
          ))}
        </div>
      )}
      <div className="relative">
        {/* Desktop: hover zoom on the active image. Mobile: swipe through all images. */}
        <div
          ref={track}
          onScroll={onScroll}
          className={`flex aspect-square max-[760px]:aspect-[6/5] snap-x snap-mandatory overflow-x-auto overflow-y-hidden rounded-[14px] no-scrollbar min-[761px]:overflow-hidden ${tint}`}
        >
          {media.map((image, i) => (
            <div
              key={`${image.url}-${i}`}
              className={`relative size-full flex-none snap-center ${i !== active ? "max-[760px]:block min-[761px]:hidden" : ""}`}
              onMouseMove={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                setOrigin(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`);
              }}
              onMouseEnter={() => setZoom(true)}
              onMouseLeave={() => setZoom(false)}
            >
              {image.mediaType === "VIDEO" ? (
                <video className="absolute size-full object-contain" src={image.url} controls playsInline aria-label={image.altText || product.name} />
              ) : (
                <StoreImage
                  className={`object-contain p-[7%] mix-blend-multiply transition-transform duration-200 ease-out ${i === active && zoom ? "scale-[1.8] min-[761px]:cursor-zoom-in" : ""}`}
                  style={i === active ? { transformOrigin: origin } : undefined}
                  src={image.url}
                  alt={image.altText || product.name}
                  eager={i === 0}
                  sizes="(max-width: 560px) calc(100vw - 32px), (max-width: 900px) calc(100vw - 48px), 560px"
                />
              )}
            </div>
          ))}
        </div>
        {current.mediaType !== "VIDEO" && (
          <button type="button" onClick={() => setLightbox(true)} className="absolute top-4 right-4 grid size-11 place-items-center rounded-full bg-white text-navy hover:bg-blue hover:text-white" aria-label="Open fullscreen image viewer">
            <Maximize2 size={18} />
          </button>
        )}
        {media.length > 1 && (
          <span className="absolute right-4 bottom-4 rounded-full bg-white/90 px-3 py-1.5 text-xs font-medium text-navy min-[761px]:hidden" aria-hidden="true">
            {active + 1} / {media.length}
          </span>
        )}
      </div>
      <Presence show={lightbox}>{(visible) => <Lightbox media={media} index={active} onIndex={go} onClose={() => setLightbox(false)} name={product.name} visible={visible} />}</Presence>
    </div>
  );
}

function Description({ text }: { text: string }) {
  return (
    <div className="grid gap-3">
      {descriptionBlocks(text).map((block, i) =>
        block.type === "text" ? (
          <p key={i}>{block.text}</p>
        ) : (
          <ul key={i} className="grid list-disc gap-1.5 pl-5 marker:text-blue">
            {block.items.map((item, n) => (
              <li key={n}>
                {item.label && <strong className="font-semibold text-navy">{item.label}: </strong>}
                {item.text}
              </li>
            ))}
          </ul>
        ),
      )}
    </div>
  );
}

function Accordion({ items }: { items: { title: string; body: ReactNode }[] }) {
  return (
    <div className="divide-y divide-border border-y border-border">
      {items.map((item, i) => (
        <details key={item.title} className="group" name="pdp-info" open={i === 0}>
          <summary className="flex list-none items-center justify-between gap-4 py-3.5 font-heading text-[15px] font-bold text-navy [&::-webkit-details-marker]:hidden">
            {item.title}
            <Plus size={18} className="flex-none text-blue transition-transform duration-200 group-open:rotate-45" aria-hidden="true" />
          </summary>
          <div className="pb-4 text-[15px] leading-[1.7] whitespace-pre-line text-text-muted group-open:animate-fq-open">{item.body}</div>
        </details>
      ))}
    </div>
  );
}

export function ProductDetail({ product, demo = false, categoryPath }: { product: Product; demo?: boolean; categoryPath: string }) {
  const router = useRouter();
  const shop = useShopInfo();
  const packs = buyableVariants(product);
  // "" = the product on its own; otherwise a pack size (its own price and stock).
  const [packId, setPackId] = useState("");
  const pack = packs.find((v) => v.id === packId) || null;
  const selection = { product, variant: pack };
  const minQty = minQuantity(selection);
  const [quantity, setQuantity] = useState(minQty);
  const [added, setAdded] = useState(false);
  const { add, ready, lines, toggleSaved, isSaved } = useCart();
  const media = product.images.length ? product.images : placeholder(product);
  const inBag = lines.find((l) => l.key === lineKey(product.id, pack?.id))?.quantity || 0;
  const available = Math.max(0, maxQuantity(selection) - inBag);
  const price = pack ? pack.sellingPricePaise : product.sellingPricePaise;
  const mrp = pack ? pack.mrpPaise : product.mrpPaise;
  const discount = discountPercent({ mrpPaise: mrp, sellingPricePaise: price });
  const stockLeft = pack ? pack.availableQuantity : product.availableQuantity;
  const canAdd = ready && product.inStock && stockLeft > 0 && available >= quantity && quantity >= (inBag > 0 ? 1 : minQty);
  const low = product.inStock && stockLeft > 0 && stockLeft <= LOW_STOCK;
  const saved = ready && isSaved(product.id);
  const { pin } = useDelivery();
  const returnDays = product.policy?.returnable ? product.policy.returnDays : null;
  const replaceDays = product.policy?.replaceDays;
  const ownDelivery = product.policy?.delivery;
  const combo = product.kind === "COMBO" ? product.comboComponents || [] : [];
  const tint = TINT_CLASS[productTint(product.category)].bg;
  const label = !product.inStock ? "Sold out" : available === 0 ? "All in your bag" : added ? "Added to bag" : "Add to bag";

  const submit = () => {
    if (!canAdd) return;
    add(product, quantity, pack);
    setAdded(true);
    setQuantity(minQty);
    setTimeout(() => setAdded(false), 1800);
  };
  const buyNow = () => {
    if (canAdd) add(product, quantity, pack);
    router.push("/checkout");
  };

  const details = [
    product.brand && `Brand: ${product.brand}`,
    `Category: ${categoryPath}`,
    product.sku && `Product code: ${product.sku}`,
  ]
    .filter(Boolean)
    .join("\n");
  const info = [
    ...(product.description ? [{ title: "Description", body: <Description text={product.description} /> }] : []),
    { title: "Details", body: details },
    {
      title: "Delivery & payment",
      body: "Cash on Delivery: pay in cash when the order arrives. We deliver from our own shop to nearby areas; whether we deliver to your address, and the delivery charge, are confirmed at checkout before you place the order.",
    },
  ];

  return (
    <>
      <div className="grid grid-cols-[1.05fr_1fr] items-start gap-12 max-[1050px]:gap-8 max-[900px]:grid-cols-1 max-[900px]:gap-4">
        {/* The photos stay in view while the longer details column scrolls. */}
        <div className="min-w-0 min-[901px]:sticky min-[901px]:top-36">
          <Gallery product={product} media={media} tint={tint} />
        </div>

        <div className="min-w-0">
          <div className="flex min-h-9 items-center justify-between gap-3">
            <p className="text-sm font-semibold text-blue">{product.brand}</p>
            <ShareButton title={product.name} path={`/products/${product.slug}`} />
          </div>
          <h1 className="display mt-1 text-[clamp(1.375rem,2.6vw,2.125rem)] font-extrabold text-navy">{product.name}</h1>
          <RatingLink rating={product.rating} />

          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="font-heading text-[2rem] leading-none font-extrabold text-navy">{money(price)}</span>
            {discount > 0 && (
              <>
                <del className="text-lg text-text-muted">
                  <span className="sr-only">MRP </span>
                  {money(mrp)}
                </del>
                <span className="rounded-full bg-orange px-2.5 py-0.5 text-sm font-bold text-navy">−{discount}%</span>
              </>
            )}
          </div>
          {discount > 0 && (
            <p className="mt-1.5 text-sm font-semibold text-orange-text">You save {money(mrp - price)} on MRP</p>
          )}
          {!pack && product.saleEndsAt && <p className="mt-1.5 text-sm font-semibold text-navy">Sale price until {saleEnd.format(new Date(product.saleEndsAt))}</p>}

          <p className={`mt-4 inline-flex items-center gap-2 text-sm font-semibold ${!product.inStock ? "text-text-muted" : low || product.isBackorder ? "text-orange-text" : "text-icon-mint"}`} role="status">
            {!product.inStock ? (
              "Out of stock"
            ) : product.isBackorder ? (
              "You can order this now. We deliver it after we restock."
            ) : (
              <>
                <Check size={16} aria-hidden="true" /> {low ? `In stock · only ${stockLeft} left` : "In stock"}
              </>
            )}
          </p>

          {demo && (
            <p className="mt-4 rounded-[12px] border border-orange/30 bg-orange-tint px-4 py-3 text-sm">
              Sample product and price. You can try the bag; purchases aren’t available yet.
            </p>
          )}

          {combo.length > 0 && (
            <div className="mt-5 rounded-[14px] border border-border p-4 text-sm">
              <h2 className="font-heading text-[15px] font-bold text-navy">In this combo</h2>
              <ul className="mt-2 grid gap-1">
                {combo.map((c) => (
                  <li key={c.productId}>
                    {c.quantity} × {c.productName}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {packs.length > 0 && product.inStock && (
            <fieldset className="mt-5">
              <legend className="mb-2 text-sm font-semibold text-navy">Pack size</legend>
              <div className="flex flex-wrap gap-2">
                {[{ id: "", label: "Single", sellingPricePaise: product.sellingPricePaise, availableQuantity: product.availableQuantity, unitsPerPack: 1 }, ...packs].map((v) => (
                  <button
                    key={v.id || "single"}
                    type="button"
                    aria-pressed={packId === v.id}
                    disabled={v.availableQuantity <= 0}
                    onClick={() => {
                      setPackId(v.id);
                      setQuantity(minQuantity({ product, variant: packs.find((p) => p.id === v.id) || null }));
                    }}
                    className={`rounded-[12px] border px-4 py-2 text-left text-sm ${packId === v.id ? "border-blue bg-blue-tint text-navy ring-1 ring-blue" : "border-border text-navy hover:border-navy"} disabled:opacity-50`}
                  >
                    <span className="block font-semibold">{v.label}</span>
                    <span className="text-text-muted">
                      {money(v.sellingPricePaise)}
                      {v.unitsPerPack > 1 && ` · ${money(Math.round(v.sellingPricePaise / v.unitsPerPack))} each`}
                    </span>
                  </button>
                ))}
              </div>
            </fieldset>
          )}
          {minQty > 1 && product.inStock && (
            <p className="mt-3 text-sm font-medium text-navy">Minimum order: {product.minOrderQuantity} pieces{pack ? ` (${minQty} ${minQty === 1 ? "pack" : "packs"})` : ""}.</p>
          )}

          {product.inStock ? (
            <>
              <div className="mt-5 flex items-center gap-3 max-[420px]:gap-2">
                <div className="inline-flex h-12 flex-none items-center overflow-hidden rounded-full border border-border">
                  <button className="grid h-full w-12 place-items-center text-navy enabled:hover:bg-surface-soft max-[420px]:w-10" aria-label="Decrease quantity" disabled={quantity <= (inBag > 0 ? 1 : minQty)} onClick={() => setQuantity((n) => n - 1)}>
                    <Minus size={16} />
                  </button>
                  <span className="min-w-8 text-center text-[15px] font-semibold" aria-live="polite" aria-label={`Quantity ${quantity}`}>
                    {quantity}
                  </span>
                  <button className="grid h-full w-12 place-items-center text-navy enabled:hover:bg-surface-soft max-[420px]:w-10" aria-label="Increase quantity" disabled={quantity >= available} onClick={() => setQuantity((n) => n + 1)}>
                    <Plus size={16} />
                  </button>
                </div>
                <button
                  id="pdp-add"
                  className="inline-flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-full bg-blue px-6 text-[15px] font-semibold whitespace-nowrap text-white transition-colors enabled:hover:bg-blue-hover disabled:bg-blue-tint disabled:text-blue disabled:opacity-100 max-[420px]:px-3 max-[420px]:text-sm"
                  disabled={ready && !canAdd}
                  onClick={submit}
                  suppressHydrationWarning
                >
                  {added ? <Check size={18} /> : <ShoppingBag size={18} />} {label}
                </button>
                <button
                  type="button"
                  onClick={() => toggleSaved(product)}
                  aria-pressed={saved}
                  aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
                  suppressHydrationWarning
                  className="grid size-12 flex-none place-items-center rounded-full border border-border text-navy hover:border-navy"
                >
                  <Heart size={19} className={saved ? "fill-orange text-orange" : ""} />
                </button>
              </div>
              <button
                type="button"
                onClick={buyNow}
                disabled={ready && available === 0 && inBag === 0}
                className="mt-3 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-orange text-[15px] font-semibold text-navy transition-colors enabled:hover:bg-orange-hover"
                suppressHydrationWarning
              >
                <Zap size={17} aria-hidden="true" /> Buy now
              </button>
            </>
          ) : (
            <NotifyPanel product={product}>
              <button type="button" onClick={() => toggleSaved(product)} aria-pressed={saved} aria-label={saved ? "Remove from wishlist" : "Save to wishlist"} suppressHydrationWarning className="grid size-12 flex-none place-items-center rounded-full border border-border text-navy hover:border-navy">
                <Heart size={19} className={saved ? "fill-orange text-orange" : ""} />
              </button>
            </NotifyPanel>
          )}
          {inBag > 0 && (
            <Link className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-blue hover:underline" href="/cart">
              {inBag} in your bag · View bag <ArrowRight size={15} />
            </Link>
          )}

          <div className="mt-6 grid gap-3 rounded-[14px] bg-surface-soft p-4 text-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="font-semibold text-navy">Check delivery to your area</span>
              <PinPicker compact align="right" />
            </div>
            {pin && (
              <div className="leading-[1.6]" aria-live="polite">
                <DeliveryAnswer />
              </div>
            )}
            <ul className="grid gap-2.5 border-t border-border pt-3 text-text">
              <li className="flex items-start gap-3">
                <Wallet size={18} className="mt-0.5 flex-none text-blue" aria-hidden="true" /> Cash on Delivery: pay when it arrives.
              </li>
              {ownDelivery && ownDelivery.mode !== "DEFAULT" && (
                <li className="flex items-start gap-3">
                  <Truck size={18} className="mt-0.5 flex-none text-blue" aria-hidden="true" />
                  {ownDelivery.mode === "FREE" || !ownDelivery.chargePaise ? "Free delivery on this item." : `Delivery for this item: ${money(ownDelivery.chargePaise)}.`}
                </li>
              )}
              {product.policy && (
                <li className="flex items-start gap-3">
                  <RotateCcw size={18} className="mt-0.5 flex-none text-blue" aria-hidden="true" />
                  <span>
                    {returnDays ? `Return requests accepted within ${returnDays} ${returnDays === 1 ? "day" : "days"} of delivery.` : "Non-returnable. Damaged or wrong items can still be reported to the shop."}{" "}
                    {replaceDays ? `${replaceDays}-day replacement if it is faulty. ` : ""}
                    <Link className="tap relative font-semibold text-blue hover:underline" href="/returns-and-replacements">
                      How it works
                    </Link>
                  </span>
                </li>
              )}
              {product.policy?.openBox && (
                <li className="flex items-start gap-3">
                  <PackageOpen size={18} className="mt-0.5 flex-none text-blue" aria-hidden="true" /> Open-box delivery: look at it at the door before you accept it.
                </li>
              )}
              <li className="flex items-start gap-3">
                <Store size={18} className="mt-0.5 flex-none text-blue" aria-hidden="true" /> Sold and delivered by our own shop.
              </li>
              <li className="flex items-start gap-3">
                <MessageCircle size={18} className="mt-0.5 flex-none text-blue" aria-hidden="true" />
                <span>
                  Questions about this item?{" "}
                  <a className="font-semibold text-blue hover:underline" href={whatsappLink(shop.whatsapp, `Hi DoorKart, I have a question about "${product.name}".`)} target="_blank" rel="noopener noreferrer">
                    Ask on WhatsApp
                  </a>
                </span>
              </li>
            </ul>
          </div>

          <div className="mt-6">
            <Accordion items={info} />
          </div>
        </div>
      </div>

      {/* Sticky add-to-bag bar on phones; shows whenever the main button is not on the screen. */}
      {product.inStock && <StickyBar product={product} price={price} canAdd={canAdd} label={label} onAdd={submit} quantity={quantity} />}
    </>
  );
}

function StickyBar({ product, price, canAdd, label, onAdd, quantity }: { product: Product; price: number; canAdd: boolean; label: string; onAdd: () => void; quantity: number }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const target = document.getElementById("pdp-add");
    if (!target) return;
    // The bottom 140px are covered by this bar and the tab bar.
    const observer = new IntersectionObserver(([entry]) => setShow(!entry.isIntersecting), { rootMargin: "0px 0px -140px 0px" });
    observer.observe(target);
    return () => observer.disconnect();
  }, []);
  return (
    <Presence show={show}>
      {(visible) => (
        // Sits just above the mobile tab bar.
        <div
          className={`fixed inset-x-0 bottom-[calc(64px+env(safe-area-inset-bottom))] z-40 flex items-center gap-3 border-t border-border bg-white px-4 py-3 transition-[transform,opacity] duration-200 ease-out min-[901px]:hidden ${visible ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}`}
        >
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-navy">{product.name}</p>
            <p className="text-sm font-bold text-navy">{money(price * quantity)}</p>
          </div>
          <button className="inline-flex h-12 flex-none items-center gap-2 rounded-full bg-blue px-5 text-sm font-semibold text-white disabled:bg-blue-tint disabled:text-blue" disabled={!canAdd} onClick={onAdd}>
            <ShoppingBag size={17} /> {label}
          </button>
        </div>
      )}
    </Presence>
  );
}
