"use client";
import { useEffect, useState, type FormEvent } from "react";
import { storeRequest } from "@/lib/client-api";
import { money } from "@/lib/format";
import type { AddressInput, AddressLabel, DeliveryArea, SavedAddress } from "@/lib/account-types";

// Delivery areas (GET /delivery-areas), loaded once per page and shared.
let areasPromise: Promise<DeliveryArea[]> | null = null;
export function loadAreas(): Promise<DeliveryArea[]> {
  areasPromise ??= storeRequest("/delivery-areas")
    .then((data: DeliveryArea[]) => (Array.isArray(data) ? data : []))
    .catch((error: unknown) => {
      areasPromise = null;
      throw error;
    });
  return areasPromise;
}

export function useAreas() {
  const [state, setState] = useState<{ areas: DeliveryArea[]; error: boolean; loading: boolean }>({ areas: [], error: false, loading: true });
  useEffect(() => {
    let live = true;
    loadAreas()
      .then((areas) => live && setState({ areas, error: false, loading: false }))
      .catch(() => live && setState({ areas: [], error: true, loading: false }));
    return () => {
      live = false;
    };
  }, []);
  return state;
}

/** The backend only accepts an order when the area's PIN code equals the address PIN code. */
export const areasForPin = (areas: DeliveryArea[], pincode: string) => areas.filter((a) => a.pincode === pincode || !!a.pincodes?.includes(pincode));

