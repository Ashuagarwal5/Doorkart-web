"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, ChevronDown, Lock, MapPin, Pencil, Plus, Wallet } from "lucide-react";
import { useCart } from "./store-provider";
import { useCartCheck } from "./cart-check";
import { CartLineRow } from "./cart-line";
import { StoreImage } from "./product-card";
import { useDelivery } from "./delivery-store";
import { Presence } from "./transition";
import { CouponBox, useOffers } from "./checkout-coupon";
import { useAddresses } from "./account-page";
import { AddressForm, AddressText, areaTerms, areasForPin, useAreas } from "./address-form";
import { ApiError, api, useSession } from "./session";
import { money, productImage } from "@/lib/format";
import { estimate, minimumShortfalls, type CartLine } from "@/lib/cart";
import { cleanCode } from "@/lib/coupons";
import type { AddressInput, CheckoutQuote, PublicOrder, SavedAddress } from "@/lib/account-types";

// One request id per attempted order, kept until it succeeds or the order changes. Retrying after a network
// failure sends the same id, so the backend returns the same order instead of creating a second one.
const REQUEST_KEY = "doorkart.web.checkout-request.v1";
export const RECEIPT_KEY = "doorkart.web.receipt.v2";
// The chosen coupon code, so it is still there after a visit to the bag or the shop.
const COUPON_KEY = "doorkart.web.coupon.v1";
const savedCoupon = () => {
  try {
    return cleanCode(sessionStorage.getItem(COUPON_KEY));
  } catch {
    return "";
  }
};
const saveCoupon = (code: string) => {
  try {
    if (code) sessionStorage.setItem(COUPON_KEY, code);
    else sessionStorage.removeItem(COUPON_KEY);
  } catch {}
};

function requestIdFor(fingerprint: string) {
  try {
    const saved = JSON.parse(sessionStorage.getItem(REQUEST_KEY) || "null");
    if (saved && saved.fingerprint === fingerprint && typeof saved.id === "string") return saved.id as string;
  } catch {}
  const id = `web-${crypto.randomUUID()}`;
  try {
    sessionStorage.setItem(REQUEST_KEY, JSON.stringify({ id, fingerprint }));
  } catch {}
  return id;
}
const forgetRequest = () => {
  try {
    sessionStorage.removeItem(REQUEST_KEY);
  } catch {}
};

const sameItems = (lines: CartLine[], order: PublicOrder) =>
  lines.length === order.items.length &&
  lines.every((l) => order.items.some((i) => i.productId === l.product.id && (i.variantId || null) === (l.variant?.id || null) && i.quantity === l.quantity));

const card = "rounded-[14px] border border-border bg-white p-5";
const stepTitle = "flex items-center gap-2.5 font-heading text-lg font-bold text-navy";
const stepNo = "grid size-7 flex-none place-items-center rounded-full bg-blue text-sm text-white";

