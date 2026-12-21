import "server-only";
import type { NextRequest } from "next/server";
import { StoreError, apiBase, backend, mediaUrl } from "./store-api";
import { clearSession, readSessionToken } from "./session";

/**
 * Helpers for the website's own API routes (the BFF). Browser code calls /api/auth/* and /api/account/*;
 * these routes call the BuyNest backend with the customer's token from the httpOnly cookie.
 * Personal responses are never cached.
 */

export const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });

export const fail = (message: string, status = 400, code: string | null = null, details: unknown = null) =>
  json({ error: message, code, details }, status);

/** Maps a backend failure to the same shape for the browser, with a customer-safe message. */
export function failFrom(error: unknown) {
  if (error instanceof StoreError) return fail(error.message, error.status, error.code, error.details);
  return fail("The request could not be completed. Please try again.", 502);
}

/**
 * CSRF protection for state-changing routes: the request must come from this website (Origin check)
 * and carry a JSON body. SameSite=Lax on the cookie adds a second layer.
 */
export function checkSameOrigin(request: NextRequest): Response | null {
  const origin = request.headers.get("origin");
  const allowed = new Set([request.nextUrl.origin]);
  if (process.env.SITE_URL) {
    try {
      allowed.add(new URL(process.env.SITE_URL).origin);
    } catch {}
  }
  if (!origin || !allowed.has(origin)) return fail("Please use this website to do that.", 403, "ORIGIN_NOT_ALLOWED");
  const type = request.headers.get("content-type") || "";
  if (request.method !== "GET" && request.method !== "DELETE" && !type.toLowerCase().startsWith("application/json"))
    return fail("Unsupported request.", 415);
  return null;
}

/** Reads a small JSON body; anything else is refused. */
export async function readJson(request: NextRequest, maxBytes = 20000): Promise<Record<string, unknown> | null> {
  const text = await request.text();
  if (text.length > maxBytes) return null;
  try {
    const value = text ? JSON.parse(text) : {};
    return value && typeof value === "object" && !Array.isArray(value) ? value : null;
  } catch {
    return null;
  }
}

/**
 * The backend rate-limits sign-in and orders per client IP. Every customer reaches it through this server,
 * so the browser's address is passed on in X-Forwarded-For (the backend's TRUST_PROXY_HOPS must count
 * this hop in production, otherwise all customers would share one limit).
 */
function forwardHeaders(request: NextRequest, extra: Record<string, string> = {}) {
  const headers: Record<string, string> = { Accept: "application/json", ...extra };
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) headers["X-Forwarded-For"] = forwarded.slice(0, 200);
  return headers;
}

/** Calls a public backend route (sign-in) on behalf of the browser. */
export async function publicCall<T>(request: NextRequest, path: string, body?: unknown): Promise<T> {
  return backend<T>(path, {
    method: body === undefined ? "GET" : "POST",
    headers: forwardHeaders(request, body === undefined ? {} : { "Content-Type": "application/json" }),
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

/**
 * Calls a signed-in backend route with the customer's token. Returns a 401 response (and clears the cookie)
 * when there is no session or the backend no longer accepts it.
 */
export async function accountCall<T>(
  request: NextRequest,
  path: string,
  init: { method?: string; body?: unknown } = {},
): Promise<{ data: T } | { response: Response }> {
  if (!apiBase()) return { response: fail("The store is not connected yet.", 503) };
  const token = await readSessionToken();
  if (!token) return { response: fail("Please sign in to continue.", 401, "UNAUTHENTICATED") };
  try {
    const data = await backend<T>(path, {
      method: init.method || "GET",
      headers: forwardHeaders(request, {
        Authorization: `Bearer ${token}`,
        ...(init.body === undefined ? {} : { "Content-Type": "application/json" }),
      }),
      ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
    });
    return { data };
  } catch (error) {
    if (error instanceof StoreError && error.status === 401) {
      await clearSession();
      return { response: fail("Your session has ended. Please sign in again.", 401, "UNAUTHENTICATED") };
    }
    return { response: failFrom(error) };
  }
}

/** Order and return lines carry the product photo as stored by the backend; make it a full API URL. */
export function withImages<T extends { productImage?: string | null }>(items: T[]): T[] {
  return items.map((item) => ({ ...item, productImage: item.productImage ? mediaUrl(item.productImage) : null }));
}
