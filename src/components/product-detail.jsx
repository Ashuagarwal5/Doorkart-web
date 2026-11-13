"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Banknote, Check, ChevronLeft, ChevronRight, Maximize2, Minus, Plus, ShoppingBag, Truck, X, ZoomIn } from "lucide-react";
import { StoreImage } from "./product-card";
import { useCart } from "./store-provider";
import { discountPercent, money } from "@/lib/format";
import { button, buttonNavy, notice, qtyLarge } from "@/lib/ui";

const placeholder = (product) => [{ url: "/assets/product-placeholder.svg", altText: product.name, mediaType: "IMAGE" }];

function Lightbox({ media, index, onIndex, onClose, name }) {
  const ref = useRef(null);
  useEffect(() => {
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.querySelector("[data-autofocus]")?.focus();
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") onIndex((index + 1) % media.length);
      if (e.key === "ArrowLeft") onIndex((index - 1 + media.length) % media.length);
      if (e.key === "Tab") {
        const items = [...ref.current.querySelectorAll("button")];
        if (e.shiftKey && document.activeElement === items[0]) {
          e.preventDefault();
          items.at(-1).focus();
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
  return (
    <motion.div
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-label={`${name} images`}
      className="fixed inset-0 z-[95] flex flex-col bg-deep/95"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <div className="flex items-center justify-between px-5 py-4 text-white">
        <span className="text-sm">{index + 1} / {media.length}</span>
        <button data-autofocus onClick={onClose} aria-label="Close image viewer" className="grid size-11 place-items-center rounded-full hover:bg-white/15">
          <X size={24} />
        </button>
      </div>
      <div className="relative flex-1" onClick={onClose}>
        {item.mediaType !== "VIDEO" && (
          <StoreImage key={item.url} className="object-contain p-4" src={item.url} alt={item.altText || name} sizes="100vw" />
        )}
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
    </motion.div>
  );
}

function Gallery({ product, media }) {
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [lightbox, setLightbox] = useState(false);
  const [origin, setOrigin] = useState("50% 50%");
  const track = useRef(null);
  const current = media[active];

  const go = (i) => {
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
    <div className={media.length > 1 ? "grid grid-cols-[84px_1fr] gap-4 max-[760px]:block" : ""}>
      {media.length > 1 && (
        <div className="flex flex-col gap-3 max-[760px]:order-2 max-[760px]:mt-3 max-[760px]:flex-row max-[760px]:overflow-x-auto" role="group" aria-label="Product images">
          {media.map((image, i) => (
            <button
              key={`${image.url}-${i}`}
              onClick={() => go(i)}
              className={`relative aspect-square w-[84px] flex-none overflow-hidden rounded-xl bg-soft text-xs max-[760px]:w-16 ${active === i ? "ring-2 ring-navy ring-offset-2" : "opacity-70 hover:opacity-100"}`}
              aria-label={`Show ${image.mediaType === "VIDEO" ? "video" : "image"} ${i + 1} of ${media.length}`}
              aria-pressed={active === i}
            >
              {image.mediaType === "VIDEO" ? "Video" : <StoreImage className="object-cover" src={image.url} alt="" sizes="84px" />}
            </button>
          ))}
        </div>
      )}
      <div className="relative">
        {/* Desktop: hover zoom on the active image. Mobile: swipe through all images. */}
        <div
          ref={track}
          onScroll={onScroll}
          className="flex aspect-[4/5] snap-x snap-mandatory overflow-x-auto overflow-y-hidden rounded-3xl bg-soft [scrollbar-width:none] max-[760px]:aspect-[1/1.1] [&::-webkit-scrollbar]:hidden min-[761px]:overflow-hidden"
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
                  className={`object-cover transition-transform duration-300 ease-out ${i === active && zoom ? "scale-[1.9] min-[761px]:cursor-zoom-in" : ""}`}
                  style={i === active ? { transformOrigin: origin } : undefined}
                  src={image.url}
                  alt={image.altText || product.name}
                  preload={i === 0}
                  sizes="(max-width: 760px) 100vw, 50vw"
                />
              )}
            </div>
          ))}
        </div>
        {current.mediaType !== "VIDEO" && (
          <button
            type="button"
            onClick={() => setLightbox(true)}
            className="absolute top-4 right-4 grid size-11 place-items-center rounded-full bg-white text-navy shadow-soft hover:bg-orange"
            aria-label="Open fullscreen image viewer"
          >
            <Maximize2 size={18} />
          </button>
        )}
        <span className="pointer-events-none absolute bottom-4 left-4 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-xs font-medium text-navy max-[760px]:hidden">
          <ZoomIn size={14} /> Hover to zoom
        </span>
        {media.length > 1 && (
          <span className="absolute right-4 bottom-4 rounded-full bg-white/90 px-3 py-1.5 text-xs font-medium text-navy min-[761px]:hidden" aria-hidden="true">
            {active + 1} / {media.length}
          </span>
        )}
      </div>
      <AnimatePresence>
        {lightbox && <Lightbox media={media} index={active} onIndex={go} onClose={() => setLightbox(false)} name={product.name} />}
      </AnimatePresence>
    </div>
  );
}

function Accordion({ items }) {
  return (
    <div className="divide-y divide-line border-y border-line">
      {items.map((item, i) => (
        <details key={item.title} className="group" name="pdp-info" open={i === 0}>
          <summary className="flex list-none items-center justify-between gap-4 py-4 text-[15px] font-semibold text-navy [&::-webkit-details-marker]:hidden">
            {item.title}
            <Plus size={18} className="flex-none text-orange transition-transform duration-300 group-open:rotate-45" aria-hidden="true" />
          </summary>
          <div className="pb-5 text-[15px] leading-[1.85] whitespace-pre-line text-sub group-open:animate-fq-open">{item.body}</div>
        </details>
      ))}
    </div>
  );
}

