"use client";
// The number of unread notifications, for the header badge. Read from /api/account/notifications/unread-count when
// the customer signs in, then again at most every 30 seconds when they move to another page or come back to the
// tab. The notifications page sets it directly after marking items as read.
import { useEffect, useSyncExternalStore } from "react";

let unread = 0;
let lastFetch = 0;
let pending = false;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function setUnread(count: number) {
  const next = Math.max(0, Math.floor(count) || 0);
  if (next === unread) return;
  unread = next;
  listeners.forEach((listener) => listener());
}

export async function refreshUnread(force = false) {
  if (pending || (!force && Date.now() - lastFetch < 30000)) return;
  pending = true;
  lastFetch = Date.now();
  try {
    const res = await fetch("/api/account/notifications/unread-count", { cache: "no-store" });
    if (res.ok) setUnread(Number((await res.json())?.unreadCount));
  } catch {
    // Keep the last known count; the badge is only a hint.
  } finally {
    pending = false;
  }
}

/** The count the header last read, without asking again. */
export const useKnownUnread = () => useSyncExternalStore(subscribe, () => unread, () => 0);

/** The unread count while someone is signed in (0 otherwise). `path` lets a page change trigger a refresh. */
export function useUnreadCount(accountId: string | null, path: string) {
  const count = useSyncExternalStore(subscribe, () => unread, () => 0);

  useEffect(() => {
    if (!accountId) {
      lastFetch = 0;
      setUnread(0);
      return;
    }
    void refreshUnread(true);
    const onVisible = () => {
      if (document.visibilityState === "visible") void refreshUnread();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [accountId]);

  useEffect(() => {
    if (accountId && path) void refreshUnread();
  }, [accountId, path]);

  return accountId ? count : 0;
}
