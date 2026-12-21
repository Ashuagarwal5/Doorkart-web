import type { NextRequest } from "next/server";
import { accountCall, checkSameOrigin, fail, json, readJson, withImages } from "@/lib/bff";
import { returnItems, validOrderNumber, validUuid } from "@/lib/order-route";
import type { ReturnCase, ReturnsView } from "@/lib/account-types";

type Context = { params: Promise<{ orderNumber: string }> };
const REASONS = ["DAMAGED", "WRONG_ITEM", "NOT_AS_DESCRIBED", "NO_LONGER_NEEDED", "OTHER"];

// What can be returned from this order, and the returns already requested.
export async function GET(request: NextRequest, context: Context) {
  const { orderNumber } = await context.params;
  if (!validOrderNumber(orderNumber)) return fail("Order not found.", 404);
  const result = await accountCall<ReturnsView>(request, `/account/orders/${orderNumber}/returns`);
  if ("response" in result) return result.response;
  const view = result.data;
  return json({ ...view, eligibility: { ...view.eligibility, items: withImages(view.eligibility.items) } });
}

// Opens a return request. The same clientRequestId returns the same case, so a retry never opens a second one.
export async function POST(request: NextRequest, context: Context) {
  const blocked = checkSameOrigin(request);
  if (blocked) return blocked;
  const { orderNumber } = await context.params;
  if (!validOrderNumber(orderNumber)) return fail("Order not found.", 404);
  const body = await readJson(request);
  const items = returnItems(body?.items);
  if (!body || !items || !validUuid(body.clientRequestId) || !REASONS.includes(String(body.reason)))
    return fail("Choose the items and a reason.", 400, "VALIDATION_ERROR");
  const details = typeof body.details === "string" ? body.details.slice(0, 500) : undefined;
  const result = await accountCall<ReturnCase>(request, `/account/orders/${orderNumber}/returns`, {
    method: "POST",
    body: { clientRequestId: body.clientRequestId, items, reason: body.reason, ...(details ? { details } : {}) },
  });
  return "response" in result ? result.response : json(result.data, 201);
}
