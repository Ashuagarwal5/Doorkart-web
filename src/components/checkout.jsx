"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Banknote, Check, LockKeyhole, MapPin } from "lucide-react";
import { useCart } from "./store-provider";
import { money, productImage } from "@/lib/format";
import { StoreImage } from "./product-card";
import { ClientError, storeRequest } from "@/lib/client-api";
import { PENDING_KEY, readPending, saveOrder } from "@/lib/order-storage";
import {
  bigEmpty,
  bigEmptyTitle,
  button,
  emptyText,
  errorNotice,
  eyebrow,
  formInput,
  formLabel,
  notice,
  pageHeading,
  pageLead,
  pageLoading,
  pageTitle,
  serif,
  summaryBox,
  summaryNote,
  summaryRow,
  summaryTitle,
  summaryTotal,
  textButton,
  twoColumn,
} from "@/lib/ui";

export function Checkout({ demo }) {
  const { lines, ready, clear } = useCart();
  const router = useRouter();
  const [areas, setAreas] = useState([]);
  const [areaId, setAreaId] = useState("");
  const [loading, setLoading] = useState(!demo);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(null);
  const [retry, setRetry] = useState(0);
  const submitting = useRef(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setPending(readPending()), 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (demo) return;
    let cancelled = false;
    storeRequest("/delivery-areas")
      .then((data) => {
        if (!cancelled) setAreas(data);
      })
      .catch((e) => {
        if (!cancelled) setError(e.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [demo, retry]);

  const area = areas.find((a) => a.id === areaId);
  const subtotal = lines.reduce((n, l) => n + l.quantity * l.product.sellingPricePaise, 0);
  const delivery = area
    ? area.freeDeliveryThresholdPaise !== null && subtotal >= area.freeDeliveryThresholdPaise
      ? 0
      : area.deliveryChargePaise
    : null;
  const belowMinimum = !!area?.minimumOrderPaise && subtotal < area.minimumOrderPaise;
  const demoItems = lines.some((l) => l.product.id.startsWith("demo-"));

  async function place(input) {
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError("");
    try {
      // Persist the exact request BEFORE submission. A lost response is safely retried with this same body.
      sessionStorage.setItem(PENDING_KEY, JSON.stringify(input));
      setPending(input);
      const order = await storeRequest("/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!order.orderNumber || !order.trackingToken || !Number.isSafeInteger(order.grandTotalPaise))
        throw new Error("The order response could not be confirmed. Retry this same request.");
      saveOrder(order);
      sessionStorage.removeItem(PENDING_KEY);
      clear();
      router.push("/order-success");
    } catch (e) {
      if (e instanceof ClientError && [400, 401, 403, 404, 413, 422, 429].includes(e.status)) {
        sessionStorage.removeItem(PENDING_KEY);
        setPending(null);
        setError(e.message);
      } else
        setError(
          `${e instanceof Error ? e.message : "We couldn’t confirm your order."} Use “Retry this order” to check the same submission. Do not place a new order until it is resolved.`,
        );
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  async function submit(event) {
    event.preventDefault();
    if (!area || demo || demoItems || belowMinimum || submitting.current) return;
    const form = new FormData(event.currentTarget);
    const get = (name) => String(form.get(name) || "").trim();
    const pincode = get("pincode");
    if (area.pincode && area.pincode !== pincode) {
      setError("This pincode does not match the selected delivery area.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const current = await storeRequest(
        `/products?ids=${encodeURIComponent(lines.map((l) => l.product.id).join(","))}&limit=50`,
      );
      for (const line of lines) {
        const product = current.items.find((p) => p.id === line.product.id);
        if (!product || !product.inStock || product.availableQuantity < line.quantity)
          throw new Error(
            `${line.product.name} is no longer available in the requested quantity. Please update your bag.`,
          );
        if (product.sellingPricePaise !== line.product.sellingPricePaise)
          throw new Error(
            `The price of ${line.product.name} has changed. Remove it from your bag and add it again to review the current price.`,
          );
      }
      await place({
        clientRequestId: crypto.randomUUID(),
        customer: { fullName: get("name"), mobile: get("phone") },
        address: {
          addressLine1: get("address"),
          addressLine2: get("address2"),
          landmark: get("landmark"),
          city: get("city"),
          pincode,
        },
        deliveryAreaId: area.id,
        items: lines.map((l) => ({ productId: l.product.id, quantity: l.quantity })),
        paymentMethod: "COD",
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please review your bag and try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!ready) return <p className={pageLoading}>Preparing checkout…</p>;

  if (pending)
    return (
      <div className={bigEmpty}>
        <LockKeyhole size={44} />
        <h1 className={bigEmptyTitle}>Let’s confirm your order.</h1>
        <p className={emptyText}>
          A previous submission hasn’t been resolved. Retrying sends the same request and won’t
          create a duplicate order.
        </p>
        <p className={emptyText}>
          For {pending.customer.fullName} · {pending.address.pincode}
        </p>
        {error && (
          <p className={errorNotice} role="alert">
            {error}
          </p>
        )}
        <button className={button} disabled={busy || demo} onClick={() => place(pending)}>
          {busy ? "Checking your order…" : "Retry this order"}
          <ArrowRight size={18} />
        </button>
      </div>
    );

  if (!lines.length)
    return (
      <div className={bigEmpty}>
        <h1 className={bigEmptyTitle}>
          A good order starts
          <br />
          with a good find.
        </h1>
        <p className={emptyText}>Your bag is empty.</p>
        <Link className={button} href="/shop">
          Explore the store <ArrowRight size={18} />
        </Link>
      </div>
    );

  return (
    <>
      <div className={pageHeading}>
        <span className={eyebrow}>Checkout</span>
        <h1 className={pageTitle}>
          Almost <em className="text-blue">yours.</em>
        </h1>
        <p className={pageLead}>Guest checkout. Cash on Delivery. No account needed.</p>
      </div>
      {(demo || demoItems) && (
        <p className={notice}>Checkout isn’t available for sample products. No order will be placed.</p>
      )}
      <div className={twoColumn}>
        <form onSubmit={submit}>
          <fieldset className="min-w-0" disabled={busy || demo || demoItems}>
            <legend className="mb-7 flex items-center gap-[11px] text-lg font-medium">
              <MapPin size={20} /> Where should we bring your finds?
            </legend>
            <div className="grid grid-cols-2 gap-[21px] max-[760px]:gap-x-3.5 max-[760px]:gap-y-[19px] max-[400px]:grid-cols-1">
              <label className={formLabel}>
                Full name
                <input className={formInput} name="name" autoComplete="name" minLength={2} maxLength={100} required />
              </label>
              <label className={formLabel}>
                Mobile number
                <input
                  className={formInput}
                  name="phone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  pattern="[6-9][0-9]{9}"
                  placeholder="10-digit mobile number"
                  maxLength={10}
                  required
                />
              </label>
              <label className={`${formLabel} col-span-full max-[400px]:col-auto`}>
                Delivery area
                <select
                  className={formInput}
                  value={areaId}
                  onChange={(e) => setAreaId(e.target.value)}
                  required
                  disabled={loading || !areas.length}
                >
                  <option value="">
                    {loading ? "Checking delivery areas…" : "Select your delivery area"}
                  </option>
                  {areas.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                      {a.pincode ? ` · ${a.pincode}` : ""}
                    </option>
                  ))}
                </select>
              </label>
              <label className={`${formLabel} col-span-full max-[400px]:col-auto`}>
                Address
                <input
                  className={formInput}
                  name="address"
                  autoComplete="address-line1"
                  placeholder="House, building, street"
                  maxLength={200}
                  required
                />
              </label>
              <label className={`${formLabel} col-span-full max-[400px]:col-auto`}>
                Address line 2 <span>(optional)</span>
                <input className={formInput} name="address2" autoComplete="address-line2" maxLength={200} />
              </label>
              <label className={formLabel}>
                Landmark <span>(optional)</span>
                <input className={formInput} name="landmark" maxLength={200} />
              </label>
              <label className={formLabel}>
                City
                <input className={formInput} name="city" autoComplete="address-level2" maxLength={100} required />
              </label>
              <label className={formLabel}>
                Pincode
                <input
                  className={formInput}
                  key={area?.pincode || "pincode"}
                  name="pincode"
                  autoComplete="postal-code"
                  inputMode="numeric"
                  pattern="[1-9][0-9]{5}"
                  maxLength={6}
                  defaultValue={area?.pincode || ""}
                  required
                />
              </label>
            </div>
            <div className="mt-8 mb-5 flex items-center gap-4 rounded-2xl border border-blue/25 bg-mist p-5 text-navy">
              <Banknote size={25} />
              <div className="flex-1">
                <strong className="text-[15px]">Cash on Delivery</strong>
                <p className="mt-[5px] text-sm leading-[1.7] text-muted">
                  Pay when your order arrives. No online payment.
                </p>
              </div>
              <Check size={20} className="text-blue" />
            </div>
            <label className="mb-6 flex items-start gap-[11px] text-sm leading-[1.9] text-muted [&_a]:text-blue [&_a]:underline [&>input]:mt-1 [&>input]:flex-none">
              <input type="checkbox" required />
              <span>
                I have reviewed the <Link href="/terms-and-conditions">Terms &amp; Conditions</Link> and{" "}
                <Link href="/privacy-policy">Privacy Policy</Link>. My order reference and access token
                will be saved on this device for tracking.
              </span>
            </label>
            {belowMinimum && (
              <p className={notice}>
                The minimum order for {area?.name} is {money(area?.minimumOrderPaise || 0)}.
              </p>
            )}
            <button
              className={`${button} w-full`}
              disabled={loading || !area || belowMinimum || busy || demo || demoItems}
            >
              {busy ? "Checking your order…" : "Place Cash on Delivery order"}
              <ArrowRight size={18} />
            </button>
          </fieldset>
          {!loading && !demo && !areas.length && (
            <p className={notice}>No delivery areas are currently available. Orders cannot be placed yet.</p>
          )}
          {error && (
            <div className={errorNotice} role="alert">
              {error}
              {!areas.length && (
                <button type="button" className={textButton} onClick={() => setRetry((n) => n + 1)}>
                  Retry connection
                </button>
              )}
            </div>
          )}
        </form>

        <aside className={`${summaryBox} max-[760px]:row-start-1`}>
          <h2 className={summaryTitle}>Order summary</h2>
          {lines.map((l) => (
            <div className="flex items-center gap-3 border-b border-line py-3 first:pt-0" key={l.product.id}>
              <span className="relative size-14 flex-none overflow-hidden rounded-xl bg-soft">
                <StoreImage className="object-cover" src={productImage(l.product)} alt="" sizes="56px" />
              </span>
              <span className="min-w-0 flex-1 text-sm leading-snug text-navy">
                <span className="line-clamp-2 font-medium">{l.product.name}</span>
                <small className="text-muted">Qty {l.quantity}</small>
              </span>
              <strong className="flex-none text-sm text-navy">{money(l.product.sellingPricePaise * l.quantity)}</strong>
            </div>
          ))}
          <div className={summaryRow}>
            <span>Items subtotal</span>
            <span>{money(subtotal)}</span>
          </div>
          <div className={summaryRow}>
            <span>Estimated delivery</span>
            <span>{delivery === null ? "Select area" : money(delivery)}</span>
          </div>
          <div className={summaryTotal}>
            <span>Estimated total</span>
            <strong>{money(subtotal + (delivery || 0))}</strong>
          </div>
          <p className={summaryNote}>
            The store validates final stock, prices, delivery availability, and total when the order
            is submitted. This is an estimate.
          </p>
          <p className="mt-[21px] flex items-start justify-center gap-[7px] text-center text-sm leading-[1.8] text-muted">
            <LockKeyhole size={14} /> Your details are sent only when you place the order.
          </p>
        </aside>
      </div>
    </>
  );
}
