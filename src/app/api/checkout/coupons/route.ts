import type { NextRequest } from "next/server";
import { accountCall, json } from "@/lib/bff";
import type { OfferedCoupon } from "@/lib/account-types";

/**
 * The coupons this customer can use now. `enabled: false` means the backend has no coupons yet (it does not know
 * this address): checkout then shows no coupon box and never sends a code.
 */
export async function GET(request: NextRequest) {
  const result = await accountCall<OfferedCoupon[]>(request, "/checkout/coupons");
  if ("data" in result) return json({ enabled: true, coupons: result.data });
  return result.response.status === 404 ? json({ enabled: false, coupons: [] }) : result.response;
}
