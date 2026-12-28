"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import {
  ArrowRight,
  Bell,
  ChevronDown,
  Heart,
  History,
  Home,
  LayoutGrid,
  Menu,
  MessageCircle,
  PackageSearch,
  Phone,
  Search,
  SearchX,
  ShoppingBag,
  Store,
  UserRound,
  Wallet,
  X,
} from "lucide-react";
import { useCart } from "./store-provider";
import { Brand } from "./brand";
import { PinPicker } from "./pin-picker";
import { Presence } from "./transition";
import { useSession } from "./session";
import { useUnreadCount } from "./inbox-store";
import { clearSearches, rememberSearch, useRecentSearches } from "./recent-searches";
import { SearchHelp } from "./search-help";
import { storeRequest } from "@/lib/client-api";
import { loadUnoptimized, money, productImage } from "@/lib/format";
import { toShopInfo, whatsappLink } from "@/lib/shop";
import { topLevel } from "@/lib/merch";
import type { Category, Product, ProductPage, Shop } from "@/lib/types";

export { Brand };

const FOCUSABLE = 'a[href],button:not(:disabled),input,[tabindex]:not([tabindex="-1"])';
const iconButton =
  "relative grid size-10 place-items-center rounded-full text-navy transition-colors duration-200 hover:bg-blue-tint";

// Navy top bar: three factual promises. No delivery-time claims.
function PromiseBar({ shop, ordersHref }: { shop: Shop | null; ordersHref: string }) {
  const info = toShopInfo(shop);
  return (
    <div className="bg-navy text-[13px] leading-5 text-white/90">
      <div className="container flex h-9 items-center justify-between gap-6 max-[760px]:justify-center">
        <ul className="flex items-center gap-6 max-[760px]:gap-4">
          <li className="flex items-center gap-1.5 max-[760px]:hidden">
            <Store size={14} className="text-orange" aria-hidden="true" /> Our own local shop
          </li>
          <li className="flex items-center gap-1.5">
            <Wallet size={14} className="text-orange" aria-hidden="true" /> Cash on Delivery
          </li>
          <li className="flex items-center gap-1.5">
            <Phone size={14} className="text-orange" aria-hidden="true" />
            <a href={`tel:+91${info.phone}`} className="hover:underline">
              Call
            </a>
            <span aria-hidden="true">/</span>
            <a href={whatsappLink(info.whatsapp, "Hi DoorKart!")} target="_blank" rel="noopener noreferrer" className="hover:underline">
              WhatsApp
            </a>
            <span className="max-[560px]:hidden">+91 {info.phone}</span>
          </li>
        </ul>
        <div className="flex items-center gap-5 max-[760px]:hidden">
          {info.hours && <span className="text-white/70">{info.hours}</span>}
          <Link href={ordersHref} className="inline-flex items-center gap-1.5 hover:underline">
            <PackageSearch size={14} aria-hidden="true" /> Track order
          </Link>
        </div>
      </div>
    </div>
  );
}

type SearchState = { status: "idle" | "loading" | "done" | "error"; items: Product[]; total?: number; help?: ProductPage["help"]; error: string };

