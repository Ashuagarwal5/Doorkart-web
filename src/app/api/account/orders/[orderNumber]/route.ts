import type { NextRequest } from "next/server";
import { accountCall, fail, json } from "@/lib/bff";
import type { PublicOrder } from "@/lib/account-types";

// One of the signed-in customer's orders (the backend only returns the customer's own).
export async function GET(request: NextRequest, context: { params: Promise<{ orderNumber: string }> }) {
  const { orderNumber } = await context.params;
  if (!/^(DK|BN)-\d{8}-\d{4,}$/.test(orderNumber)) return fail("Order not found.", 404);
  const result = await accountCall<PublicOrder>(request, `/account/orders/${orderNumber}`);
  return "response" in result ? result.response : json(result.data);
}
