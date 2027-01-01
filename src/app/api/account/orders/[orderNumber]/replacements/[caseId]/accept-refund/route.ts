import type { NextRequest } from "next/server";
import { accountCall, checkSameOrigin, fail, json, readJson } from "@/lib/bff";
import { validId, validOrderNumber, validUuid } from "@/lib/order-route";
import type { ReturnCase } from "@/lib/account-types";

// Takes the refund the shop offered instead of a replacement. The amount is the one the customer saw: the backend only
// compares it with what it works out itself. The case goes on as an ordinary approved return, so that is what comes back.
export async function POST(request: NextRequest, context: { params: Promise<{ orderNumber: string; caseId: string }> }) {
  const blocked = checkSameOrigin(request);
  if (blocked) return blocked;
  const { orderNumber, caseId } = await context.params;
  if (!validOrderNumber(orderNumber) || !validId(caseId)) return fail("Replacement not found.", 404);
  const body = await readJson(request);
  if (!validUuid(body?.requestId) || !Number.isSafeInteger(body?.amountPaise) || Number(body?.amountPaise) < 1) return fail("Unsupported request.", 400);
  const result = await accountCall<ReturnCase>(request, `/account/orders/${orderNumber}/replacements/${caseId}/accept-refund`, {
    method: "POST",
    body: { requestId: body!.requestId, amountPaise: body!.amountPaise },
  });
  return "response" in result ? result.response : json(result.data);
}
