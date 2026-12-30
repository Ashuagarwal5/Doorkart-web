import type { NextRequest } from "next/server";
import { accountCall, fail, json } from "@/lib/bff";
import { validOrderNumber } from "@/lib/order-route";
import type { DeliveryCodeAnswer } from "@/lib/account-types";

// The code the customer reads out at the door, for their own order only. A separate request so that it never becomes
// part of the order; never cached (json) and never logged.
export async function GET(request: NextRequest, context: { params: Promise<{ orderNumber: string }> }) {
  const { orderNumber } = await context.params;
  if (!validOrderNumber(orderNumber)) return fail("Order not found.", 404);
  const result = await accountCall<DeliveryCodeAnswer>(request, `/account/orders/${orderNumber}/delivery-code`);
  if ("response" in result) return result.response;
  const { state, code, expiresAt } = result.data;
  return json({ state, code, expiresAt });
}
