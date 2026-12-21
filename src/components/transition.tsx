"use client";
// A tiny replacement for an animation library: keeps an element mounted while it animates out, and tells the
// caller when to apply the "visible" classes so CSS transitions run in and out. Reduced-motion users get no
// animation (globals.css turns transitions off), only the show/hide.
import { useEffect, useState, type ReactNode } from "react";

export function usePresence(show: boolean, durationMs = 220) {
  const [mounted, setMounted] = useState(show);
  const [visible, setVisible] = useState(show);
  // Mount immediately when shown (state adjusted during render, not in an effect).
  if (show && !mounted) setMounted(true);
  useEffect(() => {
    if (show) {
      // Next frame, so the "hidden" styles are painted first and the transition runs.
      const frame = requestAnimationFrame(() => requestAnimationFrame(() => setVisible(true)));
      return () => cancelAnimationFrame(frame);
    }
    const hide = requestAnimationFrame(() => setVisible(false));
    const timer = window.setTimeout(() => setMounted(false), durationMs);
    return () => {
      cancelAnimationFrame(hide);
      window.clearTimeout(timer);
    };
  }, [show, durationMs]);
  return { mounted, visible };
}

/** Renders `children(visible)` while shown and during its exit transition. */
export function Presence({ show, duration = 220, children }: { show: boolean; duration?: number; children: (visible: boolean) => ReactNode }) {
  const { mounted, visible } = usePresence(show, duration);
  return mounted ? <>{children(visible)}</> : null;
}
