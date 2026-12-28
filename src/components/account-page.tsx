"use client";
import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, BellRing, Heart, LogOut, MapPin, MessageSquareText, Package, Pencil, Plus, Star, Trash2, UserRound } from "lucide-react";
import { AddressForm, AddressText, areasForPin, useAreas } from "./address-form";
import { useKnownUnread } from "./inbox-store";
import { OrderRow } from "./account-orders";
import { api, setSignedIn, useSession } from "./session";
import { useShopInfo } from "./shop-info";
import type { AccountProfile, AddressInput, OrderPage, SavedAddress } from "@/lib/account-types";

const card = "rounded-[14px] border border-border bg-white p-6 max-[560px]:p-4";
const box =
  "h-11 w-full rounded-[12px] border border-border bg-white px-3.5 text-[15px] font-normal text-text outline-none focus:border-blue max-[760px]:text-base";

export function AccountPage() {
  const router = useRouter();
  const { account, status } = useSession();

  async function signOut() {
    try {
      await api("/api/auth/logout", "POST", {});
    } finally {
      setSignedIn(null);
      router.replace("/");
      router.refresh();
    }
  }

  if (status === "loading") return <div className="h-64 animate-pulse rounded-[14px] bg-surface-soft" aria-busy="true" />;
  if (!account)
    return (
      <div className={card}>
        <p className="text-text-muted">Your session has ended.</p>
        <Link href="/signin?next=/account" className="mt-4 inline-flex h-11 items-center rounded-full bg-blue px-6 text-sm font-semibold text-white">
          Sign in again
        </Link>
      </div>
    );

  return (
    <div className="grid gap-6">
      <QuickLinks />
      <div className="grid grid-cols-[1fr_1.1fr] items-start gap-6 max-[900px]:grid-cols-1">
        <div className="grid min-w-0 grid-cols-1 gap-6">
          <Profile account={account} />
          <RecentOrders />
        </div>
        <Addresses />
      </div>
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={signOut} className="inline-flex h-11 items-center gap-2 rounded-full border border-border px-5 text-sm font-semibold text-navy hover:border-navy">
          <LogOut size={16} aria-hidden="true" /> Sign out
        </button>
        <DeleteAccount />
      </div>
    </div>
  );
}

