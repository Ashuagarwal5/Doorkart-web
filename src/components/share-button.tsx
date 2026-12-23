"use client";
// Shares the page: the phone's own share sheet (WhatsApp and so on) where there is one, otherwise copies the link.
import { useState } from "react";
import { Check, Share2 } from "lucide-react";

export function ShareButton({ title, path }: { title: string; path: string }) {
  const [done, setDone] = useState("");
  async function share() {
    const url = `${window.location.origin}${path}`;
    try {
      if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setDone("Link copied");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return; // closed the share sheet
      setDone("Couldn’t copy the link");
    }
    window.setTimeout(() => setDone(""), 2500);
  }
  return (
    <>
      <button
        type="button"
        onClick={share}
        className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-blue hover:bg-blue-tint"
      >
        {done === "Link copied" ? <Check size={16} aria-hidden="true" /> : <Share2 size={16} aria-hidden="true" />}
        {done || "Share"}
      </button>
      <span role="status" className="sr-only">
        {done}
      </span>
    </>
  );
}
