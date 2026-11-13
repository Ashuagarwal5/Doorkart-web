"use client";
// The only interactive pieces of the home page. Everything else lives in src/app/page.jsx.
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

// Horizontal scroller with previous / next buttons.
export function Carousel({ children, label }) {
  const track = useRef(null);
  const [edge, setEdge] = useState({ start: true, end: true });
  const measure = useCallback(() => {
    const el = track.current;
    if (el) {
      setEdge({
        start: el.scrollLeft < 8,
        end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 8,
      });
    }
  }, []);
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const frame = requestAnimationFrame(measure);
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [measure]);
  const scroll = (dir) => {
    const el = track.current;
    if (!el) return;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: smooth ? "smooth" : "auto" });
  };
  const navButton =
    "grid size-12 place-items-center rounded-full border border-navy/25 bg-white text-navy transition duration-300 ease-soft not-disabled:hover:bg-navy not-disabled:hover:text-white";
  return (
    <div className="relative">
      <div
        className="flex snap-x snap-mandatory gap-5 overflow-x-auto overscroll-x-contain pb-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        ref={track}
        onScroll={measure}
        role="region"
        aria-label={label}
        tabIndex={0}
      >
        {children}
      </div>
      {!(edge.start && edge.end) && (
        <div className="flex justify-end gap-3">
          <button
            type="button"
            className={navButton}
            aria-label={`Previous in ${label}`}
            disabled={edge.start}
            onClick={() => scroll(-1)}
          >
            <ChevronLeft size={20} />
          </button>
          <button
            type="button"
            className={navButton}
            aria-label={`Next in ${label}`}
            disabled={edge.end}
            onClick={() => scroll(1)}
          >
            <ChevronRight size={20} />
          </button>
        </div>
      )}
    </div>
  );
}

