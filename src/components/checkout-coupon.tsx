"use client";
import { useEffect, useId, useState, type FormEvent } from "react";
import { TicketPercent, X } from "lucide-react";
import { api } from "./session";
import { money } from "@/lib/format";
import { cleanCode, offerTerms, offerTitle, sortOffers } from "@/lib/coupons";
import type { OfferedCoupon } from "@/lib/account-types";

/** The coupons on offer to this customer. `enabled` stays false until the shop's backend says it has coupons. */
export function useOffers(active: boolean) {
  const [state, setState] = useState<{ enabled: boolean; coupons: OfferedCoupon[] }>({ enabled: false, coupons: [] });
  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    // Without an answer checkout works as always, just without the coupon box.
    api<{ enabled: boolean; coupons: OfferedCoupon[] }>("/api/checkout/coupons", "GET", undefined, controller.signal).then(setState, () => {});
    return () => controller.abort();
  }, [active]);
  return state;
}

const FIRST_OFFERS = 2;

type Props = {
  offers: OfferedCoupon[];
  subtotalPaise: number;
  /** The code the customer chose, "" for none. */
  code: string;
  /** What it takes off, once the shop has confirmed it. */
  discountPaise: number | null;
  /** The shop is still checking the code. */
  checking: boolean;
  /** Why the code does not work. */
  problem: string | null;
  disabled: boolean;
  onApply: (code: string) => void;
  onRemove: () => void;
};

export function CouponBox({ offers, subtotalPaise, code, discountPaise, checking, problem, disabled, onApply, onRemove }: Props) {
  const inputId = useId();
  const [typed, setTyped] = useState(code);
  const [showAll, setShowAll] = useState(false);
  const isChosen = !!code && !problem;
  const sorted = sortOffers(offers, subtotalPaise);
  const shown = showAll ? sorted : sorted.slice(0, FIRST_OFFERS);

  const apply = (value: string) => {
    const next = cleanCode(value);
    if (!next || disabled) return;
    setTyped(next);
    onApply(next);
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    apply(typed);
  };

  return (
    <div className="mt-4 border-b border-border pb-4">
      <p role="status" className="sr-only">
        {isChosen && discountPaise !== null ? `Coupon ${code} applied. You save ${money(discountPaise)}.` : ""}
      </p>
      {isChosen ? (
        <div className="flex items-center gap-3 rounded-[12px] border border-blue bg-blue-tint/40 p-3">
          <TicketPercent size={20} className="flex-none text-blue" aria-hidden="true" />
          <p className="min-w-0 flex-1 text-sm">
            <strong className="block break-all text-navy">{code}</strong>
            <span className="text-text-muted">{discountPaise !== null ? `You save ${money(discountPaise)}` : checking ? "Checking your coupon…" : "Checked together with your exact total."}</span>
          </p>
          <button type="button" onClick={() => { setTyped(""); onRemove(); }} disabled={disabled} aria-label={`Remove coupon ${code}`} className="inline-flex min-h-11 flex-none items-center gap-1 px-1 text-sm font-semibold text-blue hover:underline disabled:opacity-50">
            <X size={15} aria-hidden="true" /> Remove
          </button>
        </div>
      ) : (
        <>
          <form onSubmit={submit}>
            <label htmlFor={inputId} className="text-sm font-semibold text-navy">
              Have a coupon?
            </label>
            <div className="mt-2 flex gap-2">
              <input
                id={inputId}
                value={typed}
                onChange={(e) => setTyped(e.target.value.toUpperCase())}
                placeholder="Enter code"
                maxLength={40}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                aria-invalid={problem ? true : undefined}
                aria-describedby={problem ? `${inputId}-problem` : undefined}
                className="h-11 min-w-0 flex-1 rounded-[10px] border border-border bg-white px-3 text-base text-navy placeholder:text-text-muted focus:border-blue focus:outline-none focus:ring-1 focus:ring-blue"
              />
              <button type="submit" disabled={disabled || !typed.trim()} className="h-11 flex-none rounded-full border border-navy px-5 text-sm font-semibold text-navy enabled:hover:bg-navy enabled:hover:text-white disabled:border-border disabled:text-text-muted">
                Apply
              </button>
            </div>
          </form>
          {problem && (
            <p id={`${inputId}-problem`} role="alert" className="mt-2 text-sm text-[#8f2f21]">
              {problem}
            </p>
          )}
          {shown.length > 0 && (
            <ul className="mt-3 grid gap-2" aria-label="Coupons for you">
              {shown.map((offer) => {
                const missing = offer.minimumOrderPaise - subtotalPaise;
                return (
                  <li key={offer.code} className="flex items-center gap-3 rounded-[12px] bg-surface-soft p-3">
                    <div className="min-w-0 flex-1 text-sm">
                      <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <strong className="text-navy">{offerTitle(offer)}</strong>
                        <span className="break-all rounded-[6px] border border-dashed border-navy/40 bg-white px-1.5 text-xs font-semibold text-navy">{offer.code}</span>
                      </p>
                      <p className="mt-1 text-xs text-text-muted">{offerTerms(offer)}</p>
                      {missing > 0 && <p className="mt-1 text-xs font-semibold text-orange-text">Add {money(missing)} more to use this coupon.</p>}
                    </div>
                    {missing <= 0 && (
                      <button type="button" onClick={() => apply(offer.code)} disabled={disabled} aria-label={`Apply coupon ${offer.code}`} className="min-h-11 flex-none px-1 text-sm font-semibold text-blue hover:underline disabled:opacity-50">
                        Apply
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {!showAll && sorted.length > FIRST_OFFERS && (
            <button type="button" onClick={() => setShowAll(true)} className="mt-1 min-h-11 text-sm font-semibold text-blue hover:underline">
              Show all {sorted.length} coupons
            </button>
          )}
        </>
      )}
    </div>
  );
}
