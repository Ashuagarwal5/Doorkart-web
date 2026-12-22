import type { NextRequest } from "next/server";
import { accountCall, json } from "@/lib/bff";
import { mediaUrl } from "@/lib/store-api";
import type { InboxPage } from "@/lib/account-types";

// The signed-in customer's notifications, newest first (the same inbox as the DoorKart app).
export async function GET(request: NextRequest) {
  const page = Math.max(1, Math.min(1000, Math.floor(Number(request.nextUrl.searchParams.get("page")) || 1)));
  const result = await accountCall<InboxPage>(request, `/account/notifications?page=${page}&limit=20`);
  if ("response" in result) return result.response;
  return json({ ...result.data, items: result.data.items.map((n) => ({ ...n, imageUrl: n.imageUrl ? mediaUrl(n.imageUrl) : null })) });
}
