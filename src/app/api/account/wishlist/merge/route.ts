import type { NextRequest } from "next/server";
import { accountCall, checkSameOrigin, fail, json, readJson } from "@/lib/bff";
import { wishlistIds, type AccountWishlist } from "@/lib/wishlist";

// After signing in: adds what was saved on this device to the account and returns the whole list.
export async function POST(request: NextRequest) {
  const blocked = checkSameOrigin(request);
  if (blocked) return blocked;
  const productIds = wishlistIds((await readJson(request))?.productIds);
  if (!productIds) return fail("This wishlist can’t be saved.", 400, "VALIDATION_ERROR");
  const result = await accountCall<AccountWishlist>(request, "/account/wishlist/merge", { method: "POST", body: { productIds } });
  return "response" in result ? result.response : json(result.data);
}
