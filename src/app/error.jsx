"use client";
import Link from "next/link";
import { bigEmpty, bigEmptyTitle, button, emptyText, eyebrow } from "@/lib/ui";

export default function ErrorPage({ reset }) {
  return (
    <div className={`container ${bigEmpty}`}>
      <span className={eyebrow}>LET’S TRY THAT AGAIN</span>
      <h1 className={bigEmptyTitle}>A little hiccup.</h1>
      <p className={emptyText}>
        We couldn’t open this page. Your bag is still saved on this device where
        storage is available.
      </p>
      <button className={button} onClick={reset}>
        Try again
      </button>
      <Link
        href="/shop"
        className="inline-flex items-center gap-2.5 text-sm font-semibold"
      >
        Back to the shop →
      </Link>
    </div>
  );
}
