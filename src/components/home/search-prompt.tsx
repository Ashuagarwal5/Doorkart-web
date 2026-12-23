"use client";
import { Search } from "lucide-react";

/** Search field look-alike at the top of the phone home page; opens the header's search. */
export function SearchPrompt() {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event("doorkart:search"))}
      className="mb-6 flex h-12 w-full items-center gap-3 rounded-full bg-white pr-1.5 pl-4 text-left text-[15px] text-text-muted min-[901px]:hidden"
    >
      <Search size={19} className="flex-none text-blue" aria-hidden="true" />
      <span className="flex-1 truncate">What are you looking for?</span>
      <span className="rounded-full bg-blue px-4 py-2 text-[13px] font-semibold text-white">Search</span>
    </button>
  );
}