function QuickLinks() {
  const unread = useKnownUnread();
  const { stockAlerts } = useShopInfo();
  const links = [
    { href: "/account/orders", label: "Orders", icon: Package, note: "" },
    { href: "/wishlist", label: "Wishlist", icon: Heart, note: "" },
    { href: "/account/notifications", label: "Notifications", icon: Bell, note: unread ? String(unread) : "" },
    { href: "/account/reviews", label: "Your reviews", icon: MessageSquareText, note: "" },
    ...(stockAlerts ? [{ href: "/account/stock-alerts", label: "Stock alerts", icon: BellRing, note: "" }] : []),
  ];
  return (
    <nav aria-label="Your account">
      <ul className={`grid gap-4 max-[900px]:grid-cols-2 max-[900px]:gap-3 ${stockAlerts ? "grid-cols-5 max-[900px]:[&>li:last-child]:col-span-2" : "grid-cols-4"}`}>
        {links.map(({ href, label, icon: Icon, note }) => (
          <li key={href}>
            <Link href={href} className="flex h-full items-center gap-3 rounded-[14px] bg-blue-tint p-4 text-[15px] font-semibold text-navy transition-colors hover:bg-blue hover:text-white max-[560px]:p-3 max-[560px]:text-sm">
              <Icon size={20} className="flex-none" aria-hidden="true" />
              <span className="min-w-0 flex-1">{label}</span>
              {note && (
                <span className="flex-none rounded-full bg-orange px-2 py-0.5 text-xs font-bold text-navy">
                  {note}
                  <span className="sr-only"> unread</span>
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function Profile({ account }: { account: AccountProfile }) {
  const [edit, setEdit] = useState(false);
  const [name, setName] = useState(account.fullName || "");
  const [mobile, setMobile] = useState(account.mobile || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const digits = mobile.replace(/\D/g, "");
      const formatted = !mobile.trim() ? "" : mobile.trim().startsWith("+") ? mobile.trim() : digits.length === 10 ? `+91${digits}` : mobile.trim();
      const updated = await api<AccountProfile>("/api/account/me", "PATCH", { fullName: name.trim(), mobile: formatted });
      setSignedIn(updated);
      setEdit(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "We couldn’t save your details.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={card} aria-labelledby="profile-title">
      <div className="flex items-start gap-4">
        <span className="grid size-14 flex-none place-items-center rounded-full bg-blue-tint text-blue">
          <UserRound size={26} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="profile-title" className="font-heading text-lg font-bold text-navy">
            {account.fullName || "Your details"}
          </h2>
          <p className="truncate text-sm text-text-muted">{account.email}</p>
          {account.mobile && <p className="text-sm text-text-muted">{account.mobile}</p>}
        </div>
        {!edit && (
          <button type="button" onClick={() => setEdit(true)} className="tap relative inline-flex items-center gap-1.5 text-sm font-semibold text-blue hover:underline">
            <Pencil size={14} aria-hidden="true" /> Edit
          </button>
        )}
      </div>
      {!account.fullName && !edit && <p className="mt-4 rounded-[12px] bg-orange-tint p-3 text-sm">Add your name so the shop knows who the order is for.</p>}
      {edit && (
        <form onSubmit={save} className="mt-5 grid gap-4" noValidate>
          <label className="grid gap-1.5 text-sm font-semibold text-navy">
            Full name
            <input className={box} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="grid gap-1.5 text-sm font-semibold text-navy">
            Mobile number
            <input className={box} type="tel" autoComplete="tel" placeholder="+91 98765 43210" value={mobile} onChange={(e) => setMobile(e.target.value)} />
          </label>
          {error && (
            <p role="alert" className="rounded-[12px] bg-[#fff3ef] px-4 py-3 text-sm text-[#8f2f21]">
              {error}
            </p>
          )}
          <div className="flex gap-3">
            <button disabled={busy} className="inline-flex h-11 items-center rounded-full bg-blue px-6 text-sm font-semibold text-white enabled:hover:bg-blue-hover">
              {busy ? "Saving…" : "Save"}
            </button>
            <button type="button" onClick={() => setEdit(false)} className="inline-flex h-11 items-center rounded-full border border-border px-6 text-sm font-semibold text-navy">
              Cancel
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

export function useAddresses() {
  const [state, setState] = useState<{ list: SavedAddress[]; loading: boolean; error: string }>({ list: [], loading: true, error: "" });
  const reload = async () => {
    try {
      const list = await api<SavedAddress[]>("/api/account/addresses");
      setState({ list, loading: false, error: "" });
      return list;
    } catch (err) {
      setState({ list: [], loading: false, error: err instanceof Error ? err.message : "We couldn’t load your addresses." });
      return [];
    }
  };
  useEffect(() => {
    let live = true;
    api<SavedAddress[]>("/api/account/addresses")
      .then((list) => live && setState({ list, loading: false, error: "" }))
      .catch((err) => live && setState({ list: [], loading: false, error: err instanceof Error ? err.message : "We couldn’t load your addresses." }));
    return () => {
      live = false;
    };
  }, []);
  return { ...state, reload };
}

function Addresses() {
  const { list, loading, error, reload } = useAddresses();
  const { areas, loading: areasLoading, error: areasError } = useAreas();
  const [editing, setEditing] = useState<SavedAddress | "new" | null>(null);
  const [actionError, setActionError] = useState("");

  const save = async (input: AddressInput) => {
    if (editing && editing !== "new") await api(`/api/account/addresses/${editing.id}`, "PATCH", input);
    else await api("/api/account/addresses", "POST", input);
    await reload();
    setEditing(null);
  };
  const act = async (fn: () => Promise<unknown>) => {
    setActionError("");
    try {
      await fn();
      await reload();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "That didn’t work. Please try again.");
    }
  };

  return (
    <section className={card} aria-labelledby="addresses-title">
      <div className="flex items-center justify-between gap-3">
        <h2 id="addresses-title" className="font-heading text-lg font-bold text-navy">
          Delivery addresses
        </h2>
        {!editing && list.length < 10 && (
          <button type="button" onClick={() => setEditing("new")} className="tap relative inline-flex items-center gap-1.5 text-sm font-semibold text-blue hover:underline">
            <Plus size={15} aria-hidden="true" /> Add address
          </button>
        )}
      </div>
      {error && <p role="alert" className="mt-4 text-sm text-[#8f2f21]">{error}</p>}
      {actionError && <p role="alert" className="mt-4 text-sm text-[#8f2f21]">{actionError}</p>}
      {editing ? (
        <div className="mt-5">
          <AddressForm initial={editing === "new" ? null : editing} onSave={save} onCancel={() => setEditing(null)} />
        </div>
      ) : loading ? (
        <div className="mt-5 h-24 animate-pulse rounded-[12px] bg-surface-soft" />
      ) : list.length === 0 ? (
        <div className="mt-5 flex flex-col items-start gap-3 rounded-[12px] bg-surface-soft p-5">
          <MapPin size={22} className="text-blue" aria-hidden="true" />
          <p className="text-sm text-text-muted">No saved addresses yet. Add one now, or at checkout.</p>
        </div>
      ) : (
        <ul className="mt-5 grid gap-3">
          {list.map((a) => (
            <li key={a.id} className={`rounded-[12px] border p-4 ${a.isDefault ? "border-blue bg-blue-tint/40" : "border-border"}`}>
              <div className="flex flex-wrap items-center gap-2">
                <strong className="text-[15px] text-navy">{a.fullName}</strong>
                <span className="rounded-full bg-surface-soft px-2 py-0.5 text-xs font-medium text-navy">{a.label}</span>
                {a.isDefault && <span className="rounded-full bg-blue px-2 py-0.5 text-xs font-medium text-white">Default</span>}
                {!areasLoading && !areasError && !areasForPin(areas, a.pincode).length && <span className="rounded-full bg-orange-tint px-2 py-0.5 text-xs font-medium text-orange-text">No online delivery yet</span>}
              </div>
              <AddressText address={a} />
              <div className="mt-1 -mb-2 flex flex-wrap gap-x-5 text-sm font-semibold">
                <button type="button" onClick={() => setEditing(a)} className="inline-flex min-h-11 items-center gap-1 text-blue hover:underline">
                  <Pencil size={13} aria-hidden="true" /> Edit
                </button>
                {!a.isDefault && (
                  <button type="button" onClick={() => act(() => api(`/api/account/addresses/${a.id}/default`, "POST", {}))} className="inline-flex min-h-11 items-center gap-1 text-blue hover:underline">
                    <Star size={13} aria-hidden="true" /> Make default
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => window.confirm("Delete this address?") && act(() => api(`/api/account/addresses/${a.id}`, "DELETE"))}
                  className="inline-flex min-h-11 items-center gap-1 text-[#8f2f21] hover:underline"
                >
                  <Trash2 size={13} aria-hidden="true" /> Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function DeleteAccount() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState("");
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="inline-flex h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold text-[#8f2f21] hover:underline">
        <Trash2 size={16} aria-hidden="true" /> Delete account
      </button>
    );
  return (
    <div className="w-full rounded-[14px] border border-[#efc6bb] bg-[#fff3ef] p-4 text-sm">
      <p className="font-semibold text-[#8f2f21]">Delete your DoorKart account?</p>
      <p className="mt-1 text-text">
        This removes your account, wishlist, saved addresses and sign-ins on the website and in the app. It cannot be undone. Orders you already placed stay in the shop’s
        records. Type <strong>DELETE</strong> to confirm.
      </p>
      <input className={`${box} mt-3`} value={typed} onChange={(e) => setTyped(e.target.value)} aria-label="Type DELETE to confirm" />
      {error && <p role="alert" className="mt-2 text-[#8f2f21]">{error}</p>}
      <div className="mt-3 flex gap-3">
        <button
          type="button"
          disabled={typed !== "DELETE"}
          onClick={async () => {
            try {
              await api("/api/account/me", "DELETE");
              setSignedIn(null);
              router.replace("/");
              router.refresh();
            } catch (err) {
              setError(err instanceof Error ? err.message : "We couldn’t delete the account.");
            }
          }}
          className="inline-flex h-10 items-center rounded-full bg-[#8f2f21] px-5 font-semibold text-white"
        >
          Delete permanently
        </button>
        <button type="button" onClick={() => setOpen(false)} className="inline-flex h-10 items-center rounded-full border border-border bg-white px-5 font-semibold text-navy">
          Keep my account
        </button>
      </div>
    </div>
  );
}

function RecentOrders() {
  const [state, setState] = useState<{ data: OrderPage | null; error: boolean; loading: boolean }>({ data: null, error: false, loading: true });
  useEffect(() => {
    let live = true;
    api<OrderPage>("/api/account/orders?page=1")
      .then((data) => live && setState({ data, error: false, loading: false }))
      .catch(() => live && setState({ data: null, error: true, loading: false }));
    return () => {
      live = false;
    };
  }, []);
  const orders = state.data?.items.slice(0, 3) || [];
  return (
    <section className={card} aria-labelledby="recent-orders-title">
      <div className="flex items-center justify-between gap-3">
        <h2 id="recent-orders-title" className="font-heading text-lg font-bold text-navy">
          Recent orders
        </h2>
        {orders.length > 0 && (
          <Link href="/account/orders" className="tap relative text-sm font-semibold text-blue hover:underline">
            All orders
          </Link>
        )}
      </div>
      {state.loading ? (
        <div className="mt-4 h-20 animate-pulse rounded-[12px] bg-surface-soft" />
      ) : state.error ? (
        <p className="mt-3 text-sm text-text-muted">We couldn’t load your orders just now.</p>
      ) : orders.length === 0 ? (
        <p className="mt-3 text-sm text-text-muted">No orders yet. Orders from the website and the DoorKart app appear here.</p>
      ) : (
        <ul className="mt-4 grid gap-3">
          {orders.map((o) => (
            <li key={o.orderNumber}>
              <OrderRow order={o} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
