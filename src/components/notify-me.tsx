"use client";
// Sold-out products: "Notify me when it's back". One tap for a signed-in customer; others sign in first and the request
// is finished when they return. A shop that can't send these messages (an older backend, or switched off) keeps WhatsApp.
import { Bell, BellRing, MessageCircle } from "lucide-react";
import { useShopInfo } from "./shop-info";
import { useStockAlert } from "./stock-alerts-store";
import { whatsappLink } from "@/lib/shop";
import type { Product } from "@/lib/types";

const useWhatsapp = (product: Product) => whatsappLink(useShopInfo().whatsapp, `Hi DoorKart, please tell me when "${product.name}" is back in stock.`);

/** The full-width button of a product card. */
export function NotifyCardButton({ product }: { product: Product }) {
  const { available, waiting, busy, toggle } = useStockAlert(product);
  const whatsapp = useWhatsapp(product);
  const look = "inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full border text-[13px] font-semibold transition-colors";
  if (!available)
    return (
      <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={`${look} border-border bg-white text-navy hover:border-navy`} aria-label={`Sold out. Ask on WhatsApp to be told when ${product.name} is back`}>
        <Bell size={15} aria-hidden="true" /> Sold out · notify me
      </a>
    );
  return (
    <button
      type="button"
      suppressHydrationWarning
      onClick={toggle}
      disabled={busy}
      aria-pressed={waiting}
      aria-label={`Tell me when ${product.name} is back`}
      className={`${look} ${waiting ? "border-transparent bg-blue-tint text-blue" : "border-border bg-white text-navy enabled:hover:border-navy"}`}
    >
      {waiting ? <BellRing size={15} aria-hidden="true" /> : <Bell size={15} aria-hidden="true" />}
      {waiting ? "We’ll tell you" : "Notify me"}
    </button>
  );
}

/** The product page's main button, with what happens next in plain words. `children` sits beside it (the heart). */
export function NotifyPanel({ product, children }: { product: Product; children: React.ReactNode }) {
  const { available, waiting, busy, list, toggle } = useStockAlert(product);
  const whatsapp = useWhatsapp(product);
  const look = "inline-flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-full px-4 text-[15px] font-semibold transition-colors";
  if (!available)
    return (
      <div className="mt-5 flex gap-3">
        <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={`${look} bg-navy text-white hover:bg-blue`}>
          <Bell size={17} aria-hidden="true" /> Notify me on WhatsApp
        </a>
        {children}
      </div>
    );
  return (
    <div className="mt-5">
      <div className="flex gap-3">
        <button
          type="button"
          suppressHydrationWarning
          onClick={toggle}
          disabled={busy}
          aria-pressed={waiting}
          className={`${look} ${waiting ? "bg-blue-tint text-blue" : "bg-navy text-white enabled:hover:bg-blue"}`}
        >
          {waiting ? <BellRing size={17} aria-hidden="true" /> : <Bell size={17} aria-hidden="true" />}
          {waiting ? "We’ll tell you when it’s back" : "Notify me when it’s back"}
        </button>
        {children}
      </div>
      <p className="mt-3 text-sm text-text-muted">
        {waiting
          ? `${list?.byEmail ? "You’ll get one email and a message in your notifications." : "You’ll get a message in your notifications."} We can’t reserve it for you. Tap again to stop.`
          : "We’ll tell you once, when it can be ordered again."}
      </p>
      <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-blue hover:underline">
        <MessageCircle size={15} aria-hidden="true" /> Ask the shop on WhatsApp
      </a>
    </div>
  );
}
