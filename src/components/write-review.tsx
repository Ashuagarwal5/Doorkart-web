"use client";
// "Write a review" on a product page. Asks the backend whether the signed-in customer may review this product
// (by default only after a delivered order of it) and shows their own review if they already wrote one.
// The page itself stays static: this part loads in the browser.
import { useEffect, useState } from "react";
import Link from "next/link";
import { PenLine } from "lucide-react";
import { ReviewForm, Stars, StatusPill } from "./review-form";
import { api, useSession } from "./session";
import type { OwnReview, ReviewEligibility } from "@/lib/account-types";

// `key` is the account the answer belongs to; a different (or new) account means it is still loading.
type State = { key: string | null; status: "ready" | "error"; data: ReviewEligibility | null };

const panel = "mt-5 rounded-[14px] border border-border bg-surface-soft p-5 max-[560px]:p-4";

export function WriteReview({ productId, productSlug }: { productId: string; productSlug: string }) {
  const { account, status } = useSession();
  const [state, setState] = useState<State>({ key: null, status: "ready", data: null });
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState<OwnReview | null>(null);
  const accountId = account?.id ?? null;

  useEffect(() => {
    if (!accountId) return;
    let live = true;
    api<ReviewEligibility>(`/api/account/reviews/product/${encodeURIComponent(productId)}`)
      .then((data) => live && setState({ key: accountId, status: "ready", data }))
      .catch(() => live && setState({ key: accountId, status: "error", data: null }));
    return () => {
      live = false;
    };
  }, [accountId, productId]);

  if (status === "loading") return null;
  if (!account)
    return (
      <p className="mt-4 text-sm text-text-muted">
        Bought this from DoorKart?{" "}
        <Link href={`/signin?next=${encodeURIComponent(`/products/${productSlug}`)}`} className="font-semibold text-blue hover:underline">
          Sign in to write a review
        </Link>
      </p>
    );
  if (state.key !== accountId) return null;
  if (state.status === "error")
    return <p className="mt-4 text-sm text-text-muted">We couldn’t check whether you can review this product just now.</p>;
  if (!state.data) return null;

  const { policy, eligible, previouslyDeleted } = state.data;
  const existing = saved || state.data.existing;
  if (!policy.enabled) return null;

  if (existing)
    return (
      <div className={panel}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-heading text-base font-bold text-navy">Your review</h3>
          <StatusPill status={existing.status} />
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Stars value={existing.rating} />
          <span className="sr-only">{existing.rating} out of 5 stars</span>
          <strong className="text-[15px] text-navy">{existing.title}</strong>
        </div>
        <p className="mt-1.5 line-clamp-3 text-sm whitespace-pre-line text-text">{existing.content}</p>
        {saved && existing.status === "PENDING" && (
          <p className="mt-3 text-sm text-text-muted">Thank you! The shop checks every review before it appears here.</p>
        )}
        <Link href="/account/reviews" className="mt-3 inline-block text-sm font-semibold text-blue hover:underline">
          See or change it in your reviews
        </Link>
      </div>
    );

  if (previouslyDeleted)
    return <p className="mt-4 text-sm text-text-muted">You deleted your review of this product, so another one can’t be posted. Please contact the shop if you need help.</p>;

  if (!eligible) {
    const window = policy.purchaseWindowDays ? ` within ${policy.purchaseWindowDays} days of delivery` : "";
    return (
      <p className="mt-4 text-sm text-text-muted">
        You can review this product{window} after an order of it has been delivered to you{policy.requireCollectedPayment ? " and paid for" : ""}.
      </p>
    );
  }

  if (!open)
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-5 inline-flex h-11 items-center gap-2 rounded-full border border-navy px-5 text-sm font-semibold text-navy hover:bg-navy hover:text-white"
      >
        <PenLine size={16} aria-hidden="true" /> Write a review
      </button>
    );

  return (
    <div className={panel}>
      <h3 className="mb-1 font-heading text-base font-bold text-navy">Write a review</h3>
      <p className="mb-4 text-sm text-text-muted">
        {policy.requireApproval ? "The shop checks every review before it appears. " : ""}Your name is shown as {account.fullName || "DoorKart customer"}.
      </p>
      <ReviewForm
        maxLength={policy.maxContentLength}
        submitLabel="Post review"
        onCancel={() => setOpen(false)}
        onSubmit={async (input) => {
          const review = await api<OwnReview>(`/api/account/reviews/product/${encodeURIComponent(productId)}`, "POST", input);
          setSaved(review);
          setOpen(false);
        }}
      />
    </div>
  );
}
