import type { NextRequest } from "next/server";
import { accountCall, json } from "@/lib/bff";

// How many notifications the customer has not opened yet, for the header badge.
export async function GET(request: NextRequest) {
  const result = await accountCall<{ unreadCount: number }>(request, "/account/notifications/unread-count");
  return "response" in result ? result.response : json(result.data);
}
