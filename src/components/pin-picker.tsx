"use client";
// "Deliver to · Enter PIN": checks a PIN code against the shop's real delivery areas (GET /delivery-areas).
// Only what the API says is shown: area name, delivery charge, minimum order and free-delivery threshold.
// No delivery times are promised. The PIN is remembered on this device only.
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { MapPin, X } from "lucide-react";
import { storeRequest } from "@/lib/client-api";
import { money } from "@/lib/format";
import { useShopInfo } from "./shop-info";

interface Area {
  id: string;
  name: string;
  pincode: string | null;
  deliveryChargePaise: number;
  minimumOrderPaise: number | null;
  freeDeliveryThresholdPaise: number | null;
}

const KEY = "doorkart.web.pin";
const subscribers = new Set<() => void>();
const readPin = () => {
  try {
    const v = localStorage.getItem(KEY) || "";
    return /^\d{6}$/.test(v) ? v : "";
  } catch {
    return "";
  }
};
const writePin = (v: string) => {
  try {
    if (v) localStorage.setItem(KEY, v);
    else localStorage.removeItem(KEY);
  } catch {}
  subscribers.forEach((fn) => fn());
};
const subscribe = (fn: () => void) => {
  subscribers.add(fn);
  return () => subscribers.delete(fn);
};

export function PinPicker({ compact = false, tone = "light" }: { compact?: boolean; tone?: "light" | "dark" }) {
  const pin = useSyncExternalStore(subscribe, readPin, () => "");
  const shop = useShopInfo();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [areas, setAreas] = useState<Area[] | null>(null);
  const [error, setError] = useState("");
  const panel = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open || areas) return;
    const controller = new AbortController();
    storeRequest("/delivery-areas", { signal: controller.signal })
      .then((data: Area[]) => setAreas(Array.isArray(data) ? data : []))
      .catch(() => !controller.signal.aborted && setError("We couldn’t load delivery areas just now."));
    return () => controller.abort();
  }, [open, areas]);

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

  const match = pin && areas ? areas.find((a) => a.pincode === pin) : null;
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
          className="absolute top-full left-0 z-[60] mt-2 w-[min(340px,calc(100vw-32px))] rounded-[14px] border border-border bg-white p-4 text-left text-text shadow-lift max-[560px]:fixed max-[560px]:inset-x-4 max-[560px]:top-28 max-[560px]:mt-0 max-[560px]:w-auto"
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
              if (/^\d{6}$/.test(draft)) writePin(draft);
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
            <button type="submit" disabled={draft.length !== 6} className="h-11 rounded-full bg-blue px-5 text-sm font-semibold text-white enabled:hover:bg-blue-hover">
              Check
            </button>
          </form>
          <div className="mt-3 text-sm leading-[1.6]" aria-live="polite">
            {error ? (
              <p className="text-text-muted">{error}</p>
            ) : !pin ? (
              <p className="text-text-muted">We deliver from our own shop to nearby areas. Enter your PIN to check.</p>
            ) : !areas ? (
              <p className="text-text-muted">Checking…</p>
            ) : match ? (
              <p>
                <strong className="text-navy">We deliver to {match.name} ({pin}).</strong>{" "}
                <span className="text-text-muted">
                  {match.deliveryChargePaise === 0 ? "Free delivery." : `Delivery ${money(match.deliveryChargePaise)}.`}
                  {match.freeDeliveryThresholdPaise ? ` Free on orders over ${money(match.freeDeliveryThresholdPaise)}.` : ""}
                  {match.minimumOrderPaise ? ` Minimum order ${money(match.minimumOrderPaise)}.` : ""}
                </span>
              </p>
            ) : (
              <p className="text-text-muted">
                We couldn’t confirm {pin} online. Some areas are listed by name only, so{" "}
                <a className="font-semibold text-blue hover:underline" href={`tel:+91${shop.phone}`}>
                  call the shop
                </a>{" "}
                and we’ll tell you.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
