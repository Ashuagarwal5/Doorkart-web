import type { NextRequest } from "next/server";
import { accountCall, checkSameOrigin, fail, json, readJson } from "@/lib/bff";
import { validId, validOrderNumber, validUuid } from "@/lib/order-route";
import type { ReplacementCase } from "@/lib/account-types";

// Takes back a replacement request the shop has not decided yet.
export async function POST(request: NextRequest, context: { params: Promise<{ orderNumber: string; caseId: string }> }) {
  const blocked = checkSameOrigin(request);
  if (blocked) return blocked;
  const { orderNumber, caseId } = await context.params;
  if (!validOrderNumber(orderNumber) || !validId(caseId)) return fail("Replacement not found.", 404);
  const body = await readJson(request);
  if (!validUuid(body?.requestId)) return fail("Unsupported request.", 400);
  const result = await accountCall<ReplacementCase>(request, `/account/orders/${orderNumber}/replacements/${caseId}/withdraw`, {
    method: "POST",
    body: { requestId: body!.requestId },
  });
  return "response" in result ? result.response : json(result.data);
}
