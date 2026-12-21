import type { NextRequest } from "next/server";
import { accountCall, json, withImages } from "@/lib/bff";
import type { OrderPage } from "@/lib/account-types";

// The signed-in customer's orders, newest first (also those placed in the DoorKart app).
export async function GET(request: NextRequest) {
  const page = Math.max(1, Math.min(1000, Math.floor(Number(request.nextUrl.searchParams.get("page")) || 1)));
  const result = await accountCall<OrderPage>(request, `/account/orders?page=${page}&limit=10`);
  if ("response" in result) return result.response;
  return json({ ...result.data, items: result.data.items.map((o) => ({ ...o, items: withImages(o.items) })) });
}
