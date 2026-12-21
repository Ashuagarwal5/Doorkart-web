import type { NextRequest } from "next/server";
import { accountCall, checkSameOrigin, fail, json, readJson } from "@/lib/bff";
import { addressBody } from "@/lib/address-body";
import type { SavedAddress } from "@/lib/account-types";

type Context = { params: Promise<{ id: string }> };
const validId = (id: string) => /^[A-Za-z0-9_-]{1,100}$/.test(id);

export async function PATCH(request: NextRequest, context: Context) {
  const blocked = checkSameOrigin(request);
  if (blocked) return blocked;
  const { id } = await context.params;
  if (!validId(id)) return fail("Address not found.", 404);
  const body = addressBody(await readJson(request));
  if (!body) return fail("Please fill in the address.", 400, "VALIDATION_ERROR");
  const result = await accountCall<SavedAddress>(request, `/account/addresses/${id}`, { method: "PATCH", body });
  return "response" in result ? result.response : json(result.data);
}

export async function DELETE(request: NextRequest, context: Context) {
  const blocked = checkSameOrigin(request);
  if (blocked) return blocked;
  const { id } = await context.params;
  if (!validId(id)) return fail("Address not found.", 404);
  const result = await accountCall<{ deleted: boolean }>(request, `/account/addresses/${id}`, { method: "DELETE", body: {} });
  return "response" in result ? result.response : json(result.data);
}
