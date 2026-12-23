// Shop contact details (GET /shop) with the documented fallbacks. Safe for server and client components.
import { CONTACT } from "./contact.js";
import type { Shop } from "./types";

export interface ShopInfo {
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  hours: string | null;
  /** The shop can tell customers when a sold-out product is back. */
  stockAlerts: boolean;
}

export const toShopInfo = (shop: Shop | null | undefined): ShopInfo => ({
  phone: shop?.phone || CONTACT.phone,
  whatsapp: shop?.whatsapp || shop?.phone || CONTACT.phone,
  email: shop?.email || CONTACT.email,
  address: shop?.address || CONTACT.address,
  hours: shop?.hours || null,
  stockAlerts: shop?.stockAlerts === true,
});

/** The town from the shop's address: its last comma-separated part ("Main market, Sambhar Lake" -> "Sambhar Lake"). */
export function shopTown(address: string | null | undefined): string | null {
  const town = address?.split(",").at(-1)?.trim() || "";
  return town.length >= 3 && town.length <= 40 && !/\d/.test(town) ? town : null;
}

/** wa.me link with a prefilled message. Indian 10-digit numbers get the 91 country code. */
export function whatsappLink(number: string, text: string) {
  const digits = number.replace(/\D/g, "");
  const full = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${full}?text=${encodeURIComponent(text)}`;
}
