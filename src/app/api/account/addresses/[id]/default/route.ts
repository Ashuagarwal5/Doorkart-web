import type { NextRequest } from "next/server";
import { accountCall, checkSameOrigin, fail, json } from "@/lib/bff";

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const blocked = checkSameOrigin(request);
  if (blocked) return blocked;
  const { id } = await context.params;
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(id)) return fail("Address not found.", 404);
  const result = await accountCall(request, `/account/addresses/${id}/default`, { method: "POST", body: {} });
  return "response" in result ? result.response : json(result.data);
}