export function Checkout({ demo = false }: { demo?: boolean }) {
  const router = useRouter();
  const { account } = useSession();
  const { lines, ready, replaceLines } = useCart();
  const { status: checkStatus, changes, check } = useCartCheck();
  const { list: addresses, loading: addressesLoading, reload } = useAddresses();
  const { areas, loading: areasLoading, error: areasError } = useAreas();
  const [chosenId, setChosenId] = useState<string | null>(null);
  const { pin } = useDelivery();
  // With a usable address the step shows just that one; "Change" opens the list.
  const [choosing, setChoosing] = useState(false);
  const [itemsOpen, setItemsOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<SavedAddress | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ message: string; retry?: boolean } | null>(null);
  const [quoteNonce, setQuoteNonce] = useState(0);
  const offers = useOffers(!demo && !!account);
  const [couponCode, setCouponCode] = useState(savedCoupon);
  // A code the shop turned down. It stays in the box with the reason, but is not sent again.
  const [refused, setRefused] = useState<{ code: string; message: string } | null>(null);
  const code = offers.enabled ? couponCode : "";
  const sentCode = refused?.code === code ? "" : code;

  // Usable addresses first: those whose PIN has a delivery area the shop can take orders for.
  const usable = (a: SavedAddress) => areasForPin(areas, a.pincode).length > 0;
  const defaultChoice = addresses.find((a) => a.isDefault && usable(a)) || addresses.find(usable) || null;
  const address = addresses.find((a) => a.id === chosenId) || defaultChoice;
  const matches = address ? areasForPin(areas, address.pincode) : [];
  const area = matches.find((a) => a.id === address?.deliveryAreaId) || matches[0] || null;

  // The server's exact total (per-item delivery charges included) is what the customer sees and confirms.
  // The local estimate is only shown while the quote is loading.
  const estimateTotals = estimate(lines, area);
  const quoteKey = area && lines.length && checkStatus === "done" ? JSON.stringify([quoteNonce, area.id, address?.pincode, lines.map((l) => [l.product.id, l.variant?.id || null, l.quantity]), code]) : "";
  const quote = useQuote(quoteKey, area?.id, address?.pincode, lines, sentCode);
  const q = quote.key === quoteKey ? quote : null;
  const checkingTotal = !!quoteKey && !q;
  const totals = q?.data
    ? { subtotalPaise: q.data.subtotalPaise, deliveryChargePaise: q.data.deliveryChargePaise, totalPaise: q.data.grandTotalPaise, minimumShortPaise: q.data.minimumOrderShortfallPaise }
    : estimateTotals;
  const coupon = q?.data?.coupon;
  const discountPaise = coupon?.applied ? coupon.discountPaise : null;
  // Too small a bag may still grow, so that code is sent again with the next price check. Any other reason is final.
  if (coupon?.problem && coupon.problem.reason !== "MINIMUM_ORDER" && !refused) setRefused({ code, message: coupon.problem.message });
  const couponProblem = !code ? null : (refused?.message ?? coupon?.problem?.message ?? null);
  const short = minimumShortfalls(lines);
  const gone = Object.values(changes).includes("gone");
  const blockers = [
    gone && "Remove items that are no longer available.",
    ...short.map((s) => `${s.name}: the minimum order is ${s.minimum}, you have ${s.pieces}.`),
    totals.minimumShortPaise > 0 && area && `${area.name} has a minimum order of ${money(q?.data?.minimumOrderPaise ?? area.minimumOrderPaise ?? 0)}. Add ${money(totals.minimumShortPaise)} more.`,
    q?.error,
  ].filter(Boolean) as string[];
  const canPlace = !!address && !!area && !blockers.length && checkStatus === "done" && !!q?.data && !busy && !demo;

  const fingerprint = useMemo(
    () => JSON.stringify([lines.map((l) => [l.key, l.quantity]), address?.id, area?.id, totals.totalPaise, coupon?.applied ? coupon.code : null]),
    [lines, address?.id, area?.id, totals.totalPaise, coupon],
  );

  const chooseCoupon = (next: string) => {
    setCouponCode(next);
    saveCoupon(next);
    setRefused(null);
    setError(null);
    setQuoteNonce((n) => n + 1);
  };

  const choose = (id: string) => {
    setChosenId(id);
    setChoosing(false);
  };

  async function saveAddress(input: AddressInput) {
    const saved = editing
      ? await api<SavedAddress>(`/api/account/addresses/${editing.id}`, "PATCH", input)
      : await api<SavedAddress>("/api/account/addresses", "POST", input);
    await reload();
    setChosenId(saved.id);
    setChoosing(false);
    setAdding(false);
    setEditing(null);
  }

  async function placeOrder() {
    if (!address || !area || !q?.data) return;
    setBusy(true);
    setError(null);
    const body = {
      clientRequestId: requestIdFor(fingerprint),
      customer: { fullName: address.fullName, mobile: address.phone },
      address: {
        addressLine1: address.addressLine1,
        addressLine2: address.addressLine2 || null,
        landmark: address.landmark || null,
        city: address.city,
        pincode: address.pincode,
      },
      deliveryAreaId: area.id,
      items: lines.map((l) => ({ productId: l.product.id, ...(l.variant ? { variantId: l.variant.id } : {}), quantity: l.quantity })),
      paymentMethod: "COD",
      ...(q.data.coupon?.applied ? { couponCode: q.data.coupon.code } : {}),
      expectedTotalPaise: q.data.grandTotalPaise,
    };
    try {
      const order = await api<PublicOrder>("/api/checkout/order", "POST", body, AbortSignal.timeout(45000));
      forgetRequest();
      saveCoupon("");
      try {
        sessionStorage.setItem(RECEIPT_KEY, JSON.stringify(order));
      } catch {}
      // Clear the bag only if it still matches what was ordered; otherwise remove just the ordered lines.
      replaceLines(
        sameItems(lines, order)
          ? []
          : lines.filter((l) => !order.items.some((i) => i.productId === l.product.id && (i.variantId || null) === (l.variant?.id || null))),
      );
      router.replace(`/order-success?order=${encodeURIComponent(order.orderNumber)}`);
    } catch (err) {
      const e = err instanceof ApiError ? err : null;
      if (e?.status === 401) {
        router.replace("/signin?next=/checkout");
        return;
      }
      // Network failure, timeout or server error: the order may or may not exist, so keep the same request id.
      if (!e || e.status === 0 || e.status >= 500) {
        setError({ message: "We couldn’t confirm your order. Check your connection and press Place order again: it won’t create a second order.", retry: true });
      } else {
        // The backend refused the order (nothing was created): a fresh id next time.
        forgetRequest();
        setQuoteNonce((n) => n + 1);
        if (e.code === "PRICE_CHANGED" || e.code === "OUT_OF_STOCK" || e.code === "PRODUCT_UNAVAILABLE" || e.code === "PRODUCT_NOT_FOUND" || e.code === "BELOW_MINIMUM_QUANTITY") await check();
        if (e.code === "COUPON_NOT_VALID") {
          // It ended, was used up or was not for this customer after all: show the total without it.
          // A bag that is now too small is told so by the new price check.
          if ((e.details as { reason?: string } | null)?.reason !== "MINIMUM_ORDER") setRefused({ code, message: e.message });
          setError({ message: `${e.message} Your order was not placed. Check the new total and place the order again.` });
          return;
        }
        setError({ message: e.code === "PRICE_CHANGED" ? "Prices or the delivery charge changed. We updated your bag: check the new total and place the order again." : e.message });
      }
    } finally {
      setBusy(false);
    }
  }

  if (!ready) return <div className="h-64 animate-pulse rounded-[14px] bg-surface-soft" aria-busy="true" />;
  if (!lines.length)
    return (
      <div data-checkout-empty className="flex min-h-[40vh] flex-col items-center justify-center gap-4 text-center">
        <h1 className="display text-[clamp(1.75rem,3vw,2.5rem)] font-extrabold text-navy">Your bag is empty.</h1>
        <Link href="/shop" className="inline-flex h-12 items-center gap-2 rounded-full bg-orange px-7 text-[15px] font-semibold text-navy hover:bg-orange-hover">
          Start shopping <ArrowRight size={17} />
        </Link>
      </div>
    );

  const accountDefaults: Partial<AddressInput> = {
    fullName: account?.fullName || "",
    phone: account?.mobile ? account.mobile.replace(/^\+91/, "") : "",
    isDefault: addresses.length === 0,
    // The PIN they already checked on the site.
    ...(pin ? { pincode: pin } : {}),
  };
  const listAll = choosing || !address || !usable(address);
  const count = lines.reduce((n, l) => n + l.quantity, 0);
  // Anything the customer must see or fix opens the items by itself.
  const showItems = itemsOpen || short.length > 0 || Object.values(changes).some(Boolean);
  const placeLabel = busy ? "Placing your order…" : error?.retry ? "Try placing the order again" : "Place order";

  return (
    <div className="grid grid-cols-[1.5fr_1fr] items-start gap-8 max-[960px]:grid-cols-1">
      <div className="grid gap-5">
        {/* 1. Address */}
        <section className={card} aria-labelledby="step-address">
          <h2 id="step-address" className={stepTitle}>
            <span className={stepNo}>1</span> Delivery address
          </h2>
          {addressesLoading || areasLoading ? (
            <div className="mt-4 h-24 animate-pulse rounded-[12px] bg-surface-soft" />
          ) : areasError ? (
            <p role="alert" className="mt-4 text-sm text-[#8f2f21]">We couldn’t load delivery areas. Please refresh the page.</p>
          ) : adding || editing || addresses.length === 0 ? (
            <div className="mt-4">
              <AddressForm
                initial={editing}
                defaults={accountDefaults}
                onSave={saveAddress}
                onCancel={addresses.length ? () => { setAdding(false); setEditing(null); } : undefined}
                submitLabel="Save and deliver here"
              />
            </div>
          ) : (
            <>
              <ul className="mt-4 grid gap-3" role="radiogroup" aria-label="Choose a delivery address">
                {(listAll ? addresses : addresses.filter((a) => a.id === address?.id)).map((a) => {
                  const ok = usable(a);
                  const selected = address?.id === a.id;
                  return (
                    <li key={a.id}>
                      <div
                        role="radio"
                        aria-checked={selected}
                        aria-disabled={!ok}
                        tabIndex={ok ? 0 : -1}
                        onClick={() => ok && choose(a.id)}
                        onKeyDown={(e) => ok && (e.key === "Enter" || e.key === " ") && (e.preventDefault(), choose(a.id))}
                        className={`flex gap-3 rounded-[12px] border p-4 ${selected ? "border-blue bg-blue-tint/40 ring-1 ring-blue" : "border-border"} ${ok ? "cursor-pointer hover:border-navy" : "opacity-70"}`}
                      >
                        <span className={`mt-0.5 grid size-5 flex-none place-items-center rounded-full border-2 ${selected ? "border-blue bg-blue text-white" : "border-border"}`} aria-hidden="true">
                          {selected && <Check size={12} />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-2">
                            <strong className="text-[15px] text-navy">{a.fullName}</strong>
                            <span className="rounded-full bg-surface-soft px-2 py-0.5 text-xs font-medium text-navy">{a.label}</span>
                          </span>
                          <AddressText address={a} />
                          {!ok && (
                            <span className="mt-1 block text-xs font-semibold text-orange-text">
                              We can’t take online orders for PIN {a.pincode} yet. Call or WhatsApp the shop to order.
                            </span>
                          )}
                        </span>
                        <button type="button" onClick={(e) => { e.stopPropagation(); setEditing(a); }} className="-mt-3 -mr-3 grid size-11 flex-none place-items-center rounded-full text-blue hover:bg-white" aria-label={`Edit address for ${a.fullName}`}>
                          <Pencil size={16} aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
              {!listAll && (
                <button type="button" onClick={() => setChoosing(true)} className="mt-1 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-blue hover:underline">
                  <MapPin size={15} aria-hidden="true" /> Deliver to a different address
                </button>
              )}
              {listAll && addresses.length < 10 && (
                <button type="button" onClick={() => setAdding(true)} className="mt-1 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-blue hover:underline">
                  <Plus size={15} /> Add a new address
                </button>
              )}
              {area && (
                <p className="mt-4 flex items-start gap-2 rounded-[12px] bg-surface-soft p-3 text-sm">
                  <MapPin size={16} className="mt-0.5 flex-none text-blue" aria-hidden="true" />
                  <span>
                    <strong className="text-navy">Delivery area: {area.name}</strong>
                    <span className="block text-text-muted">{areaTerms(area)}</span>
                  </span>
                </p>
              )}
            </>
          )}
        </section>

        {/* 2. Items */}
        <section className={card} aria-labelledby="step-items">
          <div className="flex items-center justify-between gap-3">
            <h2 id="step-items" className={stepTitle}>
              <span className={stepNo}>2</span> Items
            </h2>
            <Link href="/cart" className="tap relative text-sm font-semibold text-blue hover:underline">
              Edit bag
            </Link>
          </div>
          <p className="mt-1 text-xs text-text-muted" role="status">
            {checkStatus === "checking" ? "Checking current prices and stock…" : checkStatus === "error" ? "We couldn’t check current prices. " : "Prices and stock checked just now."}
            {checkStatus === "error" && (
              <button type="button" onClick={() => check()} className="tap relative font-semibold text-blue hover:underline">
                Try again
              </button>
            )}
          </p>
          {showItems ? (
            <ul className="mt-2 divide-y divide-border">
              {lines.map((line) => (
                <li key={line.key}>
                  <CartLineRow line={line} change={changes[line.key] ?? null} compact />
                </li>
              ))}
            </ul>
          ) : (
            <button type="button" onClick={() => setItemsOpen(true)} aria-expanded={false} className="mt-3 flex w-full items-center gap-3 rounded-[12px] border border-border p-3 text-left hover:border-navy">
              <span className="flex flex-none -space-x-3 max-[560px]:space-x-0">
                {lines.slice(0, 3).map((l) => (
                  <span key={l.key} className="relative size-11 max-[560px]:[&:nth-child(n+2)]:hidden overflow-hidden rounded-[10px] border-2 border-white bg-surface-soft">
                    <StoreImage src={productImage(l.product)} alt="" sizes="44px" className="object-contain p-1 mix-blend-multiply" />
                  </span>
                ))}
              </span>
              <span className="min-w-0 flex-1 text-sm">
                <span className="line-clamp-1 font-semibold text-navy">{lines[0].product.name}</span>
                <span className="text-text-muted">{lines.length > 1 ? `and ${lines.length - 1} more · ` : ""}{count} {count === 1 ? "piece" : "pieces"}</span>
              </span>
              <span className="inline-flex flex-none items-center gap-1 text-sm font-semibold text-blue">
                <span className="max-[560px]:sr-only">Show items</span> <ChevronDown size={16} aria-hidden="true" />
              </span>
            </button>
          )}
        </section>

        {/* 3. Payment */}
        <section className={card} aria-labelledby="step-payment">
          <h2 id="step-payment" className={stepTitle}>
            <span className={stepNo}>3</span> Payment
          </h2>
          <p className="mt-3 flex items-center gap-3 rounded-[12px] border border-blue bg-blue-tint/40 p-4 text-sm">
            <Wallet size={20} className="flex-none text-blue" aria-hidden="true" />
            <span>
              <strong className="block text-navy">Cash on Delivery</strong>
              <span className="text-text-muted">Pay in cash when your order arrives. Online payment is not available.</span>
            </span>
          </p>
        </section>
      </div>

      {/* Summary */}
      <aside className="sticky top-36 rounded-[14px] border border-border bg-white p-5 max-[960px]:static" aria-label="Order summary">
        <h2 className="font-heading text-lg font-bold text-navy">Order summary</h2>
        {offers.enabled && (
          <CouponBox
            offers={offers.coupons.filter((offer) => offer.code !== refused?.code)}
            subtotalPaise={totals.subtotalPaise}
            code={code}
            discountPaise={discountPaise}
            checking={checkingTotal}
            problem={couponProblem}
            disabled={busy}
            onApply={chooseCoupon}
            onRemove={() => chooseCoupon("")}
          />
        )}
        <dl className="mt-3 grid gap-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-text-muted">Subtotal ({count} {count === 1 ? "item" : "items"})</dt>
            <dd className="font-semibold text-navy">{money(totals.subtotalPaise)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-text-muted">Delivery</dt>
            <dd className="font-semibold text-navy">{totals.deliveryChargePaise === null ? "Choose an address" : totals.deliveryChargePaise === 0 ? "Free" : money(totals.deliveryChargePaise)}</dd>
          </div>
          {code && !couponProblem && (discountPaise !== null || checkingTotal) && (
            <div className="flex justify-between gap-3">
              <dt className="min-w-0 break-all text-text-muted">Coupon {code}</dt>
              <dd className="flex-none font-semibold text-navy">{discountPaise === null ? "Checking…" : `−${money(discountPaise)}`}</dd>
            </div>
          )}
          <div className="mt-2 flex justify-between border-t border-border pt-3 text-base">
            <dt className="font-semibold text-navy">Total to pay on delivery</dt>
            <dd className="font-heading font-extrabold text-navy">{totals.totalPaise === null ? "—" : money(totals.totalPaise)}</dd>
          </div>
        </dl>
        {area && !q?.data && !q?.error && <p className="mt-2 text-xs text-text-muted">Getting the exact total from the shop…</p>}
        {q?.data?.delivery.amountToFreeDeliveryPaise ? (
          <p className="mt-2 text-xs text-text-muted">Add {money(q.data.delivery.amountToFreeDeliveryPaise)} more for free delivery to {area?.name}.</p>
        ) : null}
        {q?.data && q.data.delivery.customItems.length > 0 && (
          <p className="mt-2 text-xs text-text-muted">
            Includes a separate delivery charge for {q.data.delivery.customItems.map((i) => `${i.productName} (${money(i.chargePaise)})`).join(", ")}.
          </p>
        )}
        {blockers.length > 0 && (
          <ul className="mt-4 grid gap-1.5 rounded-[12px] bg-orange-tint p-3 text-sm">
            {blockers.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        )}
        {error && (
          <p role="alert" className="mt-4 rounded-[12px] bg-[#fff3ef] p-3 text-sm text-[#8f2f21]">
            {error.message}
          </p>
        )}
        {demo && <p className="mt-4 rounded-[12px] bg-orange-tint p-3 text-sm">This is the sample store. Orders can’t be placed.</p>}
        {!address && !addressesLoading && !areasLoading && <p className="mt-4 text-center text-sm font-semibold text-navy">Add a delivery address to place your order.</p>}
        <button
          id="place-order"
          type="button"
          onClick={placeOrder}
          disabled={!canPlace}
          className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-orange text-[15px] font-semibold text-navy transition-colors enabled:hover:bg-orange-hover disabled:bg-surface-soft disabled:text-text-muted disabled:opacity-100"
        >
          <Lock size={16} aria-hidden="true" />
          {placeLabel}
        </button>
        <p className="mt-3 text-center text-xs leading-[1.6] text-text-muted">
          The shop confirms prices, stock and the delivery charge when the order is placed. You pay only when it arrives.
        </p>
        {account && <p className="mt-3 text-center text-xs text-text-muted">Ordering as {account.email}</p>}
      </aside>
      <PlaceOrderBar total={totals.totalPaise} label={placeLabel} disabled={!canPlace} onPlace={placeOrder} />
    </div>
  );
}

/** Phones: the total and "Place order" stay in reach while the summary with its own button is further down. */
function PlaceOrderBar({ total, label, disabled, onPlace }: { total: number | null; label: string; disabled: boolean; onPlace: () => void }) {
  const [show, setShow] = useState(false);
  const observer = useRef<IntersectionObserver | null>(null);
  useEffect(() => {
    const target = document.getElementById("place-order");
    if (!target) return;
    observer.current = new IntersectionObserver(([entry]) => setShow(!entry.isIntersecting && entry.boundingClientRect.top > 0), { rootMargin: "0px 0px -80px 0px" });
    observer.current.observe(target);
    return () => observer.current?.disconnect();
  }, []);
  return (
    <Presence show={show && total !== null}>
      {(visible) => (
        <div className={`fixed inset-x-0 bottom-0 z-40 flex items-center gap-4 border-t border-border bg-white px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] transition-opacity duration-200 min-[901px]:hidden ${visible ? "opacity-100" : "opacity-0"}`}>
          <p className="min-w-0 flex-1 text-xs text-text-muted">
            Pay on delivery
            <strong className="block font-heading text-lg leading-tight text-navy">{money(total ?? 0)}</strong>
          </p>
          <button type="button" onClick={onPlace} disabled={disabled} className="inline-flex h-12 flex-none items-center gap-2 rounded-full bg-orange px-6 text-[15px] font-semibold text-navy disabled:bg-surface-soft disabled:text-text-muted disabled:opacity-100">
            <Lock size={16} aria-hidden="true" /> {label}
          </button>
        </div>
      )}
    </Presence>
  );
}

/** Asks the backend for the exact total whenever the bag, address, area or coupon changes (debounced). */
function useQuote(key: string, areaId: string | undefined, pincode: string | undefined, lines: CartLine[], couponCode: string) {
  const [state, setState] = useState<{ key: string; data: CheckoutQuote | null; error: string | null }>({ key: "", data: null, error: null });
  const [snapshot, setSnapshot] = useState({ key, areaId, pincode, lines, couponCode });
  if (snapshot.key !== key) setSnapshot({ key, areaId, pincode, lines, couponCode });
  useEffect(() => {
    if (!snapshot.key || !snapshot.areaId) return;
    const controller = new AbortController();
    const ask = (code: string) =>
      api<CheckoutQuote>(
        "/api/checkout/quote",
        "POST",
        {
          deliveryAreaId: snapshot.areaId,
          pincode: snapshot.pincode,
          items: snapshot.lines.map((l) => ({ productId: l.product.id, ...(l.variant ? { variantId: l.variant.id } : {}), quantity: l.quantity })),
          ...(code ? { couponCode: code } : {}),
        },
        controller.signal,
      );
    const timer = window.setTimeout(() => {
      ask(snapshot.couponCode)
        .catch(async (e) => {
          // Too many wrong codes: the customer can still order, without a coupon.
          if (!snapshot.couponCode || !(e instanceof ApiError) || e.status !== 429) throw e;
          return { ...(await ask("")), coupon: { code: snapshot.couponCode, applied: false, discountPaise: 0, problem: { reason: "TOO_MANY_TRIES", message: e.message } } };
        })
        .then((data) => setState({ key: snapshot.key, data, error: null }))
        .catch((e) => !controller.signal.aborted && setState({ key: snapshot.key, data: null, error: e instanceof Error ? e.message : "We couldn’t get the total." }));
    }, 300);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [snapshot]);
  return state;
}
