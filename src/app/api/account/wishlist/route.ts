import type { NextRequest } from "next/server";
import { accountCall, json } from "@/lib/bff";
import type { AccountWishlist } from "@/lib/wishlist";

// The signed-in customer's saved products (ids only; the browser asks for today's price and stock).
export async function GET(request: NextRequest) {
  const result = await accountCall<AccountWishlist>(request, "/account/wishlist");
  return "response" in result ? result.response : json(result.data);
}
