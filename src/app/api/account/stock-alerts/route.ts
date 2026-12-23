import type { NextRequest } from "next/server";
import { accountCall, json } from "@/lib/bff";
import type { AccountStockAlerts } from "@/lib/stock-alerts";

// Sold-out products the signed-in customer asked to be told about.
export async function GET(request: NextRequest) {
  const result = await accountCall<AccountStockAlerts>(request, "/account/stock-alerts");
  return "response" in result ? result.response : json(result.data);
}
