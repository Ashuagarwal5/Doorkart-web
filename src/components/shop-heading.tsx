"use client";
// The title of /shop. The page's HTML says "Shop all products"; a search or a filtered link gets its own title as soon
// as the query string is read in the browser (the same way the listing below it applies its filters).
import { Suspense, useMemo, useState } from "react";
import { QuerySync } from "./catalog-browser";
import { shopTitle } from "@/lib/shop-title";

export function ShopHeading({ names }: { names: Record<string, string> }) {
  const [query, setQuery] = useState("");
  const { title, text } = useMemo(() => shopTitle(new URLSearchParams(query), names), [query, names]);
  return (
    <header className="mt-4">
      <Suspense fallback={null}>
        <QuerySync onQuery={setQuery} />
      </Suspense>
      <h1 className="display text-[clamp(1.875rem,3.4vw,2.75rem)] font-extrabold break-words text-navy">{title}</h1>
      {text && <p className="mt-1.5 max-w-xl text-[15px] text-text-muted">{text}</p>}
    </header>
  );
}
