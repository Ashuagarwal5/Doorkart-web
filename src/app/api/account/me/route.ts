import type { NextRequest } from "next/server";
import { accountCall, checkSameOrigin, fail, json, readJson } from "@/lib/bff";
import { clearSession } from "@/lib/session";
import type { AccountProfile } from "@/lib/account-types";

export async function GET(request: NextRequest) {
  const result = await accountCall<AccountProfile>(request, "/account/me");
  return "response" in result ? result.response : json(result.data);
}

// Name and mobile only; the backend validates the format and never accepts other fields.
export async function PATCH(request: NextRequest) {
  const blocked = checkSameOrigin(request);
  if (blocked) return blocked;
  const body = await readJson(request);
  if (!body) return fail("Unsupported request.", 400);
  const update: Record<string, string | null> = {};
  if (typeof body.fullName === "string") update.fullName = body.fullName.slice(0, 100);
  if (typeof body.mobile === "string") update.mobile = body.mobile.trim() ? body.mobile.slice(0, 30) : null;
  if (!Object.keys(update).length) return fail("Enter a name or mobile number to update.", 400, "VALIDATION_ERROR");
  const result = await accountCall<AccountProfile>(request, "/account/me", { method: "PATCH", body: update });
  return "response" in result ? result.response : json(result.data);
}

// Deletes the account on the backend (orders are kept for the shop's records), then signs out here.
export async function DELETE(request: NextRequest) {
  const blocked = checkSameOrigin(request);
  if (blocked) return blocked;
  const result = await accountCall<{ deleted: boolean }>(request, "/account/me", { method: "DELETE" });
  if ("response" in result) return result.response;
  await clearSession();
  return json(result.data);
}
