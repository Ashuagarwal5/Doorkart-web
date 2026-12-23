import type { NextRequest } from "next/server";
import { accountCall, checkSameOrigin, fail, json, readJson, withImages } from "@/lib/bff";
import { cleanCode } from "@/lib/coupons";
import type { PublicOrder } from "@/lib/account-types";

/**
 * Places a Cash on Delivery order for the signed-in customer. Only the fields the backend accepts are passed
 * on; prices and totals are never sent as prices (expectedTotalPaise only lets the backend refuse an order
 * whose total changed). The same clientRequestId returns the same order, so a retry never duplicates it.
 */
export async function POST(request: NextRequest) {
  const blocked = checkSameOrigin(request);
  if (blocked) return blocked;
  const body = await readJson(request, 60000);
  if (!body) return fail("Unsupported request.", 400);
  const text = (value: unknown, max: number) => (typeof value === "string" ? value.slice(0, max) : "");
  const customer = (body.customer || {}) as Record<string, unknown>;
  const address = (body.address || {}) as Record<string, unknown>;
  const items = Array.isArray(body.items) ? body.items.slice(0, 50) : [];
  const couponCode = cleanCode(body.couponCode);
  const order = {
    clientRequestId: text(body.clientRequestId, 100),
    customer: { fullName: text(customer.fullName, 100), mobile: text(customer.mobile, 30) },
    address: {
      addressLine1: text(address.addressLine1, 200),
      addressLine2: text(address.addressLine2, 200) || null,
      landmark: text(address.landmark, 200) || null,
      city: text(address.city, 100),
      pincode: text(address.pincode, 6),
    },
    deliveryAreaId: text(body.deliveryAreaId, 100),
    items: items.map((raw) => {
      const item = (raw || {}) as Record<string, unknown>;
      return {
        productId: text(item.productId, 100),
        ...(typeof item.variantId === "string" && item.variantId ? { variantId: text(item.variantId, 100) } : {}),
        quantity: typeof item.quantity === "number" ? Math.floor(item.quantity) : 0,
      };
    }),
    paymentMethod: "COD",
    ...(couponCode ? { couponCode } : {}),
    ...(typeof body.expectedTotalPaise === "number" ? { expectedTotalPaise: Math.floor(body.expectedTotalPaise) } : {}),
  };
  const result = await accountCall<PublicOrder & { trackingToken?: string }>(request, "/orders", { method: "POST", body: order });
  if ("response" in result) return result.response;
  // The tracking token is only needed for guest tracking; signed-in customers see orders in their account.
  const placed: PublicOrder & { trackingToken?: string } = { ...result.data, items: withImages(result.data.items) };
  delete placed.trackingToken;
  return json(placed, 201);
}
