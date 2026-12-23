"use client";
// "Deliver to · Enter PIN": asks the backend whether the shop delivers to a PIN code (the same check as checkout).
// Only what it answers is shown: area name, delivery charge, minimum order and free-delivery amount.
// No delivery times are promised.
import { useEffect, useRef, useState } from "react";
import { MapPin, X } from "lucide-react";
import { money } from "@/lib/format";
import { choosePin, useDelivery, validPin } from "./delivery-store";
import { useShopInfo } from "./shop-info";

/** The backend's answer for the chosen PIN, in words. */
export function DeliveryAnswer() {
  const { pin, status, check } = useDelivery();
  const shop = useShopInfo();
  const area = check?.area;
  if (!pin) return <p className="text-text-muted">We deliver from our own shop to nearby areas. Enter your PIN to check.</p>;
  if (status === "checking") return <p className="text-text-muted">Checking…</p>;
  if (status === "error") return <p className="text-text-muted">We couldn’t check {pin} just now. Please try again.</p>;
  if (area)
    return (
      <p>
        <strong className="text-navy">
          We deliver to {area.name} ({pin}).
        </strong>{" "}
        <span className="text-text-muted">
          {area.deliveryChargePaise === 0 ? "Free delivery." : `Delivery ${money(area.deliveryChargePaise)}.`}
          {area.freeDeliveryThresholdPaise && area.deliveryChargePaise > 0 ? ` Free from ${money(area.freeDeliveryThresholdPaise)}.` : ""}
          {area.minimumOrderPaise ? ` Minimum order ${money(area.minimumOrderPaise)}.` : ""}
          {check.pinRequired ? " The shop confirms your exact address by phone." : ""}
        </span>
      </p>
    );
  return (
    <p className="text-text-muted">
      We don’t take online orders for {pin} yet.{" "}
      <a className="font-semibold text-blue hover:underline" href={`tel:+91${shop.phone}`}>
        Call the shop
      </a>{" "}
      to ask about your area.
    </p>
  );
}

export function PinPicker({ compact = false, tone = "light", align = "left" }: { compact?: boolean; tone?: "light" | "dark"; align?: "left" | "right" }) {
  const { pin } = useDelivery();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const panel = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    const onClick = (e: MouseEvent) => {
      if (!panel.current?.contains(e.target as Node) && !button.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  const pill =
    tone === "dark"
      ? "bg-white/10 text-white hover:bg-white/20"
      : "bg-surface-soft text-navy hover:bg-blue-tint";

  return (
    <div className="relative">
      <button
        ref={button}
        type="button"
        onClick={() => {
          setDraft(pin);
          setOpen((v) => !v);
        }}
        aria-expanded={open}
        aria-haspopup="dialog"
        className={`inline-flex h-10 items-center gap-1.5 rounded-full px-3.5 text-[13px] whitespace-nowrap transition-colors ${pill}`}
      >
        <MapPin size={15} aria-hidden="true" className={tone === "dark" ? "text-orange" : "text-blue"} />
        {!compact && <span className={tone === "dark" ? "text-white/75" : "text-text-muted"}>Deliver to ·</span>}
        <span className="font-semibold">{pin || "Enter PIN"}</span>
      </button>
      {open && (
        <div
          ref={panel}
          role="dialog"
          aria-label="Check delivery to your PIN code"
          className={`absolute top-full ${align === "right" ? "right-0" : "left-0"} z-[60] mt-2 w-[min(340px,calc(100vw-32px))] rounded-[14px] border border-border bg-white p-4 text-left text-text shadow-lift max-[560px]:fixed max-[560px]:inset-x-4 max-[560px]:top-28 max-[560px]:mt-0 max-[560px]:w-auto`}
        >
          <div className="flex items-start justify-between gap-3">
            <p className="font-heading text-base font-bold text-navy">Where should we deliver?</p>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="-mt-1 -mr-1 grid size-8 place-items-center rounded-full hover:bg-surface-soft">
              <X size={16} />
            </button>
          </div>
          <form
            className="mt-3 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              choosePin(draft);
            }}
          >
            <input
              autoFocus
              inputMode="numeric"
              autoComplete="postal-code"
              maxLength={6}
              value={draft}
              onChange={(e) => setDraft(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="6-digit PIN code"
              aria-label="PIN code"
              className="h-11 min-w-0 flex-1 rounded-full border border-border bg-surface-soft px-4 text-[15px] outline-none focus:border-blue"
            />
            <button type="submit" disabled={!validPin(draft)} className="h-11 rounded-full bg-blue px-5 text-sm font-semibold text-white enabled:hover:bg-blue-hover">
              Check
            </button>
          </form>
          <div className="mt-3 text-sm leading-[1.6]" aria-live="polite">
            <DeliveryAnswer />
          </div>
        </div>
      )}
    </div>
  );
}
