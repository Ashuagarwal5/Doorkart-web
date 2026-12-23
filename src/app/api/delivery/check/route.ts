import type { NextRequest } from "next/server";
import { checkSameOrigin, fail, failFrom, json, publicCall, readJson } from "@/lib/bff";
import type { DeliveryCheck } from "@/lib/account-types";

/** "Do you deliver here?" for a PIN code: the backend's own answer (POST /delivery/check), as at checkout. */
export async function POST(request: NextRequest) {
  const blocked = checkSameOrigin(request);
  if (blocked) return blocked;
  const body = await readJson(request, 500);
  const pincode = typeof body?.pincode === "string" ? body.pincode : "";
  if (!/^[1-9]\d{5}$/.test(pincode)) return fail("Enter a 6-digit PIN code.", 400, "VALIDATION_ERROR");
  try {
    return json(await publicCall<DeliveryCheck>(request, "/delivery/check", { pincode }));
  } catch (error) {
    return failFrom(error);
  }
}
