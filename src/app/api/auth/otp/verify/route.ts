import type { NextRequest } from "next/server";
import { checkSameOrigin, fail, failFrom, json, publicCall, readJson } from "@/lib/bff";
import { setSession } from "@/lib/session";
import type { SignInResult } from "@/lib/account-types";

// Step 2 of email sign-in: on a correct code the token goes into the httpOnly cookie, never to the browser.
export async function POST(request: NextRequest) {
  const blocked = checkSameOrigin(request);
  if (blocked) return blocked;
  const body = await readJson(request);
  const email = typeof body?.email === "string" ? body.email.trim().slice(0, 200) : "";
  const code = typeof body?.code === "string" ? body.code.trim() : "";
  if (!email || !/^\d{6}$/.test(code)) return fail("Enter the 6-digit code from the email.", 400, "VALIDATION_ERROR");
  try {
    const result = await publicCall<SignInResult>(request, "/auth/email-otp/verify", { email, code });
    await setSession(result.token, result.expiresAt);
    return json({ account: result.account });
  } catch (error) {
    return failFrom(error);
  }
}
