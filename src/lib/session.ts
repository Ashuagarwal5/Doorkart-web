import "server-only";
import { cookies } from "next/headers";

/**
 * The customer's sign-in token lives only in this httpOnly cookie, set and read by the website's own server
 * routes (the BFF). Browser code never sees the token, so a script injected into the page cannot steal it.
 * The backend issues 30-day opaque Bearer tokens with no refresh: when it expires the customer signs in again.
 */
export const SESSION_COOKIE = "dk_session";
const MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

// Secure (HTTPS-only) whenever the site itself is served over HTTPS. Plain-HTTP development and LAN testing
// still work because browsers drop Secure cookies on http:// origins other than localhost.
const secure = () => (process.env.SITE_URL || "").startsWith("https://");

export async function readSessionToken(): Promise<string | null> {
  const value = (await cookies()).get(SESSION_COOKIE)?.value;
  return value && /^[A-Za-z0-9._~+/=-]{20,512}$/.test(value) ? value : null;
}

export async function setSession(token: string, expiresAt: string | null) {
  const expires = expiresAt ? new Date(expiresAt) : null;
  const seconds = expires && !Number.isNaN(expires.getTime()) ? Math.floor((expires.getTime() - Date.now()) / 1000) : MAX_AGE_SECONDS;
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: secure(),
    sameSite: "lax",
    path: "/",
    maxAge: Math.max(60, Math.min(seconds, MAX_AGE_SECONDS)),
  });
}

export async function clearSession() {
  (await cookies()).set(SESSION_COOKIE, "", { httpOnly: true, secure: secure(), sameSite: "lax", path: "/", maxAge: 0 });
}
