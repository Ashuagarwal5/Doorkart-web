"use client";
import Link from "next/link";
import { RefreshCw } from "lucide-react";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="container flex min-h-[55vh] flex-col items-center justify-center gap-4 py-14 text-center" role="alert">
      <span className="grid size-16 place-items-center rounded-full bg-orange-tint text-orange-text">
        <RefreshCw size={28} aria-hidden="true" />
      </span>
      <h1 className="display text-[clamp(1.875rem,3.4vw,2.5rem)] font-extrabold text-navy">Something went wrong.</h1>
      <p className="max-w-md text-[15px] text-text-muted">We couldn’t open this page. Your bag is still saved on this device.</p>
      <div className="mt-2 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={reset} className="inline-flex h-11 items-center rounded-full bg-blue px-6 text-sm font-semibold text-white hover:bg-blue-hover">
          Try again
        </button>
        <Link href="/shop" className="inline-flex h-11 items-center rounded-full border border-border px-6 text-sm font-semibold text-navy hover:border-navy">
          Back to the shop
        </Link>
      </div>
    </div>
  );
}
