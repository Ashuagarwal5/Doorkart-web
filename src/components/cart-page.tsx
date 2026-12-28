"use client";
import Link from "next/link";
import { ArrowRight, RefreshCw, ShoppingBag } from "lucide-react";
import { useCart } from "./store-provider";
import { useCartCheck } from "./cart-check";
import { CartLineRow } from "./cart-line";
import { DeliveryEstimate } from "./delivery-estimate";
import { BagIdeas } from "./recently-viewed";
import { money } from "@/lib/format";
import { minimumShortfalls, subtotal } from "@/lib/cart";

export function CartPage({ demo = false }: { demo?: boolean }) {
  const { lines, ready, storageError } = useCart();
  const { status, changes, check } = useCartCheck();
  if (!ready) return <div className="h-64 animate-pulse rounded-[14px] bg-surface-soft" role="status" aria-label="Opening your bag" />;
  if (!lines.length)
    return (
      <div className="flex min-h-[45vh] flex-col items-center justify-center gap-4 text-center">
        <ShoppingBag size={52} strokeWidth={1.1} className="text-blue/60" />
        <h1 className="display text-[clamp(1.75rem,3vw,2.5rem)] font-extrabold text-navy">Your bag is empty.</h1>
        <p className="text-[15px] text-text-muted">Let’s find something worth bringing home.</p>
        <Link href="/shop" className="inline-flex h-12 items-center gap-2 rounded-full bg-orange px-7 text-[15px] font-semibold text-navy hover:bg-orange-hover">
          Start shopping <ArrowRight size={17} />
        </Link>
        <div className="w-full text-left">
          <BagIdeas />
        </div>
      </div>
    );
  const items = lines.reduce((n, l) => n + l.quantity, 0);
  const blocked = Object.values(changes).includes("gone");
  const short = minimumShortfalls(lines);
  return (
    <>
      <h1 className="display text-[clamp(1.875rem,3.4vw,2.5rem)] font-extrabold text-navy">
        Your bag <span className="font-sans text-base font-medium text-text-muted">({items} {items === 1 ? "item" : "items"})</span>
      </h1>
      {demo && <p className="mt-4 rounded-[12px] border border-orange/30 bg-orange-tint px-4 py-3 text-sm">This bag contains sample products. Checkout opens when the live store is connected.</p>}
      {storageError && <p className="mt-4 rounded-[12px] bg-[#fff3ef] px-4 py-3 text-sm text-[#8f2f21]">Your browser couldn’t save this bag. It may be lost when you leave this page.</p>}
      <div className="mt-6 grid grid-cols-[1.6fr_1fr] items-start gap-8 max-[900px]:grid-cols-1">
        <section aria-label="Items in your bag">
          <p className="mb-2 flex items-center gap-2 text-sm text-text-muted" role="status">
            {status === "checking" ? (
              <>
                <RefreshCw size={14} className="animate-spin" aria-hidden="true" /> Checking current prices and stock…
              </>
            ) : status === "error" ? (
              <>
                We couldn’t check current prices just now.{" "}
                <button type="button" onClick={() => check()} className="font-semibold text-blue hover:underline">
                  Try again
                </button>
              </>
            ) : status === "done" ? (
              "Prices and stock checked just now."
            ) : null}
          </p>
          <ul className="divide-y divide-border border-y border-border">
            {lines.map((line) => (
              <li key={line.key}>
                <CartLineRow line={line} change={changes[line.key] ?? null} />
              </li>
            ))}
          </ul>
        </section>
        <aside className="sticky top-36 rounded-[14px] border border-border p-5 max-[900px]:static" aria-label="Order summary">
          <h2 className="font-heading text-lg font-bold text-navy">Summary</h2>
          <div className="mt-3 flex justify-between text-sm">
            <span className="text-text-muted">Subtotal</span>
            <strong className="text-navy">{money(subtotal(lines))}</strong>
          </div>
          <div className="mt-2">
            <DeliveryEstimate lines={lines} showTotal />
          </div>
          {short.length > 0 && (
            <p className="mt-4 rounded-[12px] bg-orange-tint p-3 text-sm text-text">
              {short.map((s) => `${s.name}: minimum ${s.minimum}, you have ${s.pieces}.`).join(" ")}
            </p>
          )}
          {blocked && <p className="mt-4 rounded-[12px] bg-orange-tint p-3 text-sm">Remove items that are no longer available to continue.</p>}
          {blocked || short.length > 0 ? (
            <span className="mt-5 inline-flex h-12 w-full items-center justify-center rounded-full bg-surface-soft text-[15px] font-semibold text-text-muted" aria-disabled="true">
              Checkout
            </span>
          ) : (
            <Link href="/checkout" className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-orange text-[15px] font-semibold text-navy hover:bg-orange-hover">
              Checkout <ArrowRight size={17} />
            </Link>
          )}
          <p className="mt-3 text-center text-xs text-text-muted">Cash on Delivery only. Final prices and charges are confirmed when you place the order.</p>
          <Link href="/shop" className="mt-1 flex min-h-11 items-center justify-center text-sm font-semibold text-blue hover:underline">
            Keep shopping
          </Link>
        </aside>
      </div>
      <BagIdeas />
    </>
  );
}
