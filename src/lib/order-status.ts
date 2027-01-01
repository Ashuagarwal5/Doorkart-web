// Customer-facing words for order, return and replacement states. Pure (unit-tested); no invented delivery times.
import type { FaultReason, ReplaceableItem, ReplacementCase, ReturnsView } from "./account-types";

export const ORDER_STEPS = ["PLACED", "CONFIRMED", "PACKED", "OUT_FOR_DELIVERY", "DELIVERED"] as const;

const ORDER_LABELS: Record<string, string> = {
  PLACED: "Placed",
  CONFIRMED: "Confirmed by the shop",
  PACKED: "Packed",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  DELIVERY_FAILED: "Delivery not completed",
};

export const orderLabel = (status: string) => ORDER_LABELS[status] || status.replaceAll("_", " ").toLowerCase();

/** Chip colours: in progress blue, done mint, stopped grey or orange. Full class strings for Tailwind. */
export function orderTone(status: string) {
  if (status === "DELIVERED") return "bg-tint-mint text-icon-mint";
  if (status === "CANCELLED") return "bg-surface-soft text-text-muted";
  if (status === "DELIVERY_FAILED") return "bg-orange-tint text-orange-text";
  return "bg-blue-tint text-blue";
}

/** Index of the current step on the progress line, or -1 for cancelled / failed orders. */
export const stepIndex = (status: string) => ORDER_STEPS.indexOf(status as (typeof ORDER_STEPS)[number]);

/** The backend lets a customer cancel only while the order is still PLACED (and nothing was paid). */
export const canCancel = (status: string, paymentStatus: string) => status === "PLACED" && paymentStatus === "PENDING";

const PAYMENT_LABELS: Record<string, string> = {
  PENDING: "To pay on delivery",
  COLLECTED: "Paid",
  REFUNDED: "Refunded",
};
/** A cancelled order that was never paid has nothing to pay, whatever its payment state says. */
export const paymentLabel = (status: string, orderStatus = "") =>
  status === "PENDING" && orderStatus === "CANCELLED" ? "Nothing to pay" : PAYMENT_LABELS[status] || status.replaceAll("_", " ").toLowerCase();

export const RETURN_REASONS = [
  { value: "DAMAGED", label: "Damaged or broken" },
  { value: "WRONG_ITEM", label: "Wrong item sent" },
  { value: "NOT_AS_DESCRIBED", label: "Not as described" },
  { value: "NO_LONGER_NEEDED", label: "No longer needed" },
  { value: "OTHER", label: "Other reason" },
] as const;

export const reasonLabel = (reason: string | null) => RETURN_REASONS.find((r) => r.value === reason)?.label || "Return";

const RETURN_LABELS: Record<string, string> = {
  REQUESTED: "Waiting for the shop",
  APPROVED: "Approved",
  REJECTED: "Not approved",
  COMPLETED: "Completed",
  WITHDRAWN: "Withdrawn by you",
};
export const returnLabel = (status: string) => RETURN_LABELS[status] || status.toLowerCase();

const GOODS_LABELS: Record<string, string> = {
  NOT_NEEDED: "No need to send the item back",
  WAITING: "The shop will arrange a pickup",
  PICKUP_SCHEDULED: "Pickup scheduled",
  PICKED_UP: "Picked up",
  RECEIVED: "Received at the shop",
};
export const goodsLabel = (stage: string) => GOODS_LABELS[stage] || stage.toLowerCase();

const shopDate = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
const shopDateTime = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
export const formatDate = (value: string | null | undefined) => {
  const d = value ? new Date(value) : null;
  return d && !Number.isNaN(d.getTime()) ? shopDate.format(d) : "";
};
export const formatDateTime = (value: string | null | undefined) => {
  const d = value ? new Date(value) : null;
  return d && !Number.isNaN(d.getTime()) ? shopDateTime.format(d) : "";
};
/** A shop day key (YYYY-MM-DD) shown as a date, without time-zone shifts. */
export const formatDay = (key: string | null | undefined) => {
  const m = key?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? shopDate.format(new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], 6))) : "";
};

// ---- Replacements of faulty items ----

export const FAULT_REASONS: readonly { value: FaultReason; label: string }[] = [
  { value: "DAMAGED", label: "Damaged or broken" },
  { value: "DEFECTIVE", label: "Not working" },
  { value: "WRONG_ITEM", label: "Wrong item sent" },
  { value: "MISSING_PARTS", label: "Parts missing" },
  { value: "OTHER", label: "Something else is wrong" },
];
export const faultLabel = (reason: string | null) => FAULT_REASONS.find((r) => r.value === reason)?.label ?? null;

/** The backend writes its messages for the app. */
export const onlineWords = (message: string) =>
  message.replace("in the app", "online").replace("from the app", "online").replace("Pull down to refresh", "Load the page again");

export type Tone = "waiting" | "moving" | "done" | "stopped" | "problem";

const pickupText = (c: Pick<ReplacementCase, "pickupDate" | "pickupSlot">) =>
  c.pickupDate ? `The faulty item will be picked up on ${formatDay(c.pickupDate)}${c.pickupSlot ? `, ${c.pickupSlot}` : ""}.` : null;

