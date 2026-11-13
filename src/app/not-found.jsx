import Link from "next/link";
import { bigEmpty, bigEmptyTitle, button, buttonOutline, emptyText, eyebrow } from "@/lib/ui";

export default function NotFound() {
  return (
    <div className={`container ${bigEmpty}`}>
      <span className={eyebrow}>Error 404</span>
      <h1 className={bigEmptyTitle}>
        This door leads <em className="text-blue">somewhere else.</em>
      </h1>
      <p className={emptyText}>The page or product you’re looking for isn’t available. It may have moved, or the link may be mistyped.</p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link href="/shop" className={button}>Find something new</Link>
        <Link href="/" className={buttonOutline}>Back to home</Link>
      </div>
    </div>
  );
}
