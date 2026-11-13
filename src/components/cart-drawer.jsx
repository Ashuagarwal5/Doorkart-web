"use client";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useCart } from "./store-provider";
import { StoreImage } from "./product-card";
import { money, productImage } from "@/lib/format";
import { button, buttonOutline, qtySmall } from "@/lib/ui";

const FOCUSABLE = 'a[href],button:not(:disabled),input,select,[tabindex]:not([tabindex="-1"])';

// Right-hand cart drawer. Opens whenever something is added to the bag.
export function CartDrawer() {
  const { lines, drawerOpen, closeCart, update, remove, lastAdded } = useCart();
  const panel = useRef(null);
  const subtotal = lines.reduce((n, l) => n + l.quantity * l.product.sellingPricePaise, 0);

  useEffect(() => {
    if (!drawerOpen) return;
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const frame = requestAnimationFrame(() => panel.current?.querySelector("[data-autofocus]")?.focus());
    const onKey = (e) => {
      if (e.key === "Escape") closeCart();
      if (e.key !== "Tab" || !panel.current) return;
      const items = [...panel.current.querySelectorAll(FOCUSABLE)];
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, [drawerOpen, closeCart]);

  return (
    <AnimatePresence>
      {drawerOpen && (
        <>
          <motion.div
            className="fixed inset-0 z-[80] bg-deep/50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeCart}
            aria-hidden="true"
          />
          <motion.aside
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label="Shopping bag"
            className="fixed inset-y-0 right-0 z-[90] flex w-[min(440px,100vw)] flex-col bg-white shadow-[-20px_0_60px_#05285f2e]"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "tween", duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <header className="flex items-center justify-between border-b border-line px-6 py-5">
              <h2 className="display text-3xl text-navy">
                Your bag
                {lines.length > 0 && (
                  <span className="ml-2 font-sans text-sm font-medium text-muted">
                    {lines.reduce((n, l) => n + l.quantity, 0)} items
                  </span>
                )}
              </h2>
              <button
                type="button"
                data-autofocus
                className="grid size-11 place-items-center rounded-full text-navy hover:bg-mist"
                aria-label="Close bag"
                onClick={closeCart}
              >
                <X size={22} />
              </button>
            </header>

            {lines.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
                <ShoppingBag size={44} strokeWidth={1.2} className="text-blue/60" />
                <p className="display text-3xl text-navy">Your bag is empty.</p>
                <p className="text-sm leading-[1.7] text-sub">Let’s find something worth bringing home.</p>
                <Link href="/shop" onClick={closeCart} className={button}>
                  Explore the collection <ArrowRight size={17} />
                </Link>
              </div>
            ) : (
              <>
                <ul className="flex-1 overflow-y-auto px-6">
                  <AnimatePresence initial={false}>
                    {lines.map(({ product, quantity }) => (
                      <motion.li
                        key={product.id}
                        layout
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.25 }}
                        className={`flex gap-4 overflow-hidden border-b border-line py-5 ${
                          lastAdded === product.id ? "bg-[linear-gradient(90deg,#fff1e0,transparent)]" : ""
                        }`}
                      >
                        <Link
                          href={`/products/${product.slug}`}
                          onClick={closeCart}
                          className="relative size-24 flex-none overflow-hidden rounded-xl bg-soft"
                        >
                          <StoreImage className="object-cover" src={productImage(product)} alt={product.name} sizes="96px" />
                        </Link>
                        <div className="flex min-w-0 flex-1 flex-col">
                          <Link
                            href={`/products/${product.slug}`}
                            onClick={closeCart}
                            className="line-clamp-2 text-sm leading-snug font-semibold text-navy"
                          >
                            {product.name}
                          </Link>
                          <span className="mt-1 text-xs text-muted">{money(product.sellingPricePaise)} each</span>
                          <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                            <div className={qtySmall}>
                              <button
                                aria-label={`Decrease ${product.name} quantity`}
                                disabled={quantity <= 1}
                                onClick={() => update(product.id, quantity - 1)}
                              >
                                <Minus size={14} />
                              </button>
                              <span aria-live="polite">{quantity}</span>
                              <button
                                aria-label={`Increase ${product.name} quantity`}
                                disabled={quantity >= Math.min(999, product.availableQuantity)}
                                onClick={() => update(product.id, quantity + 1)}
                              >
                                <Plus size={14} />
                              </button>
                            </div>
                            <strong className="text-sm text-navy">{money(product.sellingPricePaise * quantity)}</strong>
                          </div>
                        </div>
                        <button
                          type="button"
                          className="-mr-2 grid size-10 flex-none place-items-center self-start rounded-full text-muted hover:bg-mist hover:text-navy"
                          aria-label={`Remove ${product.name}`}
                          onClick={() => remove(product.id)}
                        >
                          <Trash2 size={17} />
                        </button>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
                <footer className="border-t border-line bg-ivory px-6 py-5">
                  <div className="flex items-baseline justify-between text-navy">
                    <span className="text-sm font-semibold">Subtotal</span>
                    <strong className="text-xl">{money(subtotal)}</strong>
                  </div>
                  <p className="mt-1 mb-4 text-xs leading-[1.7] text-muted">
                    Delivery charges are shown at checkout. Pay with Cash on Delivery.
                  </p>
                  <Link href="/checkout" onClick={closeCart} className={`${button} w-full`}>
                    Proceed to checkout <ArrowRight size={17} />
                  </Link>
                  <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                    <Link href="/cart" onClick={closeCart} className={`${buttonOutline} min-h-11 text-[13px]`}>
                      View full bag
                    </Link>
                    <button type="button" onClick={closeCart} className={`${buttonOutline} min-h-11 text-[13px]`}>
                      Continue shopping
                    </button>
                  </div>
                </footer>
              </>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
