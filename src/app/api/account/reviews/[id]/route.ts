import type { NextRequest } from "next/server";
import { accountCall, checkSameOrigin, fail, json, readJson } from "@/lib/bff";
import { reviewBody, validId } from "@/lib/review-body";
import type { OwnReview } from "@/lib/account-types";

type Context = { params: Promise<{ id: string }> };

// Edits the customer's own review (only while the shop's rules allow it).
export async function PATCH(request: NextRequest, context: Context) {
  const blocked = checkSameOrigin(request);
  if (blocked) return blocked;
  const { id } = await context.params;
  if (!validId(id)) return fail("This review could not be found.", 404);
  const body = reviewBody(await readJson(request, 50000));
  if (!body) return fail("Please give a star rating, a title and your review.", 400, "VALIDATION_ERROR");
  const result = await accountCall<OwnReview>(request, `/account/reviews/${id}`, { method: "PATCH", body });
  return "response" in result ? result.response : json(result.data);
}

// Deletes the customer's own review.
export async function DELETE(request: NextRequest, context: Context) {
  const blocked = checkSameOrigin(request);
  if (blocked) return blocked;
  const { id } = await context.params;
  if (!validId(id)) return fail("This review could not be found.", 404);
  const result = await accountCall<{ deleted: boolean }>(request, `/account/reviews/${id}`, { method: "DELETE" });
  return "response" in result ? result.response : json(result.data);
}