export function ProductDetail({ product, demo }) {
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const { add, ready, lines } = useCart();
  const media = product.images.length ? product.images : placeholder(product);
  const inBag = lines.find((l) => l.product.id === product.id)?.quantity || 0;
  const available = Math.max(0, Math.min(999, product.availableQuantity) - inBag);
  const discount = discountPercent(product);
  const canAdd = ready && product.inStock && available >= quantity;
  const label = !product.inStock ? "Sold out" : available === 0 ? "Stock limit reached" : added ? "Added to bag" : "Add to bag";

  const submit = () => {
    add(product, quantity);
    setAdded(true);
    setQuantity(1);
    setTimeout(() => setAdded(false), 1800);
  };

  const info = [
    ...(product.description ? [{ title: "Description", body: product.description }] : []),
    { title: "Details", body: `Category: ${product.category.name}\nProduct reference: ${product.sku}` },
    { title: "Delivery & payment", body: "Cash on Delivery. Delivery availability and charges are confirmed for your area at checkout, before you place the order." },
  ];

  return (
    <>
      <div className="grid grid-cols-[1.15fr_1fr] items-start gap-16 max-[1050px]:gap-10 max-[900px]:grid-cols-1">
        <Gallery product={product} media={media} />

        <div className="min-[901px]:sticky min-[901px]:top-28">
          <Link href={`/categories/${product.category.slug}`} className="text-xs font-semibold tracking-[0.18em] text-orange-ink uppercase hover:underline">
            {product.category.name}
          </Link>
          <h1 className="display mt-3 text-[clamp(2.2rem,4vw,3.4rem)] text-navy">{product.name}</h1>
          <div className="mt-5 flex flex-wrap items-baseline gap-3">
            <span className="text-3xl font-semibold text-navy">{money(product.sellingPricePaise)}</span>
            {discount > 0 && (
              <>
                <del className="text-lg text-muted">{money(product.mrpPaise)}</del>
                <span className="rounded-full bg-orange-soft px-3 py-1 text-xs font-semibold text-orange-ink">
                  You save {money(product.mrpPaise - product.sellingPricePaise)} ({discount}%)
                </span>
              </>
            )}
          </div>
          <p className="mt-1 text-xs text-muted">Inclusive of applicable taxes as set by the store.</p>

          <p
            className={`mt-5 inline-flex items-center gap-2 text-sm font-medium ${product.inStock ? "text-[#1d6b3a]" : "text-muted"}`}
            role="status"
          >
            {product.inStock ? (
              <>
                <Check size={16} /> In stock{product.availableQuantity <= 5 ? ` · only ${product.availableQuantity} left` : ""}
              </>
            ) : (
              "Currently out of stock"
            )}
          </p>

          {demo && <p className={`${notice} mt-5`}>Sample product and price. You can try the bag; purchases aren’t available yet.</p>}

          <div className="mt-7 flex items-center gap-3 max-[900px]:flex-wrap">
            <div className={qtyLarge}>
              <button aria-label="Decrease quantity" disabled={quantity <= 1} onClick={() => setQuantity((n) => n - 1)}>
                <Minus size={16} />
              </button>
              <span aria-live="polite" aria-label={`Quantity ${quantity}`}>{quantity}</span>
              <button aria-label="Increase quantity" disabled={quantity >= available} onClick={() => setQuantity((n) => n + 1)}>
                <Plus size={16} />
              </button>
            </div>
            <button id="pdp-add" className={`${button} flex-1 max-[420px]:w-full`} disabled={!canAdd} onClick={submit} suppressHydrationWarning>
              {added ? <Check size={18} /> : <ShoppingBag size={18} />} {label}
            </button>
          </div>
          {inBag > 0 && (
            <Link className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-blue" href="/cart">
              {inBag} in your bag · View bag <ArrowRight size={16} />
            </Link>
          )}

          <ul className="mt-8 grid gap-3 rounded-2xl bg-mist p-5 text-sm text-navy">
            <li className="flex items-start gap-3"><Banknote size={19} className="mt-0.5 flex-none text-blue" /> Cash on Delivery, pay when it arrives.</li>
            <li className="flex items-start gap-3"><Truck size={19} className="mt-0.5 flex-none text-blue" /> Delivery area and charges are confirmed at checkout.</li>
          </ul>

          <div className="mt-8"><Accordion items={info} /></div>
        </div>
      </div>

      {/* Sticky add-to-bag bar on phones; hides itself while the main button is on screen. */}
      <StickyBar product={product} canAdd={canAdd} label={label} onAdd={submit} quantity={quantity} />
    </>
  );
}

function StickyBar({ product, canAdd, label, onAdd, quantity }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const target = document.getElementById("pdp-add");
    if (!target) return;
    const observer = new IntersectionObserver(([entry]) => setShow(!entry.isIntersecting && entry.boundingClientRect.top < 0));
    observer.observe(target);
    return () => observer.disconnect();
  }, []);
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-3 border-t border-line bg-white/95 px-4 py-3 shadow-[0_-10px_30px_#05285f14] backdrop-blur min-[901px]:hidden"
          initial={{ y: "100%" }}
          animate={{ y: 0 }}
          exit={{ y: "100%" }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-navy">{product.name}</p>
            <p className="text-sm text-sub">{money(product.sellingPricePaise * quantity)}</p>
          </div>
          <button className={`${buttonNavy} min-h-12 flex-none`} disabled={!canAdd} onClick={onAdd}>
            <ShoppingBag size={17} /> {label}
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
