import type { NextRequest } from "next/server";
import { accountCall, checkSameOrigin, fail, json, withImages } from "@/lib/bff";
import { validOrderNumber } from "@/lib/order-route";
import type { PublicOrder } from "@/lib/account-types";

// Cancels an order the shop has not confirmed yet (the backend decides; it also releases the reserved stock).
export async function POST(request: NextRequest, context: { params: Promise<{ orderNumber: string }> }) {
  const blocked = checkSameOrigin(request);
  if (blocked) return blocked;
  const { orderNumber } = await context.params;
  if (!validOrderNumber(orderNumber)) return fail("Order not found.", 404);
  const result = await accountCall<PublicOrder>(request, `/account/orders/${orderNumber}/cancel`, { method: "POST", body: {} });
  return "response" in result ? result.response : json({ ...result.data, items: withImages(result.data.items) });
}
