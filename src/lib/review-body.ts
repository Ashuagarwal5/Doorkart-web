import type { ReviewInput } from "./account-types";

/**
 * Checks a review form before it goes to the backend, with the backend's own limits (rating 1–5, title up to
 * 120 characters, text up to 10,000; the shop's lower text limit is checked by the backend). Returns null when
 * the input is not a valid review.
 */
export function reviewBody(value: unknown): ReviewInput | null {
  if (!value || typeof value !== "object") return null;
  const input = value as Record<string, unknown>;
  const rating = input.rating;
  const title = typeof input.title === "string" ? input.title.trim() : "";
  const content = typeof input.content === "string" ? input.content.trim() : "";
  if (typeof rating !== "number" || !Number.isInteger(rating) || rating < 1 || rating > 5) return null;
  if (!title || title.length > 120 || !content || content.length > 10000) return null;
  return { rating, title, content };
}

/** Product and review ids from the address bar: letters, digits, dashes and underscores only. */
export const validId = (id: string) => /^[A-Za-z0-9_-]{1,100}$/.test(id);
