"use client";
// The review form (star rating, title, text), used to write a review on a product page and to edit one in
// Your account › Reviews. Limits come from the backend: title up to 120 characters, text up to the shop's limit.
import { useState, type FormEvent } from "react";
import { Star } from "lucide-react";
import { ApiError } from "./session";
import type { ReviewInput, ReviewStatus } from "@/lib/account-types";

const box = "w-full rounded-[12px] border border-border bg-white px-3.5 text-[15px] text-text outline-none focus:border-blue max-[760px]:text-base";
const ratingWords = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

/** What each review status means for the customer. */
export const reviewStatus: Record<ReviewStatus, { label: string; tone: string }> = {
  PENDING: {
    label: "Waiting for the shop’s approval",
    tone: "bg-[#fff6e0] text-[#7a5200]",
  },
  PUBLISHED: { label: "Published", tone: "bg-[#e6f6ef] text-[#1f6b4a]" },
  REJECTED: { label: "Not approved", tone: "bg-[#fff3ef] text-[#8f2f21]" },
  HIDDEN: {
    label: "Hidden by the shop",
    tone: "bg-surface-soft text-text-muted",
  },
};

export function StatusPill({ status }: { status: ReviewStatus }) {
  const s = reviewStatus[status] || reviewStatus.PENDING;
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${s.tone}`}>{s.label}</span>;
}

export function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex gap-0.5" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={size} className={n <= value ? "fill-orange text-orange" : "text-border"} />
      ))}
    </span>
  );
}

type Props = {
  initial?: ReviewInput;
  maxLength: number;
  submitLabel: string;
  onSubmit: (input: ReviewInput) => Promise<void>;
  onCancel?: () => void;
};

export function ReviewForm({ initial, maxLength, submitLabel, onSubmit, onCancel }: Props) {
  const [rating, setRating] = useState(initial?.rating ?? 0);
  const [hover, setHover] = useState(0);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [content, setContent] = useState(initial?.content ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const limit = Math.max(1, Math.min(10000, maxLength || 2000));
  const shown = hover || rating;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!rating) return setError("Please choose a star rating.");
    if (!title.trim()) return setError("Please add a short title.");
    if (!content.trim()) return setError("Please write a few words about the product.");
    setBusy(true);
    setError("");
    try {
      await onSubmit({ rating, title: title.trim(), content: content.trim() });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Your review couldn’t be saved. Please try again.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-4" noValidate>
      <fieldset>
        <legend className="mb-1.5 text-sm font-semibold text-navy">Your rating</legend>
        <div className="flex items-center gap-3">
          <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
            {[1, 2, 3, 4, 5].map((n) => (
              <label
                key={n}
                className="cursor-pointer rounded-md p-0.5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-blue"
                onMouseEnter={() => setHover(n)}
              >
                <input
                  type="radio"
                  name="rating"
                  value={n}
                  checked={rating === n}
                  onChange={() => {
                    setRating(n);
                    setError("");
                  }}
                  className="sr-only"
                />
                <Star size={28} aria-hidden="true" className={n <= shown ? "fill-orange text-orange" : "text-border"} />
                <span className="sr-only">
                  {n} {n === 1 ? "star" : "stars"}, {ratingWords[n]}
                </span>
              </label>
            ))}
          </div>
          <span className="text-sm text-text-muted" aria-hidden="true">
            {ratingWords[shown]}
          </span>
        </div>
      </fieldset>
      <label className="grid gap-1.5 text-sm font-semibold text-navy">
        Title
        <input
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            setError("");
          }}
          maxLength={120}
          className={`${box} h-11`}
          placeholder="Sum it up in a few words"
        />
      </label>
      <label className="grid gap-1.5 text-sm font-semibold text-navy">
        Your review
        <textarea
          value={content}
          onChange={(e) => {
            setContent(e.target.value);
            setError("");
          }}
          maxLength={limit}
          rows={5}
          className={`${box} py-2.5 leading-[1.6]`}
          placeholder="What did you like or not like? How did you use it?"
        />
        <span className="text-right text-xs font-normal text-text-muted">
          {content.length} / {limit}
        </span>
      </label>
      {error && (
        <p role="alert" className="rounded-[12px] bg-[#fff3ef] px-4 py-3 text-sm text-[#8f2f21]">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={busy}
          className="inline-flex h-11 items-center rounded-full bg-blue px-6 text-sm font-semibold text-white enabled:hover:bg-blue-hover disabled:opacity-60"
        >
          {busy ? "Saving…" : submitLabel}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="inline-flex h-11 items-center rounded-full border border-border px-6 text-sm font-semibold text-navy hover:border-navy"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
