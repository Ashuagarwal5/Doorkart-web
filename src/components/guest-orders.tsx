"use client";
// Tracking for orders placed on this website without an account (before sign-in was required). The backend shows one
// only with the order number and the tracking code given at the time; the code goes in a request header, never the URL.
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronRight, MessageCircle, Package } from "lucide-react";
import { useShopInfo } from "./shop-info";
import { OpenBoxLabel, OpenBoxReminder } from "./open-box";
import { OrderProgress } from "./order-progress";
import { readTracked } from "@/lib/order-storage";
import { ClientError, storeRequest } from "@/lib/client-api";
import { money } from "@/lib/format";
import { formatDateTime, orderLabel, orderTone, paymentLabel } from "@/lib/order-status";
import { whatsappLink } from "@/lib/shop";
import { buttonBlue, formInput } from "@/lib/ui";
import type { PublicOrder } from "@/lib/account-types";

const card = "rounded-[14px] border border-border bg-white p-5";
const cardTitle = "font-heading text-lg font-bold text-navy";

type Tracked = { orderNumber: string; trackingToken: string };

export function GuestOrders() {
  const shop = useShopInfo();
  const [saved, setSaved] = useState<Tracked[]>([]);
  const [order, setOrder] = useState<PublicOrder | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setSaved(readTracked()), 0);
    return () => window.clearTimeout(timer);
  }, []);

  // On phones the message would open behind the tab bar.
  const alert = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (error) alert.current?.scrollIntoView({ block: "center" });
  }, [error]);

  async function lookup(orderNumber: string, code: string) {
    if (busy) return;
    setBusy(true);
    setError("");
    setOrder(null);
    try {
      setOrder(await storeRequest(`/orders/${encodeURIComponent(orderNumber.trim().toUpperCase())}`, { headers: { "x-tracking-token": code.trim() } }));
    } catch (e) {
      // The same answer for a wrong number and a wrong code, in the words this page uses.
      if (e instanceof ClientError && [400, 401, 403, 404].includes(e.status)) setError("We couldn’t find an order with that number and tracking code. Please check both, or ask us on WhatsApp.");
      else setError(e instanceof Error ? e.message : "We couldn’t load this order.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid grid-cols-[1fr_1.4fr] items-start gap-5 max-[860px]:grid-cols-1">
      <div className="grid gap-5">
        {saved.length > 0 && (
          <section className={card} aria-labelledby="saved-title">
            <h2 id="saved-title" className={cardTitle}>
              Orders from this device
            </h2>
            <ul className="mt-3 grid gap-2">
              {saved.map((t) => (
                <li key={t.orderNumber}>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => lookup(t.orderNumber, t.trackingToken)}
                    className="flex min-h-12 w-full items-center gap-3 rounded-[12px] border border-border px-4 text-left text-sm font-semibold text-navy enabled:hover:border-navy"
                  >
                    <Package size={18} className="flex-none text-blue" aria-hidden="true" />
                    <span className="min-w-0 flex-1 truncate">{t.orderNumber}</span>
                    <ChevronRight size={16} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
        <form
          className={card}
          onSubmit={(e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            void lookup(String(form.get("number")), String(form.get("code")));
          }}
        >
          <h2 className={cardTitle}>Ordered without an account?</h2>
          <p className="mt-1 text-sm text-text-muted">Enter the order number and tracking code you were given when you ordered.</p>
          <label className="mt-4 block text-sm font-semibold text-navy">
            Order number
            <input
              className={formInput}
              name="number"
              placeholder="DK-20261016-0001"
              title="For example DK-20261016-0001"
              required
              pattern="\s*([Dd][Kk]|[Bb][Nn])-[0-9]{8}-[0-9]{4,}\s*"
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              maxLength={40}
            />
          </label>
          <label className="mt-4 block text-sm font-semibold text-navy">
            Tracking code
            <input className={formInput} name="code" required maxLength={200} autoCapitalize="none" autoComplete="off" spellCheck={false} />
          </label>
          {error && (
            <p ref={alert} role="alert" className="mt-4 rounded-[12px] bg-[#fff3ef] p-3 text-sm text-[#8f2f21]">
              {error}
            </p>
          )}
          <button type="submit" className={`${buttonBlue} mt-5 w-full`} disabled={busy}>
            {busy ? "Finding your order…" : "Track order"} <ArrowRight size={16} aria-hidden="true" />
          </button>
          <a
            href={whatsappLink(shop.whatsapp, "Hi DoorKart, I want to know about my order.")}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 flex min-h-11 items-center justify-center gap-2 text-sm font-semibold text-blue hover:underline"
          >
            <MessageCircle size={16} aria-hidden="true" /> No code? Ask us on WhatsApp
          </a>
        </form>
      </div>

      <div>
        {busy ? (
          <div className="h-64 animate-pulse rounded-[14px] bg-surface-soft" aria-busy="true" aria-label="Finding your order" />
        ) : order ? (
          <GuestOrder order={order} />
        ) : (
          <div className="flex flex-col items-center gap-3 rounded-[14px] bg-surface-soft px-5 py-12 text-center max-[860px]:hidden">
            <Package size={40} className="text-blue/60" aria-hidden="true" />
            <p className="max-w-xs text-sm text-text-muted">Your order and its progress show here.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function GuestOrder({ order }: { order: PublicOrder }) {
  const title = useRef<HTMLHeadingElement>(null);
  // On phones the order opens below the form: go to it (this also announces it to screen readers).
  useEffect(() => title.current?.focus(), []);
  const a = order.deliveryAddress;
  const pay = paymentLabel(order.paymentStatus, order.orderStatus);
  return (
    <article className={card} aria-labelledby="guest-order-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="guest-order-title" ref={title} tabIndex={-1} className={`${cardTitle} outline-none`}>
            Order {order.orderNumber}
          </h2>
          <p className="mt-0.5 text-sm text-text-muted">{[order.createdAt && `Placed ${formatDateTime(order.createdAt)}`, pay].filter(Boolean).join(" · ")}</p>
        </div>
        <span className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ${orderTone(order.orderStatus)}`}>{orderLabel(order.orderStatus)}</span>
      </div>
      {/* The code itself is only for the signed-in account: anyone with the tracking code could open this page. */}
      {order.usesDeliveryCode && (
        <p className="mt-4 rounded-[12px] bg-blue-tint p-4 text-sm text-navy">
          <strong className="block">Your delivery code</strong>
          Sign in to the account used for this order to see its code. The code is also emailed to you.{" "}
          <Link href={`/signin?next=${encodeURIComponent(`/account/orders/${order.orderNumber}`)}`} className="font-semibold text-blue underline">
            Sign in
          </Link>
        </p>
      )}
      <div className="mt-4 empty:hidden">
        <OpenBoxReminder order={order} />
      </div>
      <OrderProgress order={order} />
      <ul className="mt-4 divide-y divide-border border-t border-border">
        {order.items.map((i, n) => (
          <li key={i.id || `${i.productId}-${n}`} className="flex justify-between gap-4 py-3 text-sm">
            <span className="min-w-0 text-navy">
              {i.productName} × {i.quantity}
              {i.openBox && <OpenBoxLabel />}
            </span>
            <strong className="flex-none text-navy">{money(i.lineTotalPaise)}</strong>
          </li>
        ))}
      </ul>
      <dl className="grid gap-1.5 border-t border-border pt-3 text-sm">
        <div className="flex justify-between">
          <dt className="text-text-muted">Subtotal</dt>
          <dd>{money(order.subtotalPaise)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-text-muted">Delivery</dt>
          <dd>{order.deliveryChargePaise === 0 ? "Free" : money(order.deliveryChargePaise)}</dd>
        </div>
        {order.discountPaise > 0 && (
          <div className="flex justify-between">
            <dt className="text-text-muted">{order.couponCode ? `Coupon ${order.couponCode}` : "Discount"}</dt>
            <dd>−{money(order.discountPaise)}</dd>
          </div>
        )}
        <div className="flex justify-between text-base">
          <dt className="font-semibold text-navy">Total</dt>
          <dd className="font-heading font-extrabold text-navy">{money(order.grandTotalPaise)}</dd>
        </div>
      </dl>
      <p className="mt-4 border-t border-border pt-4 text-sm text-text-muted">
        <strong className="block text-navy">Delivery to {order.customerName}</strong>
        {[a.addressLine1, a.addressLine2, a.landmark, a.area, `${a.city} ${a.pincode}`].filter(Boolean).join(", ")}
      </p>
    </article>
  );
}
