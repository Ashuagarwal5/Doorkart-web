import type { NextRequest } from "next/server";
import { checkSameOrigin, fail, failFrom, json, publicCall, readJson } from "@/lib/bff";
import type { CheckoutQuote } from "@/lib/account-types";

/**
 * The exact total the backend would charge for this bag and delivery area right now (POST /checkout/quote),
 * including per-product delivery charges. Nothing is written. Checkout shows this and sends it back as
 * expectedTotalPaise, so the customer is never charged an amount they did not see.
 */
export async function POST(request: NextRequest) {
  const blocked = checkSameOrigin(request);
  if (blocked) return blocked;
  const body = await readJson(request, 20000);
  const text = (value: unknown, max: number) => (typeof value === "string" ? value.slice(0, max) : "");
  const items = Array.isArray(body?.items) ? body.items.slice(0, 50) : [];
  const deliveryAreaId = text(body?.deliveryAreaId, 100);
  const pincode = text(body?.pincode, 6);
  if (!deliveryAreaId || !items.length) return fail("Choose an address and add items.", 400, "VALIDATION_ERROR");
  const quote = {
    deliveryAreaId,
    ...(/^[1-9]\d{5}$/.test(pincode) ? { pincode } : {}),
    items: items.map((raw: unknown) => {
      const item = (raw || {}) as Record<string, unknown>;
      return {
        productId: text(item.productId, 100),
        ...(typeof item.variantId === "string" && item.variantId ? { variantId: text(item.variantId, 100) } : {}),
        quantity: typeof item.quantity === "number" ? Math.floor(item.quantity) : 0,
      };
    }),
  };
  try {
    return json(await publicCall<CheckoutQuote>(request, "/checkout/quote", quote));
  } catch (error) {
    return failFrom(error);
  }
}