export function areaTerms(area: DeliveryArea) {
  return [
    area.deliveryChargePaise === 0 ? "Free delivery" : `Delivery ${money(area.deliveryChargePaise)}`,
    area.freeDeliveryThresholdPaise ? `free over ${money(area.freeDeliveryThresholdPaise)}` : null,
    area.minimumOrderPaise ? `minimum order ${money(area.minimumOrderPaise)}` : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

const field = "grid gap-1.5 text-sm font-semibold text-navy";
const box =
  "h-11 w-full rounded-[12px] border border-border bg-white px-3.5 text-[15px] font-normal text-text outline-none placeholder:text-text-muted focus:border-blue max-[760px]:text-base";

const empty: AddressInput = {
  label: "Home",
  isDefault: false,
  fullName: "",
  phone: "",
  addressLine1: "",
  addressLine2: "",
  landmark: "",
  city: "",
  pincode: "",
  deliveryAreaId: null,
};

/**
 * Add or edit a delivery address. The delivery area is matched from the PIN code; when the shop has no area
 * for that PIN the address can still be saved, but it cannot be used for an order yet (we say so).
 */
export function AddressForm({
  initial,
  defaults,
  onSave,
  onCancel,
  submitLabel = "Save address",
}: {
  initial?: SavedAddress | null;
  defaults?: Partial<AddressInput>;
  onSave: (input: AddressInput) => Promise<void>;
  onCancel?: () => void;
  submitLabel?: string;
}) {
  const { areas, loading } = useAreas();
  const [value, setValue] = useState<AddressInput>(() => ({ ...empty, ...defaults, ...(initial || {}) }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = <K extends keyof AddressInput>(key: K, v: AddressInput[K]) => setValue((s) => ({ ...s, [key]: v }));
  const pinValid = /^[1-9]\d{5}$/.test(value.pincode);
  const matches = pinValid ? areasForPin(areas, value.pincode) : [];
  const areaId = matches.some((a) => a.id === value.deliveryAreaId) ? value.deliveryAreaId : matches[0]?.id ?? null;

  async function submit(e: FormEvent) {
    e.preventDefault();
    const phone = value.phone.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
    if (value.fullName.trim().length < 2) return setError("Enter the name of the person receiving the order.");
    if (!/^[6-9]\d{9}$/.test(phone)) return setError("Enter a 10-digit mobile number.");
    if (!value.addressLine1.trim()) return setError("Enter the house number and street.");
    if (!value.city.trim()) return setError("Enter the town or city.");
    if (!pinValid) return setError("Enter a 6-digit PIN code.");
    setBusy(true);
    setError("");
    try {
      await onSave({ ...value, phone, fullName: value.fullName.trim(), deliveryAreaId: areaId });
    } catch (err) {
      setError(err instanceof Error ? err.message : "We couldn’t save this address.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-4">
      <fieldset className="flex flex-wrap gap-2">
        <legend className="mb-1.5 text-sm font-semibold text-navy">Save as</legend>
        {(["Home", "Work", "Other"] as AddressLabel[]).map((l) => (
          <button
            key={l}
            type="button"
            aria-pressed={value.label === l}
            onClick={() => set("label", l)}
            className={`h-9 rounded-full border px-4 text-sm font-medium ${value.label === l ? "border-blue bg-blue text-white" : "border-border text-navy hover:border-navy"}`}
          >
            {l}
          </button>
        ))}
      </fieldset>
      <div className="grid grid-cols-2 gap-4 max-[560px]:grid-cols-1">
        <label className={field}>
          Full name
          <input className={box} autoComplete="name" value={value.fullName} onChange={(e) => set("fullName", e.target.value)} />
        </label>
        <label className={field}>
          Mobile number
          <input className={box} type="tel" inputMode="tel" autoComplete="tel-national" placeholder="10-digit mobile" value={value.phone} onChange={(e) => set("phone", e.target.value)} />
        </label>
      </div>
      <label className={field}>
        House number and street
        <input className={box} autoComplete="address-line1" value={value.addressLine1} onChange={(e) => set("addressLine1", e.target.value)} />
      </label>
      <div className="grid grid-cols-2 gap-4 max-[560px]:grid-cols-1">
        <label className={field}>
          <span>
            Area or colony <span className="font-normal text-text-muted">(optional)</span>
          </span>
          <input className={box} autoComplete="address-line2" value={value.addressLine2} onChange={(e) => set("addressLine2", e.target.value)} />
        </label>
        <label className={field}>
          <span>
            Landmark <span className="font-normal text-text-muted">(optional)</span>
          </span>
          <input className={box} value={value.landmark} onChange={(e) => set("landmark", e.target.value)} />
        </label>
      </div>
      <div className="grid grid-cols-2 gap-4 max-[560px]:grid-cols-1">
        <label className={field}>
          Town or city
          <input className={box} autoComplete="address-level2" value={value.city} onChange={(e) => set("city", e.target.value)} />
        </label>
        <label className={field}>
          PIN code
          <input
            className={box}
            inputMode="numeric"
            autoComplete="postal-code"
            maxLength={6}
            value={value.pincode}
            onChange={(e) => set("pincode", e.target.value.replace(/\D/g, "").slice(0, 6))}
          />
        </label>
      </div>

      {pinValid && !loading && (
        <div aria-live="polite" className="rounded-[12px] bg-surface-soft p-3.5 text-sm">
          {matches.length === 0 ? (
            <p className="text-text-muted">
              We can’t confirm delivery to <strong className="text-navy">{value.pincode}</strong> online yet. You can save the address, but to order for it,
              please call or WhatsApp the shop.
            </p>
          ) : matches.length === 1 ? (
            <p>
              <strong className="text-navy">Delivery area: {matches[0].name}</strong>
              <span className="block text-text-muted">{areaTerms(matches[0])}</span>
            </p>
          ) : (
            <label className={field}>
              Delivery area
              <select className={box} value={areaId || ""} onChange={(e) => set("deliveryAreaId", e.target.value)}>
                {matches.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} · {areaTerms(a)}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      )}

      <label className="flex items-center gap-2.5 text-sm text-text">
        <input type="checkbox" checked={value.isDefault} onChange={(e) => set("isDefault", e.target.checked)} />
        Use as my default address
      </label>

      {error && (
        <p role="alert" className="rounded-[12px] bg-[#fff3ef] px-4 py-3 text-sm text-[#8f2f21]">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={busy} className="inline-flex h-11 items-center rounded-full bg-blue px-6 text-sm font-semibold text-white enabled:hover:bg-blue-hover">
          {busy ? "Saving…" : submitLabel}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="inline-flex h-11 items-center rounded-full border border-border px-6 text-sm font-semibold text-navy hover:border-navy">
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

export function AddressText({ address }: { address: SavedAddress | AddressInput }) {
  return (
    <span className="block text-sm leading-[1.6] text-text-muted">
      {[address.addressLine1, address.addressLine2, address.landmark && `Near ${address.landmark}`, `${address.city} ${address.pincode}`]
        .filter(Boolean)
        .join(", ")}
      <span className="block">{address.phone}</span>
    </span>
  );
}
