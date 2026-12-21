import type { NextRequest } from "next/server";
import { accountCall, checkSameOrigin, json } from "@/lib/bff";
import { clearSession } from "@/lib/session";

// Ends the session on the backend too, then clears the cookie (even if the backend call fails).
export async function POST(request: NextRequest) {
  const blocked = checkSameOrigin(request);
  if (blocked) return blocked;
  await accountCall(request, "/auth/logout", { method: "POST", body: {} });
  await clearSession();
  return json({ signedOut: true });
}
