"use client";
import { useId, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

/** A footer column. On phones it is one line that opens when tapped, so the footer stays short. */
export function FooterGroup({ title, children, links = true, className = "" }: { title: string; children: ReactNode; links?: boolean; className?: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const Box = links ? "nav" : "div";
  return (
    <Box {...(links ? { "aria-label": title } : {})} className={`footer-groups max-[760px]:border-b max-[760px]:border-white/12 ${className}`}>
      <h2 className="font-heading text-sm font-bold text-white min-[761px]:mb-3">
        <span className="max-[760px]:hidden">{title}</span>
        <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((v) => !v)} className="flex min-h-12 w-full items-center justify-between text-left min-[761px]:hidden">
          {title}
          <ChevronDown size={18} className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`} aria-hidden="true" />
        </button>
      </h2>
      <div id={id} className={open ? "max-[760px]:pb-3" : "max-[760px]:hidden"}>
        {children}
      </div>
    </Box>
  );
}
