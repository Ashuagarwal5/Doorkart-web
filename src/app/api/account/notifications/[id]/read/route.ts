import type { NextRequest } from "next/server";
import { accountCall, checkSameOrigin, fail, json } from "@/lib/bff";
import { validId } from "@/lib/review-body";

// Marks one notification as read.
export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const blocked = checkSameOrigin(request);
  if (blocked) return blocked;
  const { id } = await context.params;
  if (!validId(id)) return fail("This notification does not exist.", 404);
  const result = await accountCall<{ id: string; readAt: string | null }>(request, `/account/notifications/${id}/read`, { method: "POST", body: {} });
  return "response" in result ? result.response : json({ id: result.data.id, readAt: result.data.readAt });
}
