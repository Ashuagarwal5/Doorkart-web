import type { NextRequest } from "next/server";
import { accountCall, checkSameOrigin, fail, json, readJson } from "@/lib/bff";
import { reviewBody, validId } from "@/lib/review-body";
import type { OwnReview, ReviewEligibility } from "@/lib/account-types";

type Context = { params: Promise<{ productId: string }> };

// Whether the customer may review this product, the shop's rules, and their existing review if any.
export async function GET(request: NextRequest, context: Context) {
  const { productId } = await context.params;
  if (!validId(productId)) return fail("This product is not available.", 404);
  const result = await accountCall<ReviewEligibility>(request, `/account/reviews/product/${productId}`);
  return "response" in result ? result.response : json(result.data);
}

// Posts a new review. The backend checks the purchase and decides whether it waits for the shop's approval.
export async function POST(request: NextRequest, context: Context) {
  const blocked = checkSameOrigin(request);
  if (blocked) return blocked;
  const { productId } = await context.params;
  if (!validId(productId)) return fail("This product is not available.", 404);
  const body = reviewBody(await readJson(request, 50000));
  if (!body) return fail("Please give a star rating, a title and your review.", 400, "VALIDATION_ERROR");
  const result = await accountCall<OwnReview>(request, `/account/reviews/product/${productId}`, { method: "POST", body });
  return "response" in result ? result.response : json(result.data, 201);
}
