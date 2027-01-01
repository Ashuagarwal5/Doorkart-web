import { Check, CircleX } from "lucide-react";
import { ORDER_STEPS, formatDateTime, orderLabel, stepIndex } from "@/lib/order-status";
import type { PublicOrder } from "@/lib/account-types";

/** Progress of an order (a replacement starts at Confirmed): only real status changes from the shop, with their times. No estimated delivery times. */
export function OrderProgress({ order }: { order: Pick<PublicOrder, "orderStatus" | "statusHistory" | "replacementFor"> }) {
  const steps = order.replacementFor ? ORDER_STEPS.slice(1) : ORDER_STEPS;
  const step = stepIndex(order.orderStatus) - (ORDER_STEPS.length - steps.length);
  const history = order.statusHistory || [];
  const when = (status: string) => history.find((h) => h.status === status)?.createdAt;
  if (order.orderStatus === "CANCELLED" || order.orderStatus === "DELIVERY_FAILED")
    return (
      <p className="mt-3 flex items-start gap-2 text-sm">
        <CircleX size={18} className="mt-0.5 flex-none text-text-muted" aria-hidden="true" />
        <span>
          <strong className="text-navy">{orderLabel(order.orderStatus)}</strong>
          {when(order.orderStatus) && <span className="text-text-muted"> · {formatDateTime(when(order.orderStatus))}</span>}
          {history.at(-1)?.note && <span className="block text-text-muted">{history.at(-1)!.note}</span>}
        </span>
      </p>
    );
  return (
    <ol className={`mt-4 grid gap-2 max-[640px]:grid-cols-1 max-[640px]:gap-0 ${order.replacementFor ? "grid-cols-4" : "grid-cols-5"}`}>
      {steps.map((s, i) => {
        const done = i <= step;
        return (
          <li key={s} className="relative flex gap-3 max-[640px]:pb-4 min-[641px]:flex-col min-[641px]:gap-2">
            <span className="flex items-center gap-2 min-[641px]:w-full">
              <span className={`grid size-7 flex-none place-items-center rounded-full text-xs font-bold ${done ? "bg-blue text-white" : "border-2 border-border bg-white text-text-muted"}`} aria-hidden="true">
                {done ? <Check size={14} /> : i + 1}
              </span>
              {i < steps.length - 1 && <span className={`h-0.5 flex-1 rounded max-[640px]:hidden ${i < step ? "bg-blue" : "bg-border"}`} aria-hidden="true" />}
            </span>
            <span className="text-sm">
              <span className={`block font-semibold ${done ? "text-navy" : "text-text-muted"}`}>{orderLabel(s)}</span>
              {when(s) && <span className="text-xs text-text-muted">{formatDateTime(when(s))}</span>}
              <span className="sr-only">{done ? "done" : "not yet"}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
