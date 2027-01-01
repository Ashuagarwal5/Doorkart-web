import type { NextRequest } from "next/server";
import { accountCall, checkSameOrigin, fail, json, readJson, withImages } from "@/lib/bff";
import { returnItems, validOrderNumber, validUuid } from "@/lib/order-route";
import { FAULT_REASONS } from "@/lib/order-status";
import type { ReplacementCase, ReplacementsView } from "@/lib/account-types";

type Context = { params: Promise<{ orderNumber: string }> };

// Which faulty items of this order can be replaced, and the replacements so far.
export async function GET(request: NextRequest, context: Context) {
  const { orderNumber } = await context.params;
  if (!validOrderNumber(orderNumber)) return fail("Order not found.", 404);
  const result = await accountCall<ReplacementsView>(request, `/account/orders/${orderNumber}/replacements`);
  if ("response" in result) return result.response;
  const view = result.data;
  return json({ ...view, eligibility: { ...view.eligibility, items: withImages(view.eligibility.items) } });
}

// Asks for a replacement. The same clientRequestId returns the same case, so a retry never opens a second one.
export async function POST(request: NextRequest, context: Context) {
  const blocked = checkSameOrigin(request);
  if (blocked) return blocked;
  const { orderNumber } = await context.params;
  if (!validOrderNumber(orderNumber)) return fail("Order not found.", 404);
  const body = await readJson(request);
  const items = returnItems(body?.items);
  if (!body || !items || !validUuid(body.clientRequestId) || !FAULT_REASONS.some((r) => r.value === body.reason))
    return fail("Choose the items and what is wrong.", 400, "VALIDATION_ERROR");
  const details = typeof body.details === "string" ? body.details.slice(0, 500) : undefined;
  const result = await accountCall<ReplacementCase>(request, `/account/orders/${orderNumber}/replacements`, {
    method: "POST",
    body: { clientRequestId: body.clientRequestId, items, reason: body.reason, ...(details ? { details } : {}) },
  });
  return "response" in result ? result.response : json(result.data, 201);
}
