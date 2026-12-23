import type { OfferedCoupon } from "./account-types";
import { money } from "./format.js";

const dayFormat = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric" });

/** A code as the backend stores it. Anything typed is sent, shortened to what it accepts. */
export const cleanCode = (typed: unknown) => (typeof typed === "string" ? typed.trim().toUpperCase().slice(0, 40) : "");

/** "₹50 off" or "10% off, up to ₹100". */
export const offerTitle = (c: OfferedCoupon) => (c.type === "AMOUNT" ? `${money(c.amountPaise ?? 0)} off` : `${c.percent}% off, up to ${money(c.maxDiscountPaise ?? 0)}`);

/** The conditions, with the coupon's real last day. */
export const offerTerms = (c: OfferedCoupon) =>
  [
    c.minimumOrderPaise > 0 && `On items worth ${money(c.minimumOrderPaise)} or more`,
    c.firstOrderOnly && "First order only",
    `Until ${dayFormat.format(new Date(`${c.endsOn}T12:00:00+05:30`))}`,
  ]
    .filter(Boolean)
    .join(" · ");

/** Coupons the bag already qualifies for come first; otherwise the shop's order stays. */
export const sortOffers = (coupons: OfferedCoupon[], subtotalPaise: number) =>
  [...coupons].sort((a, b) => Number(a.minimumOrderPaise > subtotalPaise) - Number(b.minimumOrderPaise > subtotalPaise));
