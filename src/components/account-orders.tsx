"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowRight, ChevronRight, Package } from "lucide-react";
import { api } from "./session";
import { loadUnoptimized, money } from "@/lib/format";
import { formatDate, orderLabel, orderTone, paymentLabel } from "@/lib/order-status";
import type { OrderPage, PublicOrder } from "@/lib/account-types";

/** Photos of what was ordered; `single` shows just the first one. */
export function OrderThumbs({ order, size = 48, single = false }: { order: PublicOrder; size?: number; single?: boolean }) {
  const shown = order.items.filter((i) => i.productImage).slice(0, single ? 1 : 3);
  const more = single ? 0 : order.items.length - shown.length;
  return (
    <span className="flex -space-x-2">
      {shown.map((i) => (
        <span key={i.id} className="relative overflow-hidden rounded-[10px] border-2 border-white bg-surface-soft" style={{ width: size, height: size }}>
          <Image src={i.productImage!} alt="" fill sizes={`${size}px`} className="object-contain p-1 mix-blend-multiply" unoptimized={loadUnoptimized(i.productImage!)} />
        </span>
      ))}
      {(more > 0 || shown.length === 0) && (
        <span className="grid place-items-center rounded-[10px] border-2 border-white bg-blue-tint text-xs font-semibold text-blue" style={{ width: size, height: size }}>
          {shown.length === 0 ? <Package size={18} aria-hidden="true" /> : `+${more}`}
        </span>
      )}
    </span>
  );
}

/** One order in a list: status and number, then what was bought, when, and the total. */
export function OrderRow({ order }: { order: PublicOrder }) {
  const count = order.items.reduce((n, i) => n + i.quantity, 0);
  return (
    <Link href={`/account/orders/${order.orderNumber}`} className="block rounded-[14px] border border-border bg-white p-4 transition-colors hover:border-navy">
      <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${orderTone(order.orderStatus)}`}>{orderLabel(order.orderStatus)}</span>
        <span className="text-xs whitespace-nowrap text-text-muted">{order.orderNumber}</span>
      </span>
      <span className="mt-3 flex items-center gap-3">
        <OrderThumbs order={order} single />
        <span className="min-w-0 flex-1">
          <span className="line-clamp-1 text-[15px] font-semibold text-navy">{order.items[0]?.productName}</span>
          <span className="block text-sm text-text-muted">
            {count} {count === 1 ? "item" : "items"} · {formatDate(order.createdAt)}
          </span>
          {!order.replacementFor && <span className="block text-sm text-text-muted">{paymentLabel(order.paymentStatus, order.orderStatus)}</span>}
          {order.usesDeliveryCode && <span className="block text-sm font-semibold text-blue">Open to see your delivery code</span>}
        </span>
        <span className="flex flex-none items-center gap-1">
          <strong className="font-heading text-navy">{order.replacementFor ? "Replacement" : money(order.grandTotalPaise)}</strong>
          <ChevronRight size={18} className="text-text-muted" aria-hidden="true" />
        </span>
      </span>
    </Link>
  );
}

/** The signed-in customer's orders, 10 per page (including orders placed in the app). */
export function AccountOrders() {
  const [page, setPage] = useState(1);
  const [state, setState] = useState<{ key: number; data: OrderPage | null; error: string }>({ key: 0, data: null, error: "" });

  useEffect(() => {
    let live = true;
    api<OrderPage>(`/api/account/orders?page=${page}`)
      .then((data) => live && setState({ key: page, data, error: "" }))
      .catch((e) => live && setState({ key: page, data: null, error: e instanceof Error ? e.message : "We couldn’t load your orders." }));
    return () => {
      live = false;
    };
  }, [page]);

  const loading = state.key !== page;
  if (loading)
    return (
      <div className="grid gap-3" aria-busy="true" aria-label="Loading your orders">
        {[0, 1, 2].map((n) => (
          <div key={n} className="h-20 animate-pulse rounded-[14px] bg-surface-soft" />
        ))}
      </div>
    );
  if (state.error)
    return (
      <div role="alert" className="rounded-[14px] bg-[#fff3ef] p-5 text-sm text-[#8f2f21]">
        {state.error}{" "}
        <button type="button" className="font-semibold underline" onClick={() => setState({ key: 0, data: null, error: "" })}>
          Try again
        </button>
      </div>
    );
  const data = state.data!;
  if (!data.items.length)
    return (
      <div className="flex flex-col items-center gap-3 rounded-[14px] bg-surface-soft px-5 py-12 text-center">
        <Package size={40} className="text-blue/60" aria-hidden="true" />
        <h2 className="font-heading text-xl font-bold text-navy">No orders yet</h2>
        <p className="text-sm text-text-muted">When you place an order on the website or in the DoorKart app, it shows up here.</p>
        <Link href="/shop" className="mt-2 inline-flex h-11 items-center gap-2 rounded-full bg-orange px-6 text-sm font-semibold text-navy hover:bg-orange-hover">
          Start shopping <ArrowRight size={16} />
        </Link>
      </div>
    );
  const { totalPages, total } = data.pagination;
  return (
    <div>
      <p className="mb-3 text-sm text-text-muted">
        {total} {total === 1 ? "order" : "orders"}
      </p>
      <ul className="grid gap-3">
        {data.items.map((o) => (
          <li key={o.orderNumber}>
            <OrderRow order={o} />
          </li>
        ))}
      </ul>
      {totalPages > 1 && (
        <nav className="mt-6 flex items-center justify-center gap-4 text-sm" aria-label="Order pages">
          <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="inline-flex h-10 items-center gap-1 rounded-full border border-border px-4 font-semibold text-navy enabled:hover:border-navy">
            <ArrowLeft size={15} /> Newer
          </button>
          <span className="text-text-muted">
            Page {page} of {totalPages}
          </span>
          <button type="button" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="inline-flex h-10 items-center gap-1 rounded-full border border-border px-4 font-semibold text-navy enabled:hover:border-navy">
            Older <ArrowRight size={15} />
          </button>
        </nav>
      )}
    </div>
  );
}