/** Where a replacement stands. A stage this version does not know reads "In progress". */
export function describeReplacement(
  c: Pick<ReplacementCase, "stage" | "mode" | "goodsStage" | "pickupDate" | "pickupSlot" | "rejectionReason" | "canWithdraw">,
): { label: string; tone: Tone; text: string } {
  const swap =
    c.mode === "SWAP" && (c.goodsStage === "WAITING" || c.goodsStage === "PICKUP_SCHEDULED")
      ? " It is swapped at your door: keep the faulty item ready, with everything that came with it."
      : "";
  switch (c.stage) {
    case "REQUESTED":
      return {
        label: "Waiting for the shop",
        tone: "waiting",
        text: c.canWithdraw ? "The shop will review your request and may call you. You can withdraw it until the shop decides." : "The shop is reviewing this replacement.",
      };
    case "WITHDRAWN":
      return { label: "Withdrawn", tone: "stopped", text: "You withdrew this request." };
    case "REJECTED":
      return {
        label: "Not accepted",
        tone: "problem",
        text: c.rejectionReason ? `The shop could not replace this: ${c.rejectionReason}` : "The shop could not replace this. Please call the shop if you have questions.",
      };
    case "WAITING_FOR_STOCK":
      return { label: "Waiting for stock", tone: "waiting", text: ["The shop will send you a good one as soon as it is back in stock.", pickupText(c)].filter(Boolean).join(" ") };
    case "COLLECTING":
      return {
        label: c.pickupDate ? "Pickup planned" : "Approved",
        tone: "moving",
        text: `${pickupText(c) ?? "The shop will contact you to pick up the faulty item."} Once the shop has checked it, a good one is sent to you.`,
      };
    case "CHECKING":
      return { label: "Being checked", tone: "moving", text: "The shop has the faulty item and is checking it. Then a good one is sent to you." };
    case "PREPARING":
      return { label: "Being prepared", tone: "moving", text: `The shop is getting a good one ready for you.${swap}` };
    case "ON_THE_WAY":
      return { label: "On the way", tone: "moving", text: `A good one is on its way. There is nothing to pay.${swap}` };
    case "NOT_DELIVERED":
      return { label: "Not delivered", tone: "problem", text: "The replacement could not be handed over. The shop will send it again or call you." };
    case "REPLACED":
      return { label: "Replaced", tone: "done", text: "You have the replacement. There was nothing to pay." };
    default:
      return { label: "In progress", tone: "moving", text: "The shop is working on this replacement. Please call the shop if you have questions." };
  }
}

/** Whether the shop may still move this replacement on, so a copy on screen can go out of date. */
export const isOpenReplacement = (c: Pick<ReplacementCase, "stage">) => !["WITHDRAWN", "REJECTED", "REPLACED"].includes(c.stage);

/** The line under an item in the request form: how many and until when, or why it cannot be chosen. */
export function replaceableNote(item: ReplaceableItem): string {
  if (item.blockedReason === "NONE_LEFT") return "Already returned or replaced.";
  if (item.blockedReason === "LIMIT_REACHED") return "Already replaced twice. Please call the shop, so they can put it right.";
  if (item.blockedReason === "WINDOW_CLOSED") return `The time to replace this ended${item.lastDay ? ` on ${formatDay(item.lastDay)}` : ""}. If something is wrong, please call the shop.`;
  if (item.blockedReason || item.replaceableQuantity < 1) return "This item cannot be replaced online. If something is wrong, please call the shop.";
  const have = item.isReplacement ? `A replacement you received (${item.purchasedQuantity})` : `You bought ${item.purchasedQuantity}`;
  const left = item.replaceableQuantity < item.purchasedQuantity ? `, ${item.replaceableQuantity} left to replace` : "";
  return `${have}${left}${item.lastDay ? ` · ask by ${formatDay(item.lastDay)}` : ""}`;
}

/** How to get money back instead: a return online only when every item concerned allows it. Before choosing, one is enough to point the way. */
export function refundInstead(items: readonly Pick<ReplaceableItem, "orderItemId" | "refundBy">[], chosen: readonly string[]): "RETURN" | "CALL_SHOP" {
  const byReturn = (id: string) => items.find((i) => i.orderItemId === id)?.refundBy === "RETURN";
  return (chosen.length ? chosen.every(byReturn) : items.some((i) => i.refundBy === "RETURN")) ? "RETURN" : "CALL_SHOP";
}

/**
 * Why a new return cannot be sent, when the order page should say it. Not when a replacement can be asked for (its
 * form says how to get money back), and not "a return is in progress" when the open case is a replacement.
 */
export function returnBlockedMessage(returns: ReturnsView, canReplace: boolean): string | null {
  const { canRequest, blockedReason, message } = returns.eligibility;
  if (canRequest || canReplace || !message) return null;
  if (blockedReason === "RETURN_OPEN" && !returns.cases.some((c) => c.status === "REQUESTED" || c.status === "APPROVED")) return null;
  return onlineWords(message);
}
