import type { NextRequest } from "next/server";
import { checkSameOrigin, fail, failFrom, json, publicCall, readJson } from "@/lib/bff";
import { setSession } from "@/lib/session";
import type { SignInResult } from "@/lib/account-types";

// Google sign-in: the browser gets an ID token from Google; the backend verifies it and issues a session.
export async function POST(request: NextRequest) {
  const blocked = checkSameOrigin(request);
  if (blocked) return blocked;
  const body = await readJson(request, 10000);
  const idToken = typeof body?.idToken === "string" ? body.idToken : "";
  if (idToken.length < 20 || idToken.length > 5000) return fail("Google sign-in did not complete. Please try again.", 400, "VALIDATION_ERROR");
  try {
    const result = await publicCall<SignInResult>(request, "/auth/google", { idToken });
    await setSession(result.token, result.expiresAt);
    return json({ account: result.account });
  } catch (error) {
    return failFrom(error);
  }
}
