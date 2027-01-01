import { PackageOpen } from "lucide-react";
import { hasOpenBoxAtDoor } from "@/lib/delivery-code";
import type { PublicOrder } from "@/lib/account-types";

/** Under an order line that may be looked at at the door. */
export const OpenBoxLabel = () => (
  <span className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-blue">
    <PackageOpen size={13} className="flex-none" aria-hidden="true" /> Open-box delivery
  </span>
);

/** What to do at the door, only while such an item is on its way. */
export function OpenBoxReminder({ order }: { order: PublicOrder }) {
  if (!hasOpenBoxAtDoor(order)) return null;
  return (
    <div className="flex items-start gap-3 rounded-[14px] bg-orange-tint p-4 text-sm text-navy">
      <PackageOpen size={20} className="mt-0.5 flex-none text-orange-text" aria-hidden="true" />
      <div>
        <p className="font-semibold">Look at the items marked open-box at the door, before you accept them{order.replacementFor ? "" : " and pay"}.</p>
        <p className="mt-1">If something is wrong, tell the delivery person{order.replacementFor ? "" : " and do not pay"}.</p>
      </div>
    </div>
  );
}
