"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, MessageCircle, PenLine, RotateCcw, Undo2 } from "lucide-react";
import { api } from "./session";
import { useShopInfo } from "./shop-info";
import { BuyAgain } from "./buy-again";
import { DeliveryCodeCard } from "./delivery-code-card";
import { OpenBoxLabel, OpenBoxReminder } from "./open-box";
import { OrderProgress } from "./order-progress";
import { isUnderway } from "@/lib/delivery-code";
import { loadUnoptimized, money } from "@/lib/format";
import { whatsappLink } from "@/lib/shop";
import {
  canCancel,
  formatDate,
  formatDateTime,
  formatDay,
  goodsLabel,
  orderLabel,
  orderTone,
  paymentLabel,
  reasonLabel,
  returnLabel,
} from "@/lib/order-status";
import type { PublicOrder, ReturnCase, ReturnsView } from "@/lib/account-types";

const card = "rounded-[14px] border border-border bg-white p-5";

export function OrderDetail({ orderNumber }: { orderNumber: string }) {
  const shop = useShopInfo();
  const [order, setOrder] = useState<PublicOrder | null>(null);
  const [returns, setReturns] = useState<ReturnsView | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Only the newest request may change the page: a slow older one must not bring back an earlier state.
  const newest = useRef(0);
  const load = useCallback(async () => {
    const mine = ++newest.current;
    try {
      const [o, r] = await Promise.all([
        api<PublicOrder>(`/api/account/orders/${orderNumber}`),
        api<ReturnsView>(`/api/account/orders/${orderNumber}/returns`).catch(() => null),
      ]);
      if (mine !== newest.current) return;
      setOrder(o);
      setReturns(r);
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
  const underway = !!order && isUnderway(order.orderStatus);
  useEffect(() => {
    if (!underway) return;
    const onVisible = () => {
      if (document.visibilityState === "visible") void load();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [underway, load]);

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

  return (
    <div className="grid gap-5">
      <Link href="/account/orders" className="tap relative inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-blue hover:underline">
        <ArrowLeft size={15} /> All orders
      </Link>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="display text-[clamp(1.75rem,3vw,2.25rem)] font-extrabold text-navy">Order {order.orderNumber}</h1>
          <p className="mt-1 text-sm text-text-muted">Placed {formatDateTime(order.createdAt)} · {paymentLabel(order.paymentStatus, order.orderStatus)} · Cash on Delivery</p>
        </div>
        <span className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ${orderTone(order.orderStatus)}`}>{orderLabel(order.orderStatus)}</span>
      </header>

      {notice && (
        <p role="status" className="rounded-[12px] bg-tint-mint p-3 text-sm text-text">
          {notice}
        </p>
      )}

      {order.usesDeliveryCode && <DeliveryCodeCard key={order.orderNumber} orderNumber={order.orderNumber} onOver={load} />}
      <OpenBoxReminder order={order} />

      <section className={card} aria-labelledby="progress-title">
        <h2 id="progress-title" className="font-heading text-lg font-bold text-navy">
          Progress
        </h2>
        <OrderProgress order={order} />
        {canCancel(order.orderStatus, order.paymentStatus) && (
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
                    {i.quantity} × {money(i.unitPricePaise)}
                  </span>
                  {i.isReturnable === false && <span className="block text-xs text-text-muted">Not returnable</span>}
                  {i.isReturnable && i.returnWindowDays ? (
                    <span className="block text-xs text-text-muted">
                      Returnable within {i.returnWindowDays} {i.returnWindowDays === 1 ? "day" : "days"} of delivery
                    </span>
                  ) : null}
                  {i.openBox && <OpenBoxLabel />}
                  {order.orderStatus === "DELIVERED" && (
                    <a href={`/products/${i.productId}/review`} className="mt-1 flex w-fit items-center gap-1 text-xs font-semibold text-blue hover:underline">
                      <PenLine size={12} aria-hidden="true" /> Review this product
                    </a>
                  )}
                </span>
                <strong className="text-sm text-navy">{money(i.lineTotalPaise)}</strong>
              </li>
            ))}
          </ul>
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
          {returns && <ReturnsSection view={returns} orderNumber={order.orderNumber} onChange={load} />}
        </div>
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

function ReturnsSection({ view, orderNumber, onChange }: { view: ReturnsView; orderNumber: string; onChange: () => void }) {
  const { eligibility, cases } = view;
  return (
    <section className={`${card} text-sm`} aria-labelledby="returns-title">
      <h2 id="returns-title" className="flex items-center gap-2 font-heading text-lg font-bold text-navy">
        <RotateCcw size={18} className="text-blue" aria-hidden="true" /> Returns
      </h2>
      {eligibility.canRequest ? (
        <>
          <p className="mt-2 text-text-muted">
            Something not right? You can ask for a return{eligibility.lastDay ? ` until ${formatDay(eligibility.lastDay)}` : ""}.
          </p>
          <Link href={`/account/orders/${orderNumber}/return`} className="mt-3 inline-flex h-10 items-center rounded-full bg-blue px-5 font-semibold text-white hover:bg-blue-hover">
            Request a return
          </Link>
        </>
      ) : (
        eligibility.message && <p className="mt-2 text-text-muted">{eligibility.message.replace("in the app", "online").replace("from the app", "online")}</p>
      )}
      {cases.length > 0 && (
        <ul className="mt-4 grid gap-3">
          {cases.map((c) => (
            <ReturnCaseCard key={c.id} item={c} orderNumber={orderNumber} onChange={onChange} />
          ))}
        </ul>
      )}
    </section>
  );
}

function ReturnCaseCard({ item: c, orderNumber, onChange }: { item: ReturnCase; orderNumber: string; onChange: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const amount = c.refundPaidPaise ?? c.approvedAmountPaise ?? c.requestedAmountPaise;
  return (
    <li className="rounded-[12px] border border-border p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong className="text-navy">{c.reference}</strong>
        <span className="rounded-full bg-surface-soft px-2.5 py-0.5 text-xs font-semibold text-navy">{returnLabel(c.status)}</span>
      </div>
      <p className="mt-1 text-text-muted">
        {c.requestedBy === "SHOP" ? "Opened by the shop" : reasonLabel(c.reason)} · {formatDate(c.createdAt)}
      </p>
      <ul className="mt-2 text-text">
        {c.items.map((i) => (
          <li key={i.orderItemId}>
            {i.quantity} × {i.productName}
            {i.packLabel ? ` (${i.packLabel})` : ""}
          </li>
        ))}
      </ul>
      <p className="mt-2 text-text">
        {c.refundPaidAt ? `Refunded ${money(amount)} on ${formatDate(c.refundPaidAt)}` : c.approvedAmountPaise !== null ? `Refund approved: ${money(c.approvedAmountPaise)}` : `Refund asked: ${money(c.requestedAmountPaise)}`}
        {c.refundTiming && !c.refundPaidAt && <span className="text-text-muted"> · {c.refundTiming === "AT_PICKUP" ? "paid in cash at pickup" : "paid after the shop checks the item"}</span>}
      </p>
      {c.status !== "WITHDRAWN" && c.status !== "REJECTED" && (
        <p className="text-text-muted">
          {goodsLabel(c.goodsStage)}
          {c.pickupDate && ` · ${formatDay(c.pickupDate)}${c.pickupSlot ? `, ${c.pickupSlot}` : ""}`}
        </p>
      )}
      {c.rejectionReason && <p className="mt-1 text-text">Reason: {c.rejectionReason}</p>}
      {error && <p role="alert" className="mt-2 text-[#8f2f21]">{error}</p>}
      {c.canWithdraw && (
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            if (!window.confirm("Withdraw this return request?")) return;
            setBusy(true);
            setError("");
            try {
              await api(`/api/account/orders/${orderNumber}/returns/${c.id}/withdraw`, "POST", { requestId: crypto.randomUUID() });
              onChange();
            } catch (e) {
              setError(e instanceof Error ? e.message : "We couldn’t withdraw it.");
            } finally {
              setBusy(false);
            }
          }}
          className="mt-3 inline-flex items-center gap-1.5 font-semibold text-blue hover:underline"
        >
          <Undo2 size={14} aria-hidden="true" /> {busy ? "Withdrawing…" : "Withdraw request"}
        </button>
      )}
    </li>
  );
}
