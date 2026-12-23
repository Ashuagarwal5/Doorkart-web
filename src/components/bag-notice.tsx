"use client";
// Small confirmation after adding from a product card, so browsing isn't interrupted by the bag drawer.
// On phones it sits under the header, where it doesn't cover the card's own − 1 + control.
import { useEffect } from "react";
import { Check } from "lucide-react";
import { useCart } from "./store-provider";
import { Presence } from "./transition";

export function BagNotice() {
  const { notice, dismissNotice, openCart, drawerOpen } = useCart();
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(dismissNotice, 4000);
    return () => window.clearTimeout(timer);
  }, [notice, dismissNotice]);
  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 top-[104px] z-[70] flex justify-center min-[901px]:inset-x-auto min-[901px]:top-auto min-[901px]:right-6 min-[901px]:bottom-6">
      <Presence show={!!notice && !drawerOpen}>
        {(visible) => (
          <div className={`pointer-events-auto flex w-full max-w-[400px] items-center gap-3 rounded-[14px] bg-navy py-2.5 pr-2.5 pl-4 text-sm text-white shadow-lift transition-[transform,opacity] duration-200 ${visible ? "translate-y-0 opacity-100" : "-translate-y-3 opacity-0 min-[901px]:translate-y-3"}`}>
            {notice && "message" in notice ? (
              <span className="min-w-0 flex-1 py-1.5">{notice.message}</span>
            ) : (
              <>
                <Check size={18} className="flex-none text-orange" aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate">
                  Added <strong className="font-semibold">{notice?.name}</strong>
                </span>
                <button type="button" onClick={openCart} className="h-9 flex-none rounded-full bg-white px-4 text-[13px] font-semibold text-navy hover:bg-blue-tint">
                  View bag
                </button>
              </>
            )}
          </div>
        )}
      </Presence>
    </div>
  );
}
