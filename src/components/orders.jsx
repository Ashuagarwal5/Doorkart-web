"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Check, Copy, Package, Search, ShieldCheck } from "lucide-react";
import { readTracked } from "@/lib/order-storage";
import { storeRequest } from "@/lib/client-api";
import { money } from "@/lib/format";
import {
  bigEmpty,
  bigEmptyTitle,
  button,
  buttonOutline,
  emptyState,
  emptyText,
  emptyTitle,
  errorNotice,
  eyebrow,
  formInput,
  pageHeading,
  pageLead,
  pageLoading,
  pageTitle,
  serif,
  summaryNote,
  summaryRow,
  summaryTotal,
  tagBase,
} from "@/lib/ui";

const box = "rounded-[10px] border border-line p-[27px] max-[760px]:p-[23px]";
const muted14 = "text-sm text-muted";

function OrderSummary({ order }) {
  return (
    <article className={box}>
      <div className="mb-6 flex justify-between gap-3.5">
        <div>
          <span className={eyebrow}>{order.orderNumber}</span>
          <h2 className="my-[9px] text-2xl font-[550] capitalize">
            {order.orderStatus.replaceAll("_", " ").toLowerCase()}
          </h2>
        </div>
        <span className={`${tagBase} bg-[#f4f8ff] text-blue`}>
          {order.paymentMethod} · {order.paymentStatus.toLowerCase()}
        </span>
      </div>
      <div className="mb-2.5 border-y border-line py-3">
        {order.items.map((item) => (
          <div className={summaryRow} key={item.productId}>
            <span>
              {item.productName} × {item.quantity}
            </span>
            <strong>{money(item.lineTotalPaise)}</strong>
          </div>
        ))}
      </div>
      <div className={summaryRow}>
        <span>Subtotal</span>
        <span>{money(order.subtotalPaise)}</span>
      </div>
      <div className={summaryRow}>
        <span>Delivery</span>
        <span>{money(order.deliveryChargePaise)}</span>
      </div>
      {order.discountPaise > 0 && (
        <div className={summaryRow}>
          <span>Discount</span>
          <span>−{money(order.discountPaise)}</span>
        </div>
      )}
      <div className={summaryTotal}>
        <span>Total</span>
        <strong>{money(order.grandTotalPaise)}</strong>
      </div>
      <div className="mt-2 border-t border-line pt-6">
        <h3 className="text-sm">Delivery to {order.customerName}</h3>
        <p className="text-sm leading-[1.9] text-muted">
          {[
            order.deliveryAddress.addressLine1,
            order.deliveryAddress.addressLine2,
            order.deliveryAddress.landmark,
            order.deliveryAddress.area,
            order.deliveryAddress.city,
            order.deliveryAddress.pincode,
          ]
            .filter(Boolean)
            .join(", ")}
        </p>
      </div>
      <h3 className="mt-7 mb-[19px] text-sm">Your order’s journey</h3>
      <ol>
        {order.statusHistory.map((event, i) => (
          <li className="flex gap-3.5 pb-[23px]" key={`${event.createdAt}-${i}`}>
            <span className="mt-[3px] size-2.5 flex-none rounded-full border-2 border-blue" />
            <div>
              <strong className="block text-sm capitalize">
                {event.status.replaceAll("_", " ").toLowerCase()}
              </strong>
              <small className={`mt-1.5 block ${muted14}`}>
                {new Date(event.createdAt).toLocaleString("en-IN", {
                  timeZone: "Asia/Kolkata",
                  dateStyle: "medium",
                  timeStyle: "short",
                })}{" "}
                IST
              </small>
              {event.note && <p className={`mt-[7px] ${muted14}`}>{event.note}</p>}
            </div>
          </li>
        ))}
      </ol>
    </article>
  );
}

