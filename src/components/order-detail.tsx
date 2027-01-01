"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, MessageCircle, PenLine, RefreshCw } from "lucide-react";
import { ApiError, api } from "./session";
import { useShopInfo } from "./shop-info";
import { BuyAgain } from "./buy-again";
import { DeliveryCodeCard } from "./delivery-code-card";
import { OpenBoxLabel, OpenBoxReminder } from "./open-box";
import { OrderProgress } from "./order-progress";
import { OrderReturns, type Aftercare } from "./order-returns";
import { isUnderway } from "@/lib/delivery-code";
import { loadUnoptimized, money } from "@/lib/format";
import { whatsappLink } from "@/lib/shop";
import { canCancel, formatDateTime, isOpenReplacement, orderLabel, orderTone, paymentLabel } from "@/lib/order-status";
import type { PublicOrder, ReplacementsView, ReturnsView } from "@/lib/account-types";

const card = "rounded-[14px] border border-border bg-white p-5";

export function OrderDetail({ orderNumber }: { orderNumber: string }) {
  const shop = useShopInfo();
  const [order, setOrder] = useState<PublicOrder | null>(null);
  const [aftercare, setAftercare] = useState<Aftercare | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Only the newest request may change the page: a slow older one must not bring back an earlier state.
  const newest = useRef(0);
  const load = useCallback(async () => {
    const mine = ++newest.current;
    try {
      const [o, returns, replacements] = await Promise.all([
        api<PublicOrder>(`/api/account/orders/${orderNumber}`),
        api<ReturnsView>(`/api/account/orders/${orderNumber}/returns`).catch(() => "failed" as const),
        // A backend from before replacements does not know the address: there are none then.
        api<ReplacementsView>(`/api/account/orders/${orderNumber}/replacements`).catch((e) => (e instanceof ApiError && e.code === "ROUTE_NOT_FOUND" ? null : ("failed" as const))),
      ]);
      if (mine !== newest.current) return;
      setOrder(o);
      setAftercare({ returns, replacements });
      setError("");
    } catch (e) {
      if (mine !== newest.current) return;
      setError(e instanceof Error ? e.message : "We couldn’t load this order.");
    }
  }, [orderNumber]);

  useEffect(() => {
    const timer = window.setTimeout(load, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  // The shop moves the order on while the customer is elsewhere: look again when they come back to this tab.
  const replacements = aftercare?.replacements;
  const watching = !!order && (isUnderway(order.orderStatus) || (!!replacements && replacements !== "failed" && replacements.cases.some(isOpenReplacement)));
  useEffect(() => {
    if (!watching) return;
    const onVisible = () => {
      if (document.visibilityState === "visible") void load();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [watching, load]);

  if (error && !order)
    return (
      <div role="alert" className="rounded-[14px] bg-[#fff3ef] p-5 text-sm text-[#8f2f21]">
        {error}{" "}
        <Link href="/account/orders" className="font-semibold underline">
          Back to your orders
        </Link>
      </div>
    );
  if (!order) return <div className="h-80 animate-pulse rounded-[14px] bg-surface-soft" aria-busy="true" aria-label="Loading order" />;

  // The Rs 0 order that brings a good item in place of a faulty one: nothing to pay, and its returns are asked for on the order first bought.
  const { replacementFor } = order;
  return (
    <div className="grid gap-5">
      <Link href="/account/orders" className="tap relative inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-blue hover:underline">
        <ArrowLeft size={15} /> All orders
      </Link>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="display text-[clamp(1.75rem,3vw,2.25rem)] font-extrabold text-navy">Order {order.orderNumber}</h1>
          <p className="mt-1 text-sm text-text-muted">
            {replacementFor ? `Replacement made on ${formatDateTime(order.createdAt)}` : `Placed ${formatDateTime(order.createdAt)} · ${paymentLabel(order.paymentStatus, order.orderStatus)} · Cash on Delivery`}
          </p>
        </div>
        <span className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ${orderTone(order.orderStatus)}`}>{orderLabel(order.orderStatus)}</span>
      </header>

      {notice && (
        <p role="status" className="rounded-[12px] bg-tint-mint p-3 text-sm text-text">
          {notice}
        </p>
      )}

      {order.usesDeliveryCode && <DeliveryCodeCard key={order.orderNumber} orderNumber={order.orderNumber} onOver={load} />}
      {replacementFor && <ReplacementNotice original={replacementFor} stopped={order.orderStatus === "CANCELLED"} />}
      <OpenBoxReminder order={order} />

      <section className={card} aria-labelledby="progress-title">
        <h2 id="progress-title" className="font-heading text-lg font-bold text-navy">
          Progress
        </h2>
        <OrderProgress order={order} />
        {!replacementFor && canCancel(order.orderStatus, order.paymentStatus) && (
          <CancelOrder
            orderNumber={order.orderNumber}
            onCancelled={(o) => {
              setOrder(o);
              setNotice("Your order is cancelled. Nothing is due.");
              void load();
            }}
          />
        )}
      </section>

      <div className="grid grid-cols-[1.4fr_1fr] items-start gap-5 max-[860px]:grid-cols-1">
        <section className={card} aria-labelledby="items-title">
          <h2 id="items-title" className="font-heading text-lg font-bold text-navy">
            Items
          </h2>
          <ul className="mt-3 divide-y divide-border">
            {order.items.map((i) => (
              <li key={i.id} className="flex gap-3 py-3">
                <span className="relative size-14 flex-none overflow-hidden rounded-[10px] bg-surface-soft">
                  {i.productImage && <Image src={i.productImage} alt="" fill sizes="56px" className="object-contain p-1 mix-blend-multiply" unoptimized={loadUnoptimized(i.productImage)} />}
                </span>
                <span className="min-w-0 flex-1 text-sm">
                  <span className="line-clamp-2 font-medium text-navy">{i.productName}</span>
                  <span className="text-text-muted">
                    {i.packLabel ? `${i.packLabel} · ` : ""}
                    {replacementFor ? `Quantity ${i.quantity}` : `${i.quantity} × ${money(i.unitPricePaise)}`}
                  </span>
                  {!replacementFor && i.isReturnable === false && <span className="block text-xs text-text-muted">Not returnable</span>}
                  {!replacementFor && i.isReturnable && i.returnWindowDays ? (
                    <span className="block text-xs text-text-muted">
                      Returnable within {i.returnWindowDays} {i.returnWindowDays === 1 ? "day" : "days"} of delivery
                    </span>
                  ) : null}
                  {i.openBox && <OpenBoxLabel />}
                  {!replacementFor && order.orderStatus === "DELIVERED" && (
                    <a href={`/products/${i.productId}/review`} className="mt-1 flex w-fit items-center gap-1 text-xs font-semibold text-blue hover:underline">
                      <PenLine size={12} aria-hidden="true" /> Review this product
                    </a>
                  )}
                </span>
                {!replacementFor && <strong className="text-sm text-navy">{money(i.lineTotalPaise)}</strong>}
              </li>
            ))}
          </ul>
          {!replacementFor && (
            <>
              <dl className="mt-2 grid gap-1.5 border-t border-border pt-3 text-sm">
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
              <div className="mt-4">
                <BuyAgain items={order.items} />
              </div>
            </>
          )}
        </section>

        <div className="grid gap-5">
          <section className={`${card} text-sm`} aria-labelledby="address-title">
            <h2 id="address-title" className="font-heading text-lg font-bold text-navy">
              Delivery address
            </h2>
            <p className="mt-2 font-semibold text-navy">{order.customerName}</p>
            <p className="text-text-muted">
              {[order.deliveryAddress.addressLine1, order.deliveryAddress.addressLine2, order.deliveryAddress.landmark, order.deliveryAddress.area, `${order.deliveryAddress.city} ${order.deliveryAddress.pincode}`]
                .filter(Boolean)
                .join(", ")}
            </p>
            <p className="text-text-muted">{order.customerPhone}</p>
            <a href={whatsappLink(shop.whatsapp, `Hi DoorKart, about my order ${order.orderNumber}.`)} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-2 font-semibold text-blue hover:underline">
              <MessageCircle size={16} aria-hidden="true" /> Questions? WhatsApp the shop
            </a>
          </section>
          {aftercare && !replacementFor && <OrderReturns data={aftercare} orderNumber={order.orderNumber} delivered={order.orderStatus === "DELIVERED"} onChange={load} />}
        </div>
      </div>
    </div>
  );
}

/** What this Rs 0 order is, and the way to the order where the replacement is followed. */
function ReplacementNotice({ original, stopped }: { original: string; stopped: boolean }) {
  return (
    <div className="flex items-start gap-3 rounded-[14px] bg-blue-tint p-4 text-sm text-navy">
      <RefreshCw size={20} className="mt-0.5 flex-none text-blue" aria-hidden="true" />
      <div>
        <p className="font-semibold">
          This {stopped ? "was meant to replace" : "replaces"} a faulty item from order {original}. There is nothing to pay.
        </p>
        <p className="mt-1">{stopped ? "See that order for what happens now." : "See that order for how it is going, or if something is wrong with this one."}</p>
        <Link href={`/account/orders/${original}`} className="tap relative mt-2 inline-flex font-semibold text-blue hover:underline">
          Open the original order
        </Link>
      </div>
    </div>
  );
}

function CancelOrder({ orderNumber, onCancelled }: { orderNumber: string; onCancelled: (o: PublicOrder) => void }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!confirming)
    return (
      <div className="mt-5 border-t border-border pt-4 text-sm">
        <p className="text-text-muted">You can cancel until the shop confirms the order.</p>
        <button type="button" onClick={() => setConfirming(true)} className="mt-2 inline-flex h-10 items-center rounded-full border border-border px-5 font-semibold text-[#8f2f21] hover:border-[#8f2f21]">
          Cancel order
        </button>
      </div>
    );
  return (
    <div className="mt-5 rounded-[12px] border border-[#efc6bb] bg-[#fff3ef] p-4 text-sm">
      <p className="font-semibold text-[#8f2f21]">Cancel order {orderNumber}?</p>
      <p className="mt-1 text-text">This can’t be undone. To get the items later, you’ll need to place a new order.</p>
      {error && <p role="alert" className="mt-2 text-[#8f2f21]">{error}</p>}
      <div className="mt-3 flex flex-wrap gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setError("");
            try {
              onCancelled(await api<PublicOrder>(`/api/account/orders/${orderNumber}/cancel`, "POST", {}));
              setConfirming(false);
            } catch (e) {
              setError(e instanceof Error ? e.message : "We couldn’t cancel this order.");
            } finally {
              setBusy(false);
            }
          }}
          className="inline-flex h-10 items-center rounded-full bg-[#8f2f21] px-5 font-semibold text-white"
        >
          {busy ? "Cancelling…" : "Yes, cancel it"}
        </button>
        <button type="button" onClick={() => setConfirming(false)} className="inline-flex h-10 items-center rounded-full border border-border bg-white px-5 font-semibold text-navy">
          Keep the order
        </button>
      </div>
    </div>
  );
}
