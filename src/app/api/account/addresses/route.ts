import type { NextRequest } from "next/server";
import { accountCall, checkSameOrigin, fail, json, readJson } from "@/lib/bff";
import { addressBody } from "@/lib/address-body";
import type { SavedAddress } from "@/lib/account-types";

export async function GET(request: NextRequest) {
  const result = await accountCall<SavedAddress[]>(request, "/account/addresses");
  return "response" in result ? result.response : json(result.data);
}

export async function POST(request: NextRequest) {
  const blocked = checkSameOrigin(request);
  if (blocked) return blocked;
  const body = addressBody(await readJson(request));
  if (!body) return fail("Please fill in the address.", 400, "VALIDATION_ERROR");
  const result = await accountCall<SavedAddress>(request, "/account/addresses", { method: "POST", body });
  return "response" in result ? result.response : json(result.data, 201);
}
