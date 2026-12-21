import type { NextRequest } from "next/server";
import { accountCall, json } from "@/lib/bff";
import { readSessionToken } from "@/lib/session";
import type { AccountProfile } from "@/lib/account-types";

// Who is signed in (for the header and pages). 200 with { account: null } when nobody is.
export async function GET(request: NextRequest) {
  if (!(await readSessionToken())) return json({ account: null });
  const result = await accountCall<AccountProfile>(request, "/account/me");
  if ("response" in result) return result.response.status === 401 ? json({ account: null }) : result.response;
  return json({ account: result.data });
}
