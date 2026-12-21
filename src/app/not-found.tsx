import Link from "next/link";
import { ArrowRight, SearchX } from "lucide-react";

export default function NotFound() {
  return (
    <div className="container flex min-h-[55vh] flex-col items-center justify-center gap-4 py-14 text-center">
      <span className="grid size-16 place-items-center rounded-full bg-blue-tint text-blue">
        <SearchX size={30} aria-hidden="true" />
      </span>
      <h1 className="display text-[clamp(1.875rem,3.4vw,2.5rem)] font-extrabold text-navy">This page isn’t here.</h1>
      <p className="max-w-md text-[15px] text-text-muted">The page or product may have moved, or the link may be mistyped.</p>
      <div className="mt-2 flex flex-wrap justify-center gap-3">
        <Link href="/shop" className="inline-flex h-11 items-center gap-2 rounded-full bg-orange px-6 text-sm font-semibold text-navy hover:bg-orange-hover">
          Shop all products <ArrowRight size={16} />
        </Link>
        <Link href="/" className="inline-flex h-11 items-center rounded-full border border-border px-6 text-sm font-semibold text-navy hover:border-navy">
          Back to home
        </Link>
      </div>
    </div>
  );
}
