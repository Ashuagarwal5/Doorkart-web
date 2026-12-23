"use client";
// Says plainly when the results aren't an exact match for what was typed.
import type { SearchHelp as Help } from "@/lib/search-server";

export function SearchHelp({ term, help, className = "" }: { term: string; help?: Help; className?: string }) {
  if (!help?.corrected && !help?.closest) return null;
  return (
    <p className={`rounded-[12px] bg-blue-tint px-4 py-3 text-sm text-text ${className}`}>
      {help.corrected ? (
        <>
          Nothing found for “{term}”. Showing results for <strong className="text-navy">{help.corrected}</strong>.
        </>
      ) : (
        <>No product matches all of “{term}”. These are the closest.</>
      )}
    </p>
  );
}
