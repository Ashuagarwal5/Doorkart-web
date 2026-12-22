import type { NextRequest } from "next/server";
import { accountCall, checkSameOrigin, json } from "@/lib/bff";

// Marks every notification as read.
export async function POST(request: NextRequest) {
  const blocked = checkSameOrigin(request);
  if (blocked) return blocked;
  const result = await accountCall<{ updated: number }>(request, "/account/notifications/read-all", { method: "POST", body: {} });
  return "response" in result ? result.response : json(result.data);
}
