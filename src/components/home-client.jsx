"use client";
// The only interactive pieces of the home page. Everything else lives in src/app/page.jsx.
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUpRight, Check, ChevronLeft, ChevronRight, ShoppingBag } from "lucide-react";
import { StoreImage } from "./product-card";
import { useCart } from "./store-provider";
import { money, productImage } from "@/lib/format";
import { pillGhost, pillPrimary } from "@/lib/ui";

// Pointer-follow spotlight for any [data-spotlight] element (sets --mx/--my). Fine pointers only.
export function HomeEffects() {
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const move = (e) => {
      const el = e.target.closest?.("[data-spotlight]");
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${e.clientX - r.left}px`);
      el.style.setProperty("--my", `${e.clientY - r.top}px`);
    };
    document.addEventListener("pointermove", move, { passive: true });
    return () => document.removeEventListener("pointermove", move);
  }, []);
  return <div className="scroll-progress" aria-hidden="true" />;
}

// Horizontal scroller with previous / next buttons.
export function Carousel({ children, label }) {
  const track = useRef(null);
  const [edge, setEdge] = useState({ start: true, end: true });
  const measure = useCallback(() => {
    const el = track.current;
    if (el) {
      setEdge({
        start: el.scrollLeft < 8,
        end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 8,
      });
    }
  }, []);
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const frame = requestAnimationFrame(measure);
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [measure]);
  const scroll = (dir) => {
    const el = track.current;
    if (!el) return;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: smooth ? "smooth" : "auto" });
  };
  const navButton =
    "grid size-[46px] place-items-center rounded-full border-[1.5px] border-[#d5dce7] bg-white text-navy transition duration-200 ease-soft not-disabled:hover:scale-[1.06] not-disabled:hover:bg-navy not-disabled:hover:text-white";
  return (
    <div className="relative">
      <div
        className="flex snap-x snap-mandatory gap-[22px] overflow-x-auto overscroll-x-contain px-1 pt-1.5 pb-[22px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        ref={track}
        onScroll={measure}
        role="region"
        aria-label={label}
        tabIndex={0}
      >
        {children}
      </div>
      {!(edge.start && edge.end) && (
        <div className="flex justify-end gap-2.5">
          <button
            type="button"
            className={navButton}
            aria-label={`Previous in ${label}`}
            disabled={edge.start}
            onClick={() => scroll(-1)}
          >
            <ChevronLeft size={20} />
          </button>
          <button
            type="button"
            className={navButton}
            aria-label={`Next in ${label}`}
            disabled={edge.end}
            onClick={() => scroll(1)}
          >
            <ChevronRight size={20} />
          </button>
        </div>
      )}
    </div>
  );
}

// Best Sellers on desktop: the section sticks under the header while vertical scrolling moves the
// cards sideways. Once the last card is reached the page scrolls on normally (and the reverse going up).
// Mobile / reduced-motion visitors get the normal swipe Carousel instead.
const PIN_TOP = 88; // px kept free for the sticky site header

export function PinnedCarousel({ head, children, label }) {
  const [pinned, setPinned] = useState(false);
  const outer = useRef(null);
  const inner = useRef(null);
  const view = useRef(null);
  const track = useRef(null);

  useEffect(() => {
    const query = window.matchMedia("(min-width: 861px) and (prefers-reduced-motion: no-preference)");
    const update = () => setPinned(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!pinned) return;
    let distance = 0;
    let frame = 0;
    const place = () => {
      const rect = outer.current.getBoundingClientRect();
      const progress = distance > 0 ? Math.min(1, Math.max(0, (PIN_TOP - rect.top) / distance)) : 0;
      track.current.style.transform = `translate3d(${-progress * distance}px,0,0)`;
    };
    const measure = () => {
      distance = Math.max(0, track.current.scrollWidth - view.current.clientWidth);
      outer.current.style.height = `${inner.current.offsetHeight + distance}px`;
      place();
    };
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(place);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(view.current);
    observer.observe(track.current);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, [pinned]);

  if (!pinned) {
    return (
      <>
        {head}
        <Carousel label={label}>{children}</Carousel>
      </>
    );
  }
  return (
    <div ref={outer}>
      <div ref={inner} className="sticky" style={{ top: PIN_TOP }}>
        {head}
        <div ref={view} className="overflow-hidden" role="region" aria-label={label}>
          <div ref={track} className="flex w-full gap-[22px] px-1 pt-1.5 pb-[22px] will-change-transform">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

// Spotlight layout used when the catalogue only has one product to show.
export function FeaturedProduct({ product }) {
  const { add, ready, lines } = useCart();
  const [added, setAdded] = useState(false);
  const quantity = lines.find((l) => l.product.id === product.id)?.quantity || 0;
  const full = quantity >= Math.min(999, product.availableQuantity);
  const discount =
    product.mrpPaise > product.sellingPricePaise
      ? Math.round((1 - product.sellingPricePaise / product.mrpPaise) * 100)
      : 0;
  return (
    <article className="group grid grid-cols-2 items-center gap-10 rounded-[36px] border-[1.5px] border-[#e6eaf0] bg-white p-[18px] shadow-soft max-[860px]:grid-cols-1 max-[860px]:gap-3.5">
      <Link
        className="relative aspect-[1.15] overflow-hidden rounded-[26px] bg-[linear-gradient(135deg,#fff4ec,#eaf1fc)]"
        href={`/products/${product.slug}`}
        aria-label={`View ${product.name}`}
      >
        <StoreImage
          className="object-contain p-[18px] transition-transform duration-700 ease-soft group-hover:scale-[1.06] group-hover:-rotate-[1.5deg]"
          src={productImage(product)}
          alt={product.images[0]?.altText || product.name}
          sizes="(max-width: 760px) 90vw, 40vw"
        />
        {discount > 0 && product.inStock && (
          <span className="absolute top-4 left-4 rounded-full bg-orange px-3.5 py-1.5 text-[13px] font-extrabold text-white">
            {discount}% off
          </span>
        )}
      </Link>
      <div className="py-2 pr-5 max-[860px]:px-2.5 max-[860px]:pt-1 max-[860px]:pb-3">
        <span className="text-[12.5px] font-extrabold tracking-[1.3px] text-[#6b7a93] uppercase">
          {product.category.name}
        </span>
        <h3 className="mt-2 mb-3 text-[length:clamp(26px,3vw,38px)] leading-[1.1] tracking-[-0.03em]">
          <Link href={`/products/${product.slug}`}>{product.name}</Link>
        </h3>
        {product.description && (
          <p className="line-clamp-3 leading-[1.7] text-sub">{product.description}</p>
        )}
        <div className="mt-4 mb-[22px] flex items-baseline gap-3 text-[32px] font-extrabold text-navy">
          {money(product.sellingPricePaise)}
          {discount > 0 && (
            <del className="text-lg font-medium text-[#8b97ab]">{money(product.mrpPaise)}</del>
          )}
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            suppressHydrationWarning
            className={`${pillPrimary} disabled:opacity-55 max-[860px]:flex-[1_1_100%]`}
            disabled={!ready || !product.inStock || full}
            onClick={() => {
              add(product);
              setAdded(true);
              setTimeout(() => setAdded(false), 1500);
            }}
          >
            {added ? <Check size={19} /> : <ShoppingBag size={19} />}
            {!product.inStock ? "Sold out" : full ? "Stock limit reached" : added ? "Added" : "Add to bag"}
          </button>
          <Link
            className={`${pillGhost} max-[860px]:flex-[1_1_100%]`}
            href={`/products/${product.slug}`}
          >
            View details <ArrowUpRight size={18} />
          </Link>
        </div>
      </div>
    </article>
  );
}
