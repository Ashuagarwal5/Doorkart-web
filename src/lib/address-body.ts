import type { AddressInput } from "./account-types";

/** Picks only the address fields the backend accepts (it validates formats itself). */
export function addressBody(body: Record<string, unknown> | null): AddressInput | null {
  if (!body) return null;
  const text = (key: string, max: number) => (typeof body[key] === "string" ? (body[key] as string).slice(0, max) : "");
  const label = ["Home", "Work", "Other"].includes(String(body.label)) ? (body.label as AddressInput["label"]) : "Home";
  const out: AddressInput = {
    label,
    isDefault: body.isDefault === true,
    fullName: text("fullName", 100),
    phone: text("phone", 30),
    addressLine1: text("addressLine1", 200),
    addressLine2: text("addressLine2", 200),
    landmark: text("landmark", 200),
    city: text("city", 100),
    pincode: text("pincode", 6),
    deliveryAreaId: typeof body.deliveryAreaId === "string" && body.deliveryAreaId ? body.deliveryAreaId.slice(0, 100) : null,
  };
  return out.fullName && out.addressLine1 && out.city && out.pincode ? out : null;
}