// Live product search with debounce, thumbnails and keyboard navigation (Up/Down/Esc).
function SearchOverlay({ open, onClose, categories, shop, initial = "" }: { open: boolean; onClose: () => void; categories: Category[]; shop: Shop | null; initial?: string }) {
  const router = useRouter();
  const recent = useRecentSearches();
  const input = useRef<HTMLInputElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [term, setTerm] = useState(initial);
  const [state, setState] = useState<SearchState>({ status: "idle", items: [], error: "" });
  const q = term.trim();

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const frame = requestAnimationFrame(() => input.current?.focus());
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab" && panel.current) {
        const items = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
        if (!items.length) return;
        if (e.shiftKey && document.activeElement === items[0]) {
          e.preventDefault();
          items.at(-1)?.focus();
        } else if (!e.shiftKey && document.activeElement === items.at(-1)) {
          e.preventDefault();
          items[0].focus();
        }
      }
      if ((e.key === "ArrowDown" || e.key === "ArrowUp") && panel.current) {
        const links = [input.current, ...panel.current.querySelectorAll<HTMLElement>("[data-result]")];
        const index = links.indexOf(document.activeElement as HTMLElement);
        if (index === -1) return;
        e.preventDefault();
        const next = e.key === "ArrowDown" ? Math.min(links.length - 1, index + 1) : Math.max(0, index - 1);
        links[next]?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open || q.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setState((s) => ({ ...s, status: "loading", error: "" }));
      storeRequest(`/products?${new URLSearchParams({ search: q.slice(0, 100), limit: "6", sort: "relevance" })}`, {
        signal: controller.signal,
      })
        .then((data: Partial<ProductPage>) => setState({ status: "done", items: data.items || [], total: data.pagination?.total, help: data.help, error: "" }))
        .catch((e: Error) => {
          if (!controller.signal.aborted) setState({ status: "error", items: [], error: e.message });
        });
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [q, open]);

  const matchedCategories = q.length >= 2 ? categories.filter((c) => c.name.toLowerCase().includes(q.toLowerCase())) : [];
  const showing: SearchState = q.length >= 2 ? state : { status: "idle", items: [], error: "" };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!q) return;
    openResults(q);
  };
  // A finished search is remembered, and the field is empty next time (once the panel has faded out).
  const finish = (value: string) => {
    rememberSearch(value);
    onClose();
    window.setTimeout(() => setTerm(""), 250);
  };
  const openResults = (value: string) => {
    router.push(`/shop?search=${encodeURIComponent(value)}`);
    finish(value);
  };
  const chip = "rounded-full bg-surface-soft px-4 py-2 text-sm font-medium text-navy hover:bg-blue-tint";

  return (
    <Presence show={open} duration={180}>
      {(visible) => (
        <div className={`fixed inset-0 z-[85] transition-opacity duration-150 ${visible ? "opacity-100" : "opacity-0"}`}>
          <div className="absolute inset-0 bg-navy/50" onClick={onClose} aria-hidden="true" />
          <div ref={panel} role="dialog" aria-modal="true" aria-label="Search DoorKart" className="relative max-h-[92svh] overflow-y-auto bg-white pt-4 pb-6 shadow-lift">
            <div className="container max-w-[820px]">
              <form role="search" onSubmit={submit} className="flex items-center gap-3 rounded-full border-2 border-blue bg-white pr-1.5 pl-4">
                <Search size={20} className="flex-none text-blue" aria-hidden="true" />
                <input
                  ref={input}
                  value={term}
                  onChange={(e) => setTerm(e.target.value)}
                  type="search"
                  maxLength={100}
                  placeholder="Search stationery, gifts, toys…"
                  aria-label="Search products"
                  className="h-12 min-w-0 flex-1 bg-transparent text-lg text-navy outline-none placeholder:text-text-muted [&::-webkit-search-cancel-button]:hidden"
                />
                {term && (
                  <button type="button" onClick={() => { setTerm(""); input.current?.focus(); }} className="text-sm font-semibold text-text-muted hover:text-navy">
                    Clear
                  </button>
                )}
                <button type="button" onClick={onClose} aria-label="Close search" className={iconButton}>
                  <X size={20} />
                </button>
              </form>

              <div className="pt-6" aria-live="polite">
                {q.length < 2 && recent.length > 0 && (
                  <div className="mb-6">
                    <div className="mb-3 flex items-center justify-between">
                      <p className="font-heading text-sm font-bold text-navy">Recent searches</p>
                      <button type="button" onClick={() => { clearSearches(); input.current?.focus(); }} className="px-1 text-sm font-semibold text-blue hover:underline" aria-label="Clear recent searches">
                        Clear
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {recent.map((s) => (
                        <button key={s} type="button" onClick={() => openResults(s)} data-result className={`${chip} inline-flex max-w-full items-center gap-2`}>
                          <History size={15} className="flex-none text-text-muted" aria-hidden="true" /> <span className="truncate">{s}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {q.length < 2 && (
                  <div>
                    <p className="mb-3 font-heading text-sm font-bold text-navy">Popular categories</p>
                    <div className="flex flex-wrap gap-2">
                      {topLevel(categories).map((c) => (
                        <Link key={c.id} href={`/categories/${c.slug}`} onClick={onClose} data-result className={chip}>
                          {c.name}
                        </Link>
                      ))}
                      <Link href="/shop?new=true" onClick={onClose} data-result className={chip}>
                        New arrivals
                      </Link>
                    </div>
                  </div>
                )}
                {matchedCategories.length > 0 && (
                  <div className="mb-6 flex flex-wrap gap-2">
                    {matchedCategories.map((c) => (
                      <Link key={c.id} href={`/categories/${c.slug}`} onClick={onClose} data-result className="inline-flex items-center gap-1.5 rounded-full bg-blue px-4 py-2 text-sm font-semibold text-white">
                        {c.name} <ArrowRight size={14} />
                      </Link>
                    ))}
                  </div>
                )}
                {showing.status === "loading" && (
                  <ul className="grid gap-3" aria-label="Loading results">
                    {[0, 1, 2].map((n) => (
                      <li key={n} className="flex items-center gap-4">
                        <span className="size-16 animate-pulse rounded-xl bg-surface-soft" />
                        <span className="h-4 w-1/2 animate-pulse rounded bg-surface-soft" />
                      </li>
                    ))}
                  </ul>
                )}
                {showing.status === "error" && (
                  <p role="alert" className="rounded-xl bg-[#fff3ef] p-4 text-sm text-[#8f2f21]">
                    {showing.error} Press Enter to search the shop instead.
                  </p>
                )}
                {showing.status === "done" && showing.items.length === 0 && matchedCategories.length === 0 && (
                  <div className="flex flex-col items-center gap-2 py-8 text-center">
                    <SearchX size={32} className="text-blue/60" />
                    <p className="display text-xl text-navy">Nothing found for “{q}”.</p>
                    <p className="text-sm text-text-muted">Check the spelling or try a shorter word. The shop may still have it.</p>
                    <a href={whatsappLink(toShopInfo(shop).whatsapp, `Hi DoorKart, do you have "${q}"?`)} target="_blank" rel="noopener noreferrer" data-result className="mt-2 inline-flex h-11 items-center gap-2 rounded-full border border-border px-5 text-sm font-semibold text-navy hover:border-navy">
                      <MessageCircle size={16} aria-hidden="true" /> Ask on WhatsApp
                    </a>
                  </div>
                )}
                {showing.status === "done" && showing.items.length > 0 && (
                  <>
                    <SearchHelp term={q} help={showing.help} className="mb-3" />
                    {/* grid-cols-1 lets long names shorten, so the price always fits on a phone. */}
                    <ul className="grid grid-cols-1 gap-1">
                      {showing.items.map((p) => (
                        <li key={p.id}>
                          <Link href={`/products/${p.slug}`} onClick={() => finish(q)} data-result className="flex items-center gap-4 rounded-xl p-2 hover:bg-surface-soft focus-visible:bg-surface-soft">
                            <span className="relative size-16 flex-none overflow-hidden rounded-xl bg-surface-soft">
                              <Image src={productImage(p)} alt="" fill sizes="64px" className="object-contain p-1 mix-blend-multiply" unoptimized={loadUnoptimized(productImage(p))} />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[15px] font-medium text-text">{p.name}</span>
                              <span className="text-xs text-text-muted">{p.category.name}</span>
                            </span>
                            <span className="flex-none text-sm font-bold text-navy">{money(p.sellingPricePaise)}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                    <Link href={`/shop?search=${encodeURIComponent(q)}`} onClick={() => finish(q)} data-result className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-blue hover:underline">
                      See all {showing.total && showing.total > showing.items.length ? `${showing.total} ` : ""}results <ArrowRight size={15} />
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </Presence>
  );
}

// Category list shared by the desktop mega menu and the mobile Shop section: top-level categories with their
// subcategories underneath, filterable when there are many.
function CategoryList({ categories, onNavigate, scrollClass = "", columns = false }: { categories: Category[]; onNavigate: () => void; scrollClass?: string; columns?: boolean }) {
  const [term, setTerm] = useState("");
  const q = term.trim().toLowerCase();
  const tops = topLevel(categories);
  const childrenOf = (id: string) => categories.filter((c) => c.parentId === id);
  const matches = (c: Category) => c.name.toLowerCase().includes(q);
  const groups = tops
    .map((t) => ({ top: t, kids: childrenOf(t.id).filter((k) => !q || matches(k) || matches(t)) }))
    .filter((g) => !q || matches(g.top) || g.kids.length > 0);
  const searchable = categories.length > 8;
  return (
    <div>
      {searchable && (
        <label className="mb-3 flex h-10 items-center gap-2 rounded-full bg-surface-soft px-3.5 text-text-muted focus-within:outline-2 focus-within:outline-blue">
          <Search size={15} aria-hidden="true" />
          <input
            type="search"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder={`Find a category (${categories.length})`}
            aria-label="Filter categories"
            className="min-w-0 flex-1 bg-transparent text-sm text-navy outline-none placeholder:text-text-muted [&::-webkit-search-cancel-button]:hidden"
          />
        </label>
      )}
      {categories.length === 0 ? (
        <p className="py-3 text-sm text-text-muted">Categories will appear here soon.</p>
      ) : groups.length === 0 ? (
        <p className="py-3 text-sm text-text-muted" role="status">No categories match “{term}”.</p>
      ) : (
        <div className={`${scrollClass} overflow-y-auto overscroll-contain pr-1`}>
          <ul className={columns ? "grid grid-cols-3 gap-x-6 gap-y-4 min-[1100px]:grid-cols-6" : "grid gap-3"}>
            {groups.map(({ top, kids }) => (
              <li key={top.id}>
                <Link href={`/categories/${top.slug}`} onClick={onNavigate} className="block rounded-lg px-2 py-1.5 font-heading text-sm font-bold text-navy hover:text-blue">
                  {top.name}
                </Link>
                {kids.length > 0 && (
                  <ul className="mt-0.5">
                    {kids.map((c) => (
                      <li key={c.id}>
                        <Link href={`/categories/${c.slug}`} onClick={onNavigate} className="block truncate rounded-lg px-2 py-1 text-sm text-text-muted transition-colors hover:bg-surface-soft hover:text-navy">
                          {c.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// useSearchParams() makes its caller dynamic, so it lives in this tiny boundary instead of the whole header
// (otherwise every page shell would be postponed behind its fallback).
function QuerySync({ onQuery }: { onQuery: (value: string) => void }) {
  const value = useSearchParams().toString();
  useEffect(() => {
    onQuery(value);
  }, [value, onQuery]);
  return null;
}

function CountBadge({ count }: { count: number }) {
  return (
    count > 0 && (
      <span key={count} className="absolute -top-0.5 -right-0.5 grid h-[18px] min-w-[18px] animate-pop place-items-center rounded-full bg-orange px-1 text-[10px] font-bold text-navy" aria-hidden="true">
        {count > 99 ? "99+" : count}
      </span>
    )
  );
}

type HeaderProps = {
  categories?: Category[];
  shop?: Shop | null;
  hasNew?: boolean;
  hasFeatured?: boolean;
};

// The current path, for the active nav item and for closing menus after a navigation.
// usePathname() is URL data that must sit inside Suspense, and a Suspense boundary around the header would send a
// fallback header first and reveal the real one by script, which also delays every later reveal on the page.
// So the path is read by PathSync, rendered in its own boundary after the page content, and shared through this
// tiny store. The header itself is plain HTML in every page; the active item appears once the page hydrates.
let currentPath = "";
const pathListeners = new Set<() => void>();
const subscribePath = (listener: () => void) => {
  pathListeners.add(listener);
  return () => pathListeners.delete(listener);
};

export function PathSync() {
  const pathname = usePathname();
  useEffect(() => {
    currentPath = pathname;
    pathListeners.forEach((listener) => listener());
  }, [pathname]);
  return null;
}

export function SiteHeader({
  categories = [],
  shop = null,
  hasNew = false,
  hasFeatured = false,
}: HeaderProps) {
  const pathname = useSyncExternalStore(
    subscribePath,
    () => currentPath,
    () => "",
  );
  const [queryString, setQueryString] = useState("");
  const query = new URLSearchParams(queryString);
  const { count, openCart, saved } = useCart();
  const { account } = useSession();
  const accountHref = account ? "/account" : "/signin";
  const accountName = account ? account.fullName?.split(" ")[0] || "Account" : null;
  const unread = useUnreadCount(account?.id ?? null, pathname);
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const visibleCount = hydrated ? count : 0;
  const savedCount = hydrated ? saved.length : 0;
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mega, setMega] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const drawer = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const megaTimer = useRef(0);
  const megaToggle = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false); // hover may already have opened the menu when the toggle is clicked

  // The phone home page has its own search field, which opens this same search.
  useEffect(() => {
    const openSearch = () => setSearchOpen(true);
    window.addEventListener("doorkart:search", openSearch);
    return () => window.removeEventListener("doorkart:search", openSearch);
  }, []);

  // Close menus when the route changes (state adjusted during render, not in an effect).
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
    setMega(false);
  }

  // Mobile drawer: scroll lock, Esc, focus trap.
  useEffect(() => {
    if (!open) return;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const frame = requestAnimationFrame(() => drawer.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus());
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        menuButton.current?.focus();
      }
      if (e.key === "Tab" && drawer.current) {
        const items = [...drawer.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
        if (e.shiftKey && document.activeElement === items[0]) {
          e.preventDefault();
          items.at(-1)?.focus();
        } else if (!e.shiftKey && document.activeElement === items.at(-1)) {
          e.preventDefault();
          items[0].focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [open]);

  // Close the mega menu on Esc or when keyboard focus leaves the header.
  useEffect(() => {
    if (!mega) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (document.getElementById("dk-mega")?.contains(document.activeElement)) megaToggle.current?.focus();
      setMega(false);
    };
    const onFocus = (e: FocusEvent) => headerRef.current && !headerRef.current.contains(e.target as Node) && setMega(false);
    document.addEventListener("keydown", onKey);
    document.addEventListener("focusin", onFocus);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("focusin", onFocus);
    };
  }, [mega]);

  const isActive = (href: string) => {
    const [path, qs] = href.split("?");
    if (path === "/") return pathname === "/";
    if (path === "/shop") {
      const filtered = query.get("new") === "true" || query.get("featured") === "true";
      if (!pathname.startsWith("/shop")) return false;
      return qs ? query.get(qs.split("=")[0]) === "true" : !filtered;
    }
    return pathname.startsWith(path);
  };
  const tops = topLevel(categories);
  // Primary navigation: Shop (mega menu), the live merchandising lists, then the top-level categories.
  const nav = [
    { href: "/shop", label: "Shop all", mega: true },
    ...(hasNew ? [{ href: "/shop?new=true", label: "New arrivals" }] : []),
    ...(hasFeatured ? [{ href: "/shop?featured=true", label: "Featured" }] : []),
    ...tops.slice(0, 6).map((c) => ({ href: `/categories/${c.slug}`, label: c.name })),
  ];
  const openMega = () => {
    clearTimeout(megaTimer.current);
    setMega(true);
  };
  const closeMega = () => {
    clearTimeout(megaTimer.current);
    megaTimer.current = window.setTimeout(() => setMega(false), 140);
  };
  const linkClass = (active: boolean) =>
    `inline-flex h-9 items-center rounded-full px-3.5 text-sm font-medium whitespace-nowrap transition-colors ${
      active ? "bg-blue text-white" : "text-navy hover:bg-blue-tint"
    }`;
  const mobileLink = "flex items-center justify-between border-b border-border py-3.5";

  return (
    <>
      <a href="#main" className="fixed -top-24 left-4 z-[100] rounded-full bg-navy px-5 py-3 text-sm font-semibold text-white focus:top-3">
        Skip to content
      </a>
      <Suspense fallback={null}>
        <QuerySync onQuery={setQueryString} />
      </Suspense>
      <PromiseBar shop={shop} ordersHref={account ? "/account/orders" : "/orders"} />
      <header ref={headerRef} className="sticky top-0 z-50 border-b border-border bg-white" onMouseLeave={closeMega}>
        <div className="container flex h-[72px] items-center gap-5 max-[900px]:h-14 max-[900px]:gap-1">
          <button
            ref={menuButton}
            className={`${iconButton} -ml-2 min-[901px]:hidden`}
            aria-label="Open menu"
            aria-expanded={open}
            aria-controls="dk-mobile-menu"
            onClick={() => setOpen(true)}
          >
            <Menu size={22} />
          </button>

          <Link href="/" aria-label="DoorKart home" className="flex-none max-[900px]:mr-auto">
            <span className="hidden min-[901px]:block">
              <Brand size={38} />
            </span>
            <span className="min-[901px]:hidden">
              <Brand size={28} />
            </span>
          </Link>

          <div className="max-[1050px]:hidden">
            <PinPicker />
          </div>

          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="flex h-11 min-w-0 flex-1 items-center gap-3 rounded-full border border-border bg-surface-soft pr-1.5 pl-4 text-left text-sm text-text-muted transition-colors hover:border-[#c9d3e3] max-[900px]:hidden"
          >
            <Search size={18} className="flex-none text-navy" aria-hidden="true" />
            <span className="flex-1 truncate">Search stationery, gifts, toys, perfumes…</span>
            <span className="rounded-full bg-blue px-4 py-1.5 text-[13px] font-semibold text-white">Search</span>
          </button>

          <div className="flex items-center gap-1 max-[900px]:gap-0">
            <button className={`${iconButton} min-[901px]:hidden`} aria-label="Search products" onClick={() => setSearchOpen(true)}>
              <Search size={20} />
            </button>
            <Link className={`${iconButton} max-[560px]:hidden`} href="/wishlist" aria-label={`Wishlist, ${savedCount} saved`}>
              <Heart size={20} />
              <CountBadge count={savedCount} />
            </Link>
            {account && (
              <Link className={iconButton} href="/account/notifications" aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}>
                <Bell size={20} />
                <CountBadge count={unread} />
              </Link>
            )}
            <Link className={`${iconButton} max-[760px]:hidden`} href={accountHref} aria-label={account ? `Your account (${accountName})` : "Sign in"}>
              <UserRound size={20} />
              {account && <span className="absolute right-1.5 bottom-1.5 size-2.5 rounded-full border-2 border-white bg-icon-mint" aria-hidden="true" />}
            </Link>
            <button className={iconButton} aria-label={`Open shopping bag, ${visibleCount} items`} onClick={openCart}>
              <ShoppingBag size={20} />
              <CountBadge count={visibleCount} />
            </button>
          </div>
        </div>

        {/* Desktop navigation row */}
        <div className="border-t border-border max-[900px]:hidden">
          <nav className="container flex h-12 items-center gap-1 overflow-x-auto no-scrollbar" aria-label="Main navigation">
            {nav.map((item) =>
              item.mega ? (
                <div key={item.href} className="flex flex-none items-center" onMouseEnter={openMega}>
                  <Link href={item.href} aria-current={isActive(item.href) ? "page" : undefined} className={`${linkClass(isActive(item.href))} pr-2`}>
                    {item.label}
                  </Link>
                  <button
                    ref={megaToggle}
                    type="button"
                    aria-label="Browse all categories"
                    aria-expanded={mega}
                    aria-controls="dk-mega"
                    onPointerDown={() => (wasOpen.current = mega)}
                    onClick={(e) => {
                      const next = e.detail === 0 ? !mega : !wasOpen.current;
                      setMega(next);
                      if (next && e.detail === 0)
                        requestAnimationFrame(() => requestAnimationFrame(() => document.querySelector<HTMLElement>("#dk-mega input, #dk-mega a")?.focus()));
                    }}
                    className="grid size-8 place-items-center rounded-full text-navy hover:bg-blue-tint"
                  >
                    <ChevronDown size={15} className={`transition-transform duration-200 ${mega ? "rotate-180" : ""}`} aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <Link key={item.href} href={item.href} onMouseEnter={closeMega} aria-current={isActive(item.href) ? "page" : undefined} className={`${linkClass(isActive(item.href))} flex-none`}>
                  {item.label}
                </Link>
              ),
            )}
            <Link href="/about" onMouseEnter={closeMega} className={`${linkClass(isActive("/about"))} ml-auto flex-none`}>
              Our story
            </Link>
          </nav>
        </div>

        {/* Mega menu: every category from the API, grouped under its top-level category. */}
        <Presence show={mega} duration={160}>
          {(visible) => (
            <div
              id="dk-mega"
              className={`absolute inset-x-0 top-full border-b border-border bg-white shadow-lift transition-[opacity,transform] duration-150 ease-out max-[900px]:hidden ${visible ? "translate-y-0 opacity-100" : "-translate-y-1.5 opacity-0"}`}
              onMouseEnter={openMega}
            >
              <div className="container grid grid-cols-[200px_1fr] gap-8 py-6">
                <div className="border-r border-border pr-6">
                  <ul className="grid gap-1 text-sm font-semibold text-navy">
                    <li>
                      <Link href="/shop" onClick={() => setMega(false)} className="flex items-center justify-between rounded-full bg-blue px-4 py-2.5 text-white hover:bg-blue-hover">
                        All products <ArrowRight size={14} />
                      </Link>
                    </li>
                    {hasNew && (
                      <li>
                        <Link href="/shop?new=true" onClick={() => setMega(false)} className="block rounded-full px-4 py-2.5 hover:bg-blue-tint">
                          New arrivals
                        </Link>
                      </li>
                    )}
                    {hasFeatured && (
                      <li>
                        <Link href="/shop?featured=true" onClick={() => setMega(false)} className="block rounded-full px-4 py-2.5 hover:bg-blue-tint">
                          Featured
                        </Link>
                      </li>
                    )}
                    <li>
                      <Link href="/categories" onClick={() => setMega(false)} className="block rounded-full px-4 py-2.5 hover:bg-blue-tint">
                        All categories
                      </Link>
                    </li>
                  </ul>
                </div>
                <CategoryList categories={categories} onNavigate={() => setMega(false)} scrollClass="max-h-[min(60vh,420px)]" columns />
              </div>
            </div>
          )}
        </Presence>
      </header>

      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} categories={categories} shop={shop} />

      {/* Phone tab bar, like the DoorKart app: always within thumb reach. */}
      <nav className="phone-tabs fixed inset-x-0 bottom-0 z-50 border-t border-border bg-white pb-[env(safe-area-inset-bottom)] min-[901px]:hidden" aria-label="Quick links">
        <ul className="grid h-16 grid-cols-5 text-xs font-medium">
          {[
            { href: "/", label: "Home", icon: Home, active: pathname === "/" },
            { href: "/categories", label: "Categories", icon: LayoutGrid, active: pathname.startsWith("/categories") || pathname.startsWith("/shop") },
          ].map((t) => (
            <li key={t.href}>
              <Link href={t.href} aria-current={t.active ? "page" : undefined} className={`flex h-full flex-col items-center justify-center gap-1 ${t.active ? "text-blue" : "text-navy"}`}>
                <t.icon size={21} aria-hidden="true" />
                {t.label}
              </Link>
            </li>
          ))}
          <li>
            <button type="button" onClick={() => setSearchOpen(true)} className="flex h-full w-full flex-col items-center justify-center gap-1 text-navy">
              <Search size={21} aria-hidden="true" />
              Search
            </button>
          </li>
          <li>
            <button type="button" onClick={openCart} className="relative flex h-full w-full flex-col items-center justify-center gap-1 text-navy" aria-label={`Bag, ${visibleCount} items`}>
              <span className="relative">
                <ShoppingBag size={21} aria-hidden="true" />
                <CountBadge count={visibleCount} />
              </span>
              Bag
            </button>
          </li>
          <li>
            <Link href={accountHref} aria-current={pathname.startsWith("/account") ? "page" : undefined} className={`flex h-full flex-col items-center justify-center gap-1 ${pathname.startsWith("/account") ? "text-blue" : "text-navy"}`}>
              <UserRound size={21} aria-hidden="true" />
              {account ? "Account" : "Sign in"}
            </Link>
          </li>
        </ul>
      </nav>

      <Presence show={open}>
        {(visible) => (
          <>
            <div className={`fixed inset-0 z-[70] bg-navy/50 transition-opacity duration-200 ${visible ? "opacity-100" : "opacity-0"}`} onClick={() => setOpen(false)} aria-hidden="true" />
            <div
              ref={drawer}
              id="dk-mobile-menu"
              role="dialog"
              aria-modal="true"
              aria-label="Menu"
              className={`fixed inset-y-0 left-0 z-[75] flex w-[min(360px,90vw)] flex-col bg-white shadow-lift transition-transform duration-200 ease-out ${visible ? "translate-x-0" : "-translate-x-full"}`}
            >
              <div className="flex items-center justify-between border-b border-border px-4 py-3">
                <Link href="/" onClick={() => setOpen(false)} aria-label="DoorKart home">
                  <Brand size={28} />
                </Link>
                <button data-autofocus className={iconButton} aria-label="Close menu" onClick={() => setOpen(false)}>
                  <X size={22} />
                </button>
              </div>
              <div className="flex gap-2 px-4 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    setSearchOpen(true);
                  }}
                  className="flex h-10 flex-1 items-center gap-2 rounded-full bg-surface-soft px-4 text-left text-sm text-text-muted"
                >
                  <Search size={16} aria-hidden="true" /> Search
                </button>
                <PinPicker compact />
              </div>
              <nav className="flex-1 overflow-y-auto px-4 pt-2 pb-4" aria-label="Mobile navigation">
                <ul className="text-[15px] font-semibold text-navy">
                  <li>
                    <Link href="/" onClick={() => setOpen(false)} className={mobileLink}>
                      Home
                    </Link>
                  </li>
                  <li className="border-b border-border">
                    <button type="button" aria-expanded={shopOpen} aria-controls="dk-mobile-shop" onClick={() => setShopOpen((v) => !v)} className="flex w-full items-center justify-between py-3.5 text-left">
                      Shop by category <ChevronDown size={18} className={`transition-transform duration-200 ${shopOpen ? "rotate-180" : ""}`} aria-hidden="true" />
                    </button>
                    {shopOpen && (
                        <div id="dk-mobile-shop" className="animate-fq-open">
                          <div className="pb-3">
                            <Link href="/shop" onClick={() => setOpen(false)} className="mb-2 flex items-center justify-between rounded-full bg-blue px-4 py-2.5 text-sm text-white">
                              Shop all products <ArrowRight size={15} />
                            </Link>
                            <CategoryList categories={categories} onNavigate={() => setOpen(false)} scrollClass="max-h-[42vh]" />
                          </div>
                        </div>
                      )}
                  </li>
                  {hasNew && (
                    <li>
                      <Link href="/shop?new=true" onClick={() => setOpen(false)} className={mobileLink}>
                        New arrivals
                      </Link>
                    </li>
                  )}
                  {hasFeatured && (
                    <li>
                      <Link href="/shop?featured=true" onClick={() => setOpen(false)} className={mobileLink}>
                        Featured
                      </Link>
                    </li>
                  )}
                  <li>
                    <Link href="/about" onClick={() => setOpen(false)} className={mobileLink}>
                      Our story
                    </Link>
                  </li>
                  <li>
                    <Link href="/contact" onClick={() => setOpen(false)} className={mobileLink}>
                      Contact
                    </Link>
                  </li>
                </ul>
                <ul className="mt-3 grid gap-0.5 text-sm font-medium text-text">
                  <li>
                    <Link href="/wishlist" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-lg px-1 py-2.5 hover:bg-surface-soft">
                      <Heart size={18} /> Wishlist{savedCount > 0 ? ` (${savedCount})` : ""}
                    </Link>
                  </li>
                  <li>
                    <Link href={account ? "/account/orders" : "/orders"} onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-lg px-1 py-2.5 hover:bg-surface-soft">
                      <PackageSearch size={18} /> {account ? "Your orders" : "Track an order"}
                    </Link>
                  </li>
                  {account && (
                    <li>
                      <Link href="/account/notifications" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-lg px-1 py-2.5 hover:bg-surface-soft">
                        <Bell size={18} /> Notifications{unread > 0 ? ` (${unread} unread)` : ""}
                      </Link>
                    </li>
                  )}
                  <li>
                    <Link href={accountHref} onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-lg px-1 py-2.5 hover:bg-surface-soft">
                      <UserRound size={18} /> {account ? `Your account (${accountName})` : "Sign in"}
                    </Link>
                  </li>
                  <li>
                    <a href={whatsappLink(toShopInfo(shop).whatsapp, "Hi DoorKart!")} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-lg px-1 py-2.5 hover:bg-surface-soft">
                      <MessageCircle size={18} /> WhatsApp the shop
                    </a>
                  </li>
                </ul>
              </nav>
              <div className="border-t border-border p-4">
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    openCart();
                  }}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-orange text-sm font-semibold text-navy"
                >
                  <ShoppingBag size={17} /> View bag{visibleCount > 0 ? ` (${visibleCount})` : ""}
                </button>
              </div>
            </div>
          </>
        )}
      </Presence>
    </>
  );
}
