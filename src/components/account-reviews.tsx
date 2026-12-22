"use client";
// Your account › Reviews: the customer's own reviews with their status and any note from the shop.
// Edit and delete appear only where the shop's review rules allow them (canEdit / canDelete from the backend).
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, MessageSquareText, Pencil, Trash2 } from "lucide-react";
import { ReviewForm, Stars, StatusPill } from "./review-form";
import { api } from "./session";
import type { OwnReview, OwnReviewPage } from "@/lib/account-types";

const dateFormat = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

type State = { loading: boolean; error: string; data: OwnReviewPage | null };

export function AccountReviews() {
  const [state, setState] = useState<State>({ loading: true, error: "", data: null });
  const [items, setItems] = useState<OwnReview[]>([]);
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    api<OwnReviewPage>(`/api/account/reviews?page=${page}`)
      .then((data) => {
        if (!live) return;
        setItems((prev) => (page === 1 ? data.items : [...prev, ...data.items.filter((r) => !prev.some((p) => p.id === r.id))]));
        setState({ loading: false, error: "", data });
      })
      .catch((e) => live && setState({ loading: false, error: e instanceof Error ? e.message : "We couldn’t load your reviews.", data: null }));
    return () => {
      live = false;
    };
  }, [page, attempt]);

  if (state.loading && !items.length)
    return (
      <div className="grid gap-3" aria-busy="true" aria-label="Loading your reviews">
        {[0, 1].map((n) => (
          <div key={n} className="h-36 animate-pulse rounded-[14px] bg-surface-soft" />
        ))}
      </div>
    );
  if (state.error && !items.length)
    return (
      <div role="alert" className="rounded-[14px] bg-[#fff3ef] p-5 text-sm text-[#8f2f21]">
        {state.error}{" "}
        <button
          type="button"
          className="font-semibold underline"
          onClick={() => {
            setState({ loading: true, error: "", data: null });
            setAttempt((n) => n + 1);
          }}
        >
          Try again
        </button>
      </div>
    );
  if (!items.length)
    return (
      <div className="flex flex-col items-center gap-3 rounded-[14px] bg-surface-soft px-5 py-12 text-center">
        <MessageSquareText size={40} className="text-blue/60" aria-hidden="true" />
        <h2 className="font-heading text-xl font-bold text-navy">No reviews yet</h2>
        <p className="max-w-md text-sm text-text-muted">
          Once an order has been delivered, open any product you bought and choose Write a review. Your reviews show up here.
        </p>
        <Link href="/account/orders" className="mt-2 inline-flex h-11 items-center gap-2 rounded-full bg-orange px-6 text-sm font-semibold text-navy hover:bg-orange-hover">
          Your orders <ArrowRight size={16} />
        </Link>
      </div>
    );

  const data = state.data;
  const total = data?.pagination.total ?? items.length;
  const more = data ? data.pagination.page < data.pagination.totalPages : false;
  return (
    <div>
      <p className="mb-3 text-sm text-text-muted">
        {total} {total === 1 ? "review" : "reviews"}
        {data?.policy.requireApproval ? " · The shop checks every review before it appears on the product page." : ""}
      </p>
      <ul className="grid gap-4">
        {items.map((r) => (
          <li key={r.id}>
            <ReviewCard
              review={r}
              maxLength={data?.policy.maxContentLength ?? 2000}
              onChange={(next) => setItems((list) => (next ? list.map((x) => (x.id === r.id ? next : x)) : list.filter((x) => x.id !== r.id)))}
            />
          </li>
        ))}
      </ul>
      {more && (
        <div className="mt-6 text-center">
          <button
            type="button"
            disabled={state.loading}
            onClick={() => {
              setState((s) => ({ ...s, loading: true }));
              setPage((p) => p + 1);
            }}
            className="inline-flex h-10 items-center rounded-full border border-border px-5 text-sm font-semibold text-navy enabled:hover:border-navy disabled:opacity-60"
          >
            {state.loading ? "Loading…" : "Show more"}
          </button>
        </div>
      )}
    </div>
  );
}

function ReviewCard({ review, maxLength, onChange }: { review: OwnReview; maxLength: number; onChange: (next: OwnReview | null) => void }) {
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    if (!window.confirm("Delete this review? You won’t be able to post another review of this product.")) return;
    setBusy(true);
    setError("");
    try {
      await api(`/api/account/reviews/${review.id}`, "DELETE");
      onChange(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "The review couldn’t be deleted.");
      setBusy(false);
    }
  }

  return (
    <article className="rounded-[14px] border border-border bg-white p-5 max-[560px]:p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <Link href={`/products/${review.productId}`} className="font-heading text-[15px] font-bold text-navy hover:text-blue hover:underline">
          {review.productName}
        </Link>
        <StatusPill status={review.status} />
      </div>
      {editing ? (
        <div className="mt-4">
          <ReviewForm
            initial={{ rating: review.rating, title: review.title, content: review.content }}
            maxLength={maxLength}
            submitLabel="Save changes"
            onCancel={() => setEditing(false)}
            onSubmit={async (input) => {
              const next = await api<OwnReview>(`/api/account/reviews/${review.id}`, "PATCH", input);
              onChange(next);
              setEditing(false);
            }}
          />
        </div>
      ) : (
        <>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Stars value={review.rating} />
            <span className="sr-only">{review.rating} out of 5 stars</span>
            <strong className="text-[15px] text-navy">{review.title}</strong>
          </div>
          <p className="mt-1.5 text-[15px] leading-[1.7] whitespace-pre-line text-text">{review.content}</p>
          {review.moderationNote && (
            <p className="mt-3 rounded-[12px] bg-surface-soft px-4 py-3 text-sm text-text">
              <span className="font-semibold text-navy">Note from the shop: </span>
              {review.moderationNote}
            </p>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] text-text-muted">
            <span>
              Written {dateFormat.format(new Date(review.createdAt))}
              {review.updatedAt !== review.createdAt ? ` · edited ${dateFormat.format(new Date(review.updatedAt))}` : ""}
            </span>
            {review.verifiedPurchase && <span className="text-icon-mint">Verified purchase</span>}
            {review.canEdit && (
              <button type="button" onClick={() => setEditing(true)} className="inline-flex items-center gap-1 font-semibold text-blue hover:underline">
                <Pencil size={13} aria-hidden="true" /> Edit
              </button>
            )}
            {review.canDelete && (
              <button type="button" disabled={busy} onClick={remove} className="inline-flex items-center gap-1 font-semibold text-[#b03a2e] hover:underline disabled:opacity-60">
                <Trash2 size={13} aria-hidden="true" /> {busy ? "Deleting…" : "Delete"}
              </button>
            )}
          </div>
          {error && (
            <p role="alert" className="mt-3 text-sm text-[#8f2f21]">
              {error}
            </p>
          )}
        </>
      )}
    </article>
  );
}
