"use client";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, ShoppingBag, X } from "lucide-react";
import { useCart } from "./store-provider";
import { CartLineRow } from "./cart-line";
import { money } from "@/lib/format";
import { subtotal } from "@/lib/cart";

const FOCUSABLE = 'a[href],button:not(:disabled),input,select,[tabindex]:not([tabindex="-1"])';

// Right-hand bag drawer. Opens whenever something is added to the bag.
export function CartDrawer() {
  const { lines, drawerOpen, closeCart, lastAdded } = useCart();
  const panel = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!drawerOpen) return;
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const frame = requestAnimationFrame(() => panel.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus());
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeCart();
      if (e.key !== "Tab" || !panel.current) return;
      const items = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
      if (!items.length) return;
      if (e.shiftKey && document.activeElement === items[0]) {
        e.preventDefault();
        items.at(-1)?.focus();
      } else if (!e.shiftKey && document.activeElement === items.at(-1)) {
        e.preventDefault();
        items[0].focus();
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

  const items = lines.reduce((n, l) => n + l.quantity, 0);

  return (
    <AnimatePresence>
      {drawerOpen && (
        <>
          <motion.div className="fixed inset-0 z-[80] bg-navy/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={closeCart} aria-hidden="true" />
          <motion.aside
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label="Shopping bag"
            className="fixed inset-y-0 right-0 z-[90] flex w-[min(440px,100vw)] flex-col bg-white shadow-lift"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "tween", duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          >
            <header className="flex items-center justify-between border-b border-border px-5 py-4">
              <h2 className="font-heading text-xl font-bold text-navy">
                Your bag
                {items > 0 && <span className="ml-2 font-sans text-sm font-medium text-text-muted">{items} {items === 1 ? "item" : "items"}</span>}
              </h2>
              <button type="button" data-autofocus className="grid size-10 place-items-center rounded-full text-navy hover:bg-surface-soft" aria-label="Close bag" onClick={closeCart}>
                <X size={22} />
              </button>
            </header>

            {lines.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
                <ShoppingBag size={44} strokeWidth={1.2} className="text-blue/60" />
                <p className="font-heading text-xl font-bold text-navy">Your bag is empty.</p>
                <Link href="/shop" onClick={closeCart} className="inline-flex h-11 items-center gap-2 rounded-full bg-orange px-6 text-sm font-semibold text-navy hover:bg-orange-hover">
                  Start shopping <ArrowRight size={16} />
                </Link>
              </div>
            ) : (
              <>
                <ul className="flex-1 divide-y divide-border overflow-y-auto px-5">
                  {lines.map((line) => (
                    <li key={line.key} className={lastAdded === line.key ? "bg-[linear-gradient(90deg,#eaf1fd,transparent)]" : ""}>
                      <CartLineRow line={line} onNavigate={closeCart} compact />
                    </li>
                  ))}
                </ul>
                <footer className="border-t border-border bg-surface-soft px-5 py-4">
                  <div className="flex items-baseline justify-between text-navy">
                    <span className="text-sm font-semibold">Subtotal</span>
                    <strong className="font-heading text-xl">{money(subtotal(lines))}</strong>
                  </div>
                  <p className="mt-1 mb-4 text-xs leading-[1.6] text-text-muted">Delivery charge depends on your area and is shown at checkout. Pay with Cash on Delivery.</p>
                  <Link href="/checkout" onClick={closeCart} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-orange text-[15px] font-semibold text-navy hover:bg-orange-hover">
                    Checkout <ArrowRight size={17} />
                  </Link>
                  <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                    <Link href="/cart" onClick={closeCart} className="inline-flex h-10 items-center justify-center rounded-full border border-border bg-white text-[13px] font-semibold text-navy hover:border-navy">
                      View bag
                    </Link>
                    <button type="button" onClick={closeCart} className="inline-flex h-10 items-center justify-center rounded-full border border-border bg-white text-[13px] font-semibold text-navy hover:border-navy">
                      Keep shopping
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