export function Orders() {
  const [saved, setSaved] = useState([]);
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setSaved(readTracked()), 0);
    return () => window.clearTimeout(timer);
  }, []);

  async function lookup(orderNumber, token) {
    if (busy) return;
    setBusy(true);
    setError("");
    setOrder(null);
    try {
      setOrder(
        await storeRequest(`/orders/${encodeURIComponent(orderNumber.trim().toUpperCase())}`, {
          headers: { "x-tracking-token": token.trim() },
        }),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "This order could not be loaded.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className={pageHeading}>
        <span className={eyebrow}>FROM OUR STORE TO YOUR DOOR</span>
        <h1 className={pageTitle}>
          Follow your <em className={serif}>finds.</em>
        </h1>
        <p className={pageLead}>Check an order using its reference and private tracking token.</p>
      </div>
      <div className="grid grid-cols-[1fr_1.3fr] gap-[52px] max-[1050px]:gap-7 max-[760px]:grid-cols-1">
        <div>
          <form
            className={box}
            onSubmit={(e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              lookup(String(form.get("number")), String(form.get("token")));
            }}
          >
            <h2 className="mb-[25px] flex items-center gap-[9px] text-xl font-[550]">
              <Search size={21} /> Find your order
            </h2>
            <label className="mb-[21px] block text-sm font-semibold">
              Order reference
              <input
                className={formInput}
                name="number"
                placeholder="DK-20261016-0001"
                required
                pattern="(DK|BN)-[0-9]{8}-[0-9]{4,}"
                autoCapitalize="characters"
                maxLength={40}
              />
            </label>
            <label className="mb-[21px] block text-sm font-semibold">
              Private tracking token
              <input
                className={formInput}
                type="password"
                name="token"
                required
                maxLength={200}
                autoComplete="off"
              />
            </label>
            <p className={`${summaryNote} flex gap-[9px]`}>
              <ShieldCheck size={16} /> Your token is only sent in a request header. Keep it private.
            </p>
            <button className={`${button} w-full`} disabled={busy}>
              {busy ? "Checking your order…" : "Look up order"}
              <ArrowRight size={18} />
            </button>
          </form>
          {saved.length > 0 && (
            <div className="mt-7">
              <h2 className="text-[17px] font-[550]">Orders on this device</h2>
              <p className={muted14}>These references are saved in this browser only.</p>
              {saved.map((t) => (
                <button
                  className="mt-2 flex w-full items-center gap-[9px] rounded-md border border-[#dfe6ef] bg-[#edf2f8] p-3.5 text-sm"
                  disabled={busy}
                  key={t.orderNumber}
                  onClick={() => lookup(t.orderNumber, t.trackingToken)}
                >
                  <Package size={17} />
                  <span className="flex-1 text-left">{t.orderNumber}</span>
                  <ArrowRight size={16} />
                </button>
              ))}
            </div>
          )}
        </div>
        <div>
          {error && (
            <div className={errorNotice} role="alert">
              {error}
            </div>
          )}
          {order ? (
            <OrderSummary order={order} />
          ) : (
            !busy &&
            !error && (
              <div className={emptyState}>
                <Package size={50} strokeWidth={1} />
                <h2 className={emptyTitle}>Your order’s story starts here.</h2>
                <p className={emptyText}>Enter its details or choose an order saved on this device.</p>
              </div>
            )
          )}
          {busy && (
            <p className={pageLoading} role="status">
              Opening your order…
            </p>
          )}
        </div>
      </div>
    </>
  );
}

export function OrderSuccess() {
  const [order, setOrder] = useState(null);
  const [ready, setReady] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const value = JSON.parse(sessionStorage.getItem("doorkart.web.receipt") || "null");
        if (value?.orderNumber && value?.trackingToken) setOrder(value);
      } catch {
        /* Missing receipt is shown as an empty state. */
      }
      setReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  if (!ready) return <p className={pageLoading}>Opening your confirmation…</p>;
  if (!order)
    return (
      <div className={bigEmpty}>
        <Package size={50} />
        <h1 className={bigEmptyTitle}>No order confirmation here yet.</h1>
        <p className={emptyText}>We only show a confirmation after the store accepts an order.</p>
        <Link href="/orders" className={button}>
          Look up an order <ArrowRight size={18} />
        </Link>
      </div>
    );

  return (
    <div className="mx-auto max-w-[760px]">
      <div className="mb-[34px] text-center">
        <span className="mx-auto mt-3.5 mb-6 grid size-[68px] place-items-center rounded-full bg-[#e9f1e6] text-[#5a8054]">
          <Check size={32} />
        </span>
        <span className={eyebrow}>A LITTLE SOMETHING TO LOOK FORWARD TO</span>
        <h1 className="my-[19px] text-[42px] font-[550] max-[760px]:text-[34px]">
          Your order is <em className={serif}>confirmed.</em>
        </h1>
        <p className="text-[15px] text-muted">
          Thank you, {order.customerName}. The store has received your order.
        </p>
        <strong className="inline-block rounded-[5px] bg-[#edf1f8] px-3.5 py-[9px] text-sm">
          {order.orderNumber}
        </strong>
      </div>
      <OrderSummary order={order} />
      <div className="my-[27px] border-y border-line py-6">
        <h2 className="text-xl font-[550]">Keep your order access safe.</h2>
        <p className="mt-3.5 mb-[21px] text-sm leading-[1.9] text-muted">
          Your private token is saved for this tab and, where browser storage is available, on this
          device. Copy your reference and token if you want to track this order elsewhere. Do not
          share them publicly.
        </p>
        <button
          className={buttonOutline}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(
                `Order: ${order.orderNumber}\nTracking token: ${order.trackingToken}`,
              );
              setCopied(true);
            } catch {
              setCopyError(
                "Clipboard is unavailable. Your order remains accessible in this tab and through orders saved on this device.",
              );
            }
          }}
        >
          <Copy size={17} />
          {copied ? "Copied securely" : "Copy reference & private token"}
        </button>
        {copyError && <p role="status">{copyError}</p>}
      </div>
      <Link href="/shop" className={button}>
        Keep exploring <ArrowRight size={18} />
      </Link>
    </div>
  );
}
