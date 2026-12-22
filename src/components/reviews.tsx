// Product reviews, exactly as GET /products/:id/reviews returns them. No seeded or invented ratings:
// when there are none the section says so. Reviews not written by a customer are labelled with their origin.
import type { ReactNode } from "react";
import { BadgeCheck, Star } from "lucide-react";
import type { ReviewPage } from "@/lib/types";

const dateFormat = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex gap-0.5" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={size} className={n <= Math.round(value) ? "fill-orange text-orange" : "text-border"} />
      ))}
    </span>
  );
}

// `action` is the signed-in part (Write a review / your review), rendered under the heading.
export function Reviews({ page, action }: { page: ReviewPage; action?: ReactNode }) {
  const { summary, items } = page;
  const count = summary.count;
  return (
    <section id="reviews" className="mt-14 scroll-mt-28 border-t border-border pt-10" aria-labelledby="reviews-title">
      <h2 id="reviews-title" className="display text-[clamp(1.375rem,2.2vw,1.75rem)] font-extrabold text-navy">
        Ratings & reviews
      </h2>
      {action}
      {count === 0 ? (
        <p className="mt-3 max-w-xl text-[15px] text-text-muted">No reviews yet. Reviews appear here once customers who bought this product share them.</p>
      ) : (
        <div className="mt-6 grid grid-cols-[260px_1fr] gap-10 max-[900px]:grid-cols-1 max-[900px]:gap-6">
          <div>
            <p className="flex items-baseline gap-2">
              <span className="font-heading text-5xl font-extrabold text-navy">{summary.average.toFixed(1)}</span>
              <span className="text-text-muted">out of 5</span>
            </p>
            <Stars value={summary.average} size={20} />
            <p className="mt-1 text-sm text-text-muted">
              {count} {count === 1 ? "review" : "reviews"}
            </p>
            <ul className="mt-4 grid gap-1.5" aria-label="Rating breakdown">
              {[...summary.distribution].sort((a, b) => b.rating - a.rating).map((d) => (
                <li key={d.rating} className="flex items-center gap-2 text-sm text-text-muted">
                  <span className="w-3">{d.rating}</span>
                  <Star size={13} className="fill-orange text-orange" aria-hidden="true" />
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-surface-soft">
                    <span className="block h-full rounded-full bg-orange" style={{ width: `${count ? (d.count / count) * 100 : 0}%` }} />
                  </span>
                  <span className="w-6 text-right">{d.count}</span>
                  <span className="sr-only">{`${d.count} with ${d.rating} stars`}</span>
                </li>
              ))}
            </ul>
          </div>
          <ul className="grid gap-4">
            {items.map((r) => (
              <li key={r.id} className="rounded-[14px] border border-border p-5">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <Stars value={r.rating} />
                  <span className="sr-only">{r.rating} out of 5 stars</span>
                  {r.title && <strong className="text-[15px] text-navy">{r.title}</strong>}
                </div>
                {r.content && <p className="mt-2 text-[15px] leading-[1.7] whitespace-pre-line text-text">{r.content}</p>}
                <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-text-muted">
                  <span className="font-medium text-navy">{r.reviewerName || "DoorKart customer"}</span>
                  <span>{dateFormat.format(new Date(r.createdAt))}</span>
                  {r.verifiedPurchase && (
                    <span className="inline-flex items-center gap-1 text-icon-mint">
                      <BadgeCheck size={14} aria-hidden="true" /> Verified purchase
                    </span>
                  )}
                  {r.origin && r.origin !== "CUSTOMER" && (
                    <span className="rounded-full bg-surface-soft px-2 py-0.5">
                      {r.sourceLabel || (r.origin === "IMPORTED" ? "Imported review" : "Added by the shop")}
                    </span>
                  )}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
