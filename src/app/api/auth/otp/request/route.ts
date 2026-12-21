import type { NextRequest } from "next/server";
import { checkSameOrigin, fail, failFrom, json, publicCall, readJson } from "@/lib/bff";

// Step 1 of email sign-in: the backend emails a 6-digit code (and creates the account on first verify).
export async function POST(request: NextRequest) {
  const blocked = checkSameOrigin(request);
  if (blocked) return blocked;
  const body = await readJson(request);
  const email = typeof body?.email === "string" ? body.email.trim().slice(0, 200) : "";
  if (!email || !email.includes("@")) return fail("Enter a valid email address.", 400, "VALIDATION_ERROR");
  try {
    return json(await publicCall(request, "/auth/email-otp/request", { email }));
  } catch (error) {
    return failFrom(error);
  }
}
