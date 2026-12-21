// Shared by the sign-in page (browser) and server routes.
/** Only same-site relative paths are allowed after sign-in, so ?next= cannot become an open redirect. */
export function safeNext(value: string | null | undefined, fallback = "/account"): string {
  if (!value || typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\") || value.includes("://")) return fallback;
  if (value.startsWith("/api/") || value.startsWith("/signin")) return fallback;
  return value.slice(0, 300);
}
