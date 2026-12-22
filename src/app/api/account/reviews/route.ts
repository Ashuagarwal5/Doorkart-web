import type { NextRequest } from "next/server";
import { accountCall, json } from "@/lib/bff";
import type { OwnReviewPage } from "@/lib/account-types";

// The signed-in customer's own reviews, newest first, with their status and the shop's note.
export async function GET(request: NextRequest) {
  const page = Math.max(1, Math.min(1000, Math.floor(Number(request.nextUrl.searchParams.get("page")) || 1)));
  const result = await accountCall<OwnReviewPage>(request, `/account/reviews?page=${page}&limit=10`);
  return "response" in result ? result.response : json(result.data);
}
