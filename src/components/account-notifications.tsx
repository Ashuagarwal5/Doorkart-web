"use client";
// Your account › Notifications: the same inbox as the DoorKart app (order updates, review decisions, shop news).
// Opening one marks it as read and goes to the page it is about; the backend names a screen, never a URL.
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, BellOff, ChevronRight } from "lucide-react";
import { api } from "./session";
import { setUnread } from "./inbox-store";
import { loadUnoptimized } from "@/lib/format";
import { notificationHref } from "@/lib/notification-link";
import { button } from "@/lib/ui";
import type { InboxItem, InboxPage } from "@/lib/account-types";

const timeFormat = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

type State = { loading: boolean; error: string; data: InboxPage | null };

export function AccountNotifications() {
  const router = useRouter();
  const [state, setState] = useState<State>({ loading: true, error: "", data: null });
  const [items, setItems] = useState<InboxItem[]>([]);
  const [unread, setUnreadHere] = useState(0);
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [marking, setMarking] = useState(false);

  useEffect(() => {
    let live = true;
    api<InboxPage>(`/api/account/notifications?page=${page}`)
      .then((data) => {
        if (!live) return;
        setItems((prev) => (page === 1 ? data.items : [...prev, ...data.items.filter((n) => !prev.some((p) => p.id === n.id))]));
        setUnreadHere(data.unreadCount);
        setUnread(data.unreadCount);
        setState({ loading: false, error: "", data });
      })
      .catch((e) => live && setState({ loading: false, error: e instanceof Error ? e.message : "We couldn’t load your notifications.", data: null }));
    return () => {
      live = false;
    };
  }, [page, attempt]);

  function changeUnread(next: number) {
    setUnreadHere(next);
    setUnread(next);
  }

  async function open(item: InboxItem) {
    const href = notificationHref(item.targetScreen, item.targetParams);
    if (!item.readAt) {
      setItems((list) => list.map((n) => (n.id === item.id ? { ...n, readAt: new Date().toISOString() } : n)));
      changeUnread(Math.max(0, unread - 1));
      // Marking as read must not hold up opening the page.
      void api(`/api/account/notifications/${item.id}/read`, "POST", {}).catch(() => {});
    }
    if (href !== "/account/notifications") router.push(href);
  }

  async function markAll() {
    setMarking(true);
    try {
      await api("/api/account/notifications/read-all", "POST", {});
      const now = new Date().toISOString();
      setItems((list) => list.map((n) => (n.readAt ? n : { ...n, readAt: now })));
      changeUnread(0);
    } catch {
      // The button stays; the customer can try again.
    } finally {
      setMarking(false);
    }
  }

  if (state.loading && !items.length)
    return (
      <div className="grid gap-3" aria-busy="true" aria-label="Loading your notifications">
        {[0, 1, 2].map((n) => (
          <div key={n} className="h-20 animate-pulse rounded-[14px] bg-surface-soft" />
        ))}
      </div>
    );
  if (state.error && !items.length)
    return (
      <div role="alert" className="rounded-[14px] bg-[#fff3ef] p-5 text-sm text-[#8f2f21]">
        {state.error}{" "}
        <button
          type="button"
          className="font-semibold underline"
          onClick={() => {
            setState({ loading: true, error: "", data: null });
            setAttempt((n) => n + 1);
          }}
        >
          Try again
        </button>
      </div>
    );
  if (!items.length)
    return (
      <div className="flex flex-col items-center gap-3 rounded-[14px] bg-surface-soft px-5 py-12 text-center">
        <BellOff size={40} className="text-blue/60" aria-hidden="true" />
        <h2 className="font-heading text-xl font-bold text-navy">No notifications yet</h2>
        <p className="max-w-md text-sm text-text-muted">Updates about your orders and reviews appear here, the same as in the DoorKart app.</p>
        <Link href="/account/orders" className={button}>
          See your orders
        </Link>
      </div>
    );

  const data = state.data;
  const more = data ? data.pagination.page < data.pagination.totalPages : false;
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-text-muted" aria-live="polite">
          {unread > 0 ? `${unread} unread` : "All caught up"}
        </p>
        {unread > 0 && (
          <button type="button" onClick={markAll} disabled={marking} className="tap relative text-sm font-semibold text-blue hover:underline disabled:opacity-60">
            {marking ? "Marking…" : "Mark all as read"}
          </button>
        )}
      </div>
      <ul className="grid gap-2">
        {items.map((n) => {
          const isUnread = !n.readAt;
          const leads = notificationHref(n.targetScreen, n.targetParams) !== "/account/notifications";
          return (
            <li key={n.id}>
              <button
                type="button"
                onClick={() => open(n)}
                className={`flex w-full items-start gap-3 rounded-[14px] border p-4 text-left transition-colors hover:border-navy ${
                  isUnread ? "border-blue/30 bg-blue-tint" : "border-border bg-white"
                }`}
              >
                <span className="relative grid size-11 flex-none place-items-center overflow-hidden rounded-[10px] bg-white text-blue">
                  {n.imageUrl ? (
                    <Image src={n.imageUrl} alt="" fill sizes="44px" className="object-contain p-1" unoptimized={loadUnoptimized(n.imageUrl)} />
                  ) : (
                    <Bell size={20} aria-hidden="true" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    {isUnread && <span className="size-2 flex-none rounded-full bg-orange" aria-hidden="true" />}
                    <span className={`text-[15px] text-navy ${isUnread ? "font-bold" : "font-semibold"}`}>{n.title}</span>
                    {isUnread && <span className="sr-only">(unread)</span>}
                  </span>
                  {n.body && <span className="mt-0.5 block text-sm whitespace-pre-line text-text">{n.body}</span>}
                  <span className="mt-1 block text-xs text-text-muted">{timeFormat.format(new Date(n.createdAt))}</span>
                </span>
                {leads && <ChevronRight size={18} className="mt-3 flex-none text-text-muted" aria-hidden="true" />}
              </button>
            </li>
          );
        })}
      </ul>
      {more && (
        <div className="mt-6 text-center">
          <button
            type="button"
            disabled={state.loading}
            onClick={() => {
              setState((s) => ({ ...s, loading: true }));
              setPage((p) => p + 1);
            }}
            className="inline-flex h-10 items-center rounded-full border border-border px-5 text-sm font-semibold text-navy enabled:hover:border-navy disabled:opacity-60"
          >
            {state.loading ? "Loading…" : "Show more"}
          </button>
        </div>
      )}
    </div>
  );
}
