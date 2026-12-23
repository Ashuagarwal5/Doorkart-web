import type { NextRequest } from "next/server";
import { accountCall, checkSameOrigin, fail, json } from "@/lib/bff";
import { validId } from "@/lib/review-body";
import type { AccountWishlist } from "@/lib/wishlist";

type Context = { params: Promise<{ productId: string }> };

async function change(request: NextRequest, context: Context, method: "PUT" | "DELETE") {
  const blocked = checkSameOrigin(request);
  if (blocked) return blocked;
  const { productId } = await context.params;
  if (!validId(productId)) return fail("This product is not available.", 404, "PRODUCT_NOT_FOUND");
  const result = await accountCall<AccountWishlist>(request, `/account/wishlist/${productId}`, { method });
  return "response" in result ? result.response : json(result.data);
}

/** Saves a product to the account (saving it again changes nothing). */
export const PUT = (request: NextRequest, context: Context) => change(request, context, "PUT");
export const DELETE = (request: NextRequest, context: Context) => change(request, context, "DELETE");
