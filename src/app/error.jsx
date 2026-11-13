"use client";
import Link from "next/link";
import { bigEmpty, bigEmptyTitle, button, buttonOutline, emptyText, eyebrow } from "@/lib/ui";

export default function ErrorPage({ reset }) {
  return (
    <div className={`container ${bigEmpty}`} role="alert">
      <span className={eyebrow}>Something went wrong</span>
      <h1 className={bigEmptyTitle}>A little hiccup.</h1>
      <p className={emptyText}>We couldn’t open this page. Your bag is still saved on this device where storage is available.</p>
      <div className="flex flex-wrap justify-center gap-3">
        <button className={button} onClick={reset}>Try again</button>
        <Link href="/shop" className={buttonOutline}>Back to the shop</Link>
      </div>
    </div>
  );
}
