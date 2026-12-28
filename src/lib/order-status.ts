// Customer-facing words for order and return states. Pure (unit-tested); no invented delivery times.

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
