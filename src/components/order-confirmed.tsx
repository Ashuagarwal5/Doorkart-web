"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, CircleCheck, MessageCircle, Package } from "lucide-react";
import { RECEIPT_KEY } from "./checkout";
import { api } from "./session";
import { useShopInfo } from "./shop-info";
import { money } from "@/lib/format";
import { whatsappLink } from "@/lib/shop";
import type { PublicOrder } from "@/lib/account-types";

/**
 * Order confirmation. Shows the receipt saved by checkout in this tab, or loads the order from the customer's
 * account (only their own orders are returned) when the page is opened again later.
 */
export function OrderConfirmed() {
  const number = useSearchParams().get("order") || "";
  const shop = useShopInfo();
  const [state, setState] = useState<{ order: PublicOrder | null; status: "loading" | "ready" | "missing" }>({ order: null, status: "loading" });

  useEffect(() => {
    let live = true;
    const timer = window.setTimeout(async () => {
      try {
        const saved = JSON.parse(sessionStorage.getItem(RECEIPT_KEY) || "null") as PublicOrder | null;
        if (saved?.orderNumber && saved.orderNumber === number) {
          if (live) setState({ order: saved, status: "ready" });
          return;
        }
      } catch {}
      if (!/^(DK|BN)-\d{8}-\d{4,}$/.test(number)) {
        if (live) setState({ order: null, status: "missing" });
        return;
      }
      try {
        const order = await api<PublicOrder>(`/api/account/orders/${number}`);
        if (live) setState({ order, status: "ready" });
      } catch {
        if (live) setState({ order: null, status: "missing" });
      }
    }, 0);
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [number]);

  if (state.status === "loading") return <div className="h-72 animate-pulse rounded-[14px] bg-surface-soft" aria-busy="true" />;
  if (!state.order)
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4 text-center">
        <Package size={48} className="text-blue/60" aria-hidden="true" />
        <h1 className="display text-3xl font-extrabold text-navy">We couldn’t find this order here.</h1>
        <p className="max-w-md text-[15px] text-text-muted">If you just placed it, it is safe: the shop has it. Sign in with the same email to see it, or contact the shop.</p>
        <Link href="/account" className="inline-flex h-11 items-center gap-2 rounded-full bg-blue px-6 text-sm font-semibold text-white">
          Your account <ArrowRight size={16} />
        </Link>
      </div>
    );

  const o = state.order;
  const placed = new Date(o.createdAt);
  return (
    <div className="mx-auto max-w-3xl">
      <div className="rounded-[14px] bg-blue-tint p-7 text-center max-[560px]:p-5">
        <CircleCheck size={48} className="mx-auto text-icon-mint" aria-hidden="true" />
        <h1 className="display mt-3 text-[clamp(1.75rem,3vw,2.25rem)] font-extrabold text-navy">Thank you! Your order is placed.</h1>
        <p className="mt-2 text-[15px] text-text">
          Order <strong className="text-navy">{o.orderNumber}</strong>
          {!Number.isNaN(placed.getTime()) && ` · ${placed.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" })}`}
        </p>
        <Link href={`/account/orders/${o.orderNumber}`} className="mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-blue px-6 text-sm font-semibold text-white hover:bg-blue-hover">
          Track this order <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>

      <section className="mt-6" aria-labelledby="next-title">
        <h2 id="next-title" className="font-heading text-lg font-bold text-navy">
          What happens next
        </h2>
        <ol className="mt-3 grid grid-cols-3 gap-4 max-[760px]:grid-cols-1 max-[760px]:gap-3">
          {[
            ["The shop confirms", "We check your order. Until then you can cancel it on the order page."],
            ["We pack and deliver", "You can follow each step on the order page."],
            ["You pay in cash", `Please keep ${money(o.grandTotalPaise)} ready when it arrives.`],
          ].map(([title, text], i) => (
            <li key={title} className="flex gap-3 rounded-[14px] border border-border p-4 text-sm">
              <span className="grid size-7 flex-none place-items-center rounded-full bg-blue-tint font-bold text-blue" aria-hidden="true">
                {i + 1}
              </span>
              <span>
                <strong className="block text-navy">{title}</strong>
                <span className="text-text-muted">{text}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      <div className="mt-6 grid grid-cols-[1.3fr_1fr] gap-5 max-[760px]:grid-cols-1">
        <section className="rounded-[14px] border border-border p-5" aria-labelledby="items-title">
          <h2 id="items-title" className="font-heading text-lg font-bold text-navy">
            Items
          </h2>
          <ul className="mt-3 divide-y divide-border text-sm">
            {o.items.map((i) => (
              <li key={i.id} className="flex justify-between gap-3 py-2.5">
                <span className="min-w-0">
                  <span className="block font-medium text-navy">{i.productName}</span>
                  <span className="text-text-muted">
                    {i.packLabel ? `${i.packLabel} · ` : ""}
                    {i.quantity} × {money(i.unitPricePaise)}
                  </span>
                </span>
                <strong className="text-navy">{money(i.lineTotalPaise)}</strong>
              </li>
            ))}
          </ul>
          <dl className="mt-3 grid gap-1.5 border-t border-border pt-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-text-muted">Subtotal</dt>
              <dd>{money(o.subtotalPaise)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-text-muted">Delivery</dt>
              <dd>{o.deliveryChargePaise === 0 ? "Free" : money(o.deliveryChargePaise)}</dd>
            </div>
            {o.discountPaise > 0 && (
              <div className="flex justify-between">
                <dt className="text-text-muted">{o.couponCode ? `Coupon ${o.couponCode}` : "Discount"}</dt>
                <dd>−{money(o.discountPaise)}</dd>
              </div>
            )}
            <div className="flex justify-between text-base">
              <dt className="font-semibold text-navy">Pay on delivery</dt>
              <dd className="font-heading font-extrabold text-navy">{money(o.grandTotalPaise)}</dd>
            </div>
          </dl>
        </section>
        <section className="rounded-[14px] border border-border p-5 text-sm" aria-labelledby="deliver-title">
          <h2 id="deliver-title" className="font-heading text-lg font-bold text-navy">
            Delivering to
          </h2>
          <p className="mt-2 font-semibold text-navy">{o.customerName}</p>
          <p className="text-text-muted">
            {[o.deliveryAddress.addressLine1, o.deliveryAddress.addressLine2, o.deliveryAddress.landmark, o.deliveryAddress.area, `${o.deliveryAddress.city} ${o.deliveryAddress.pincode}`]
              .filter(Boolean)
              .join(", ")}
          </p>
          <p className="text-text-muted">{o.customerPhone}</p>
          <p className="mt-4 text-text-muted">Payment: Cash on Delivery</p>
          <a
            href={whatsappLink(shop.whatsapp, `Hi DoorKart, about my order ${o.orderNumber}.`)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex items-center gap-2 font-semibold text-blue hover:underline"
          >
            <MessageCircle size={16} aria-hidden="true" /> Questions? WhatsApp the shop
          </a>
        </section>
      </div>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href="/shop" className="inline-flex h-11 items-center gap-2 rounded-full bg-orange px-6 text-sm font-semibold text-navy hover:bg-orange-hover">
          Continue shopping <ArrowRight size={16} />
        </Link>
        <Link href="/account" className="inline-flex h-11 items-center rounded-full border border-border px-6 text-sm font-semibold text-navy hover:border-navy">
          Your account
        </Link>
      </div>
    </div>
  );
}
