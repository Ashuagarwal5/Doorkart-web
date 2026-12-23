// A product's average from its published reviews, exactly as the backend sends it. Nothing is shown without reviews.
import { Star } from "lucide-react";

type Rating = { average: number; count: number } | null | undefined;
const words = (r: { average: number; count: number }) => `Rated ${r.average.toFixed(1)} out of 5 from ${r.count} ${r.count === 1 ? "review" : "reviews"}`;

/** Small label on a product card's photo. */
export function RatingBadge({ rating }: { rating: Rating }) {
  if (!rating?.count) return null;
  return (
    <span className="pointer-events-none absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-white/95 px-2 py-0.5 text-xs leading-5 font-semibold text-navy">
      <span className="sr-only">{words(rating)}</span>
      <Star size={12} className="fill-orange text-orange" aria-hidden="true" />
      <span aria-hidden="true">
        {rating.average.toFixed(1)} <span className="font-normal text-text-muted">({rating.count})</span>
      </span>
    </span>
  );
}

/** Stars under the product name; leads to the reviews further down the page. */
export function RatingLink({ rating }: { rating: Rating }) {
  if (!rating?.count) return null;
  return (
    <a href="#reviews" className="mt-2 inline-flex min-h-6 items-center gap-2 text-sm hover:underline">
      <span className="inline-flex gap-0.5" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((n) => (
          <Star key={n} size={16} className={n <= Math.round(rating.average) ? "fill-orange text-orange" : "text-border"} />
        ))}
      </span>
      <span className="sr-only">{words(rating)}</span>
      <span aria-hidden="true">
        <strong className="text-navy">{rating.average.toFixed(1)}</strong>{" "}
        <span className="text-blue">
          {rating.count} {rating.count === 1 ? "review" : "reviews"}
        </span>
      </span>
    </a>
  );
}
