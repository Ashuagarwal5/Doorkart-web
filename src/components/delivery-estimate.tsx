"use client";
// Delivery line for the bag: the shop's real charge for the chosen PIN, and how much more earns free delivery.
// Without a PIN, or when a product has its own delivery charge, it says so instead of guessing.
import { PinPicker } from "./pin-picker";
import { useDelivery } from "./delivery-store";
import { hasOwnDeliveryCharge, estimate, type CartLine } from "@/lib/cart";
import { money } from "@/lib/format";

export function DeliveryEstimate({ lines, showTotal = false }: { lines: CartLine[]; showTotal?: boolean }) {
  const { pin, status, check } = useDelivery();
  const area = check?.area ?? null;
  const own = hasOwnDeliveryCharge(lines);
  const sums = estimate(lines, area);
  const threshold = area?.freeDeliveryThresholdPaise ?? null;
  const showProgress = !own && area && threshold !== null && area.deliveryChargePaise > 0;
  return (
    <div className="grid gap-3 text-sm">
      <div className="flex items-center justify-between gap-3">
        <span className="text-text-muted">Delivery{area ? ` to ${area.name}` : ""}</span>
        {!pin ? (
          <PinPicker compact align="right" />
        ) : (
          <span className="text-right font-semibold text-navy">
            {status === "checking" ? (
              "Checking…"
            ) : own && area ? (
              "Shown at checkout"
            ) : area ? (
              sums.deliveryChargePaise === 0 ? (
                "Free"
              ) : (
                money(sums.deliveryChargePaise)
              )
            ) : (
              <PinPicker compact align="right" />
            )}
          </span>
        )}
      </div>
      {status === "done" && check && !check.serviceable && <p className="rounded-[12px] bg-orange-tint p-3 text-text">{check.message}</p>}
      {showProgress && (
        <div>
          <p className={sums.toFreeDeliveryPaise === 0 ? "font-semibold text-icon-mint" : "text-text"}>
            {sums.toFreeDeliveryPaise === 0 ? (
              "You’ve got free delivery."
            ) : (
              <>
                Add <strong className="text-navy">{money(sums.toFreeDeliveryPaise)}</strong> more for free delivery.
              </>
            )}
          </p>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-border" aria-hidden="true">
            <div
              className="h-full rounded-full bg-icon-mint transition-[width] duration-300"
              style={{ width: `${Math.min(100, (sums.subtotalPaise / threshold) * 100)}%` }}
            />
          </div>
        </div>
      )}
      {sums.minimumShortPaise > 0 && area && (
        <p className="rounded-[12px] bg-orange-tint p-3 text-text">
          The minimum order for {area.name} is {money(area.minimumOrderPaise)}. Add {money(sums.minimumShortPaise)} more to order.
        </p>
      )}
      {showTotal && area && !own && (
        <div className="flex items-baseline justify-between border-t border-border pt-3">
          <span className="font-semibold text-navy">Total</span>
          <strong className="font-heading text-xl text-navy">{money(sums.totalPaise)}</strong>
        </div>
      )}
    </div>
  );
}
