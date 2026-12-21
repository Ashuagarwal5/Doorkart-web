import type { NextRequest } from "next/server";
import { accountCall, checkSameOrigin, fail, json, readJson } from "@/lib/bff";
import { returnItems, validOrderNumber } from "@/lib/order-route";
import type { ReturnQuote } from "@/lib/account-types";

// The refund the backend would offer for these items. Changes nothing.
export async function POST(request: NextRequest, context: { params: Promise<{ orderNumber: string }> }) {
  const blocked = checkSameOrigin(request);
  if (blocked) return blocked;
  const { orderNumber } = await context.params;
  if (!validOrderNumber(orderNumber)) return fail("Order not found.", 404);
  const items = returnItems((await readJson(request))?.items);
  if (!items) return fail("Choose at least one item.", 400, "VALIDATION_ERROR");
  const result = await accountCall<ReturnQuote>(request, `/account/orders/${orderNumber}/returns/quote`, { method: "POST", body: { items } });
  return "response" in result ? result.response : json(result.data);
}
