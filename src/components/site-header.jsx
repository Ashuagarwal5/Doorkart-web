"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, ChevronDown, Menu, PackageSearch, Phone, Search, SearchX, ShoppingBag, UserRound, X } from "lucide-react";
import { useCart } from "./store-provider";
import { Brand } from "./brand";
import { storeRequest } from "@/lib/client-api";
import { loadUnoptimized, money, productImage } from "@/lib/format";

export { Brand };

const FOCUSABLE = 'a[href],button:not(:disabled),input,[tabindex]:not([tabindex="-1"])';
const iconButton =
  "relative grid size-10 place-items-center rounded-full text-navy transition-colors duration-200 hover:bg-mist";

export function AnnouncementBar() {
  return (
    <div className="bg-navy text-center text-xs leading-4 font-medium tracking-[0.06em] text-white/90">
      <p className="container py-1.5">
        Thoughtful finds for every occasion
        <span className="max-[560px]:hidden">
          <span className="mx-2 text-orange" aria-hidden="true">·</span>Cash on Delivery available
        </span>
      </p>
    </div>
  );
}

// Live product search with debounce, thumbnails and keyboard navigation (Up/Down/Esc).
function SearchOverlay({ open, onClose, categories }) {
  const router = useRouter();
  const input = useRef(null);
  const panel = useRef(null);
  const [term, setTerm] = useState("");
  const [state, setState] = useState({ status: "idle", items: [], error: "" });
  const q = term.trim();

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const frame = requestAnimationFrame(() => input.current?.focus());
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab" && panel.current) {
        const items = [...panel.current.querySelectorAll(FOCUSABLE)];
        if (!items.length) return;
        if (e.shiftKey && document.activeElement === items[0]) {
          e.preventDefault();
          items.at(-1).focus();
        } else if (!e.shiftKey && document.activeElement === items.at(-1)) {
          e.preventDefault();
          items[0].focus();
        }
      }
      if ((e.key === "ArrowDown" || e.key === "ArrowUp") && panel.current) {
        const links = [input.current, ...panel.current.querySelectorAll("[data-result]")];
        const index = links.indexOf(document.activeElement);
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
      storeRequest(`/products?${new URLSearchParams({ search: q.slice(0, 100), limit: "6", sort: "newest" })}`, {
        signal: controller.signal,
      })
        .then((data) => setState({ status: "done", items: data.items || [], error: "" }))
        .catch((e) => {
          if (!controller.signal.aborted) setState({ status: "error", items: [], error: e.message });
        });
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [q, open]);

  const matchedCategories =
    q.length >= 2 ? categories.filter((c) => c.name.toLowerCase().includes(q.toLowerCase())) : [];
  const showing = q.length >= 2 ? state : { status: "idle", items: [], error: "" };

  const submit = (e) => {
    e.preventDefault();
    if (!q) return;
    router.push(`/shop?search=${encodeURIComponent(q)}`);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[85]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <div className="absolute inset-0 bg-deep/50" onClick={onClose} aria-hidden="true" />
          <div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label="Search Doorkart"
            className="relative max-h-[92svh] overflow-y-auto bg-white pt-4 pb-6 shadow-lift"
          >
            <div className="container max-w-[820px]">
              <form role="search" onSubmit={submit} className="flex items-center gap-3 border-b-2 border-navy pb-3 focus-within:border-blue">
                <Search size={22} className="flex-none text-navy" aria-hidden="true" />
                <input
                  ref={input}
                  value={term}
                  onChange={(e) => setTerm(e.target.value)}
                  type="search"
                  maxLength={100}
                  placeholder="Search stationery, gifts, toys…"
                  aria-label="Search products"
                  className="min-w-0 flex-1 bg-transparent py-1 text-xl text-navy outline-none placeholder:text-muted/70 [&::-webkit-search-cancel-button]:hidden"
                />
                {term && (
                  <button type="button" onClick={() => { setTerm(""); input.current?.focus(); }} className="text-sm font-semibold text-muted hover:text-navy">
                    Clear
                  </button>
                )}
                <button type="button" onClick={onClose} aria-label="Close search" className={iconButton}>
                  <X size={22} />
                </button>
              </form>

              <div className="pt-6" aria-live="polite">
                {q.length < 2 && (
                  <div>
                    <p className="mb-3 text-xs font-semibold tracking-[0.16em] text-muted uppercase">Browse</p>
                    <div className="flex flex-wrap gap-2">
                      {categories.map((c) => (
                        <Link key={c.id} href={`/categories/${c.slug}`} onClick={onClose} data-result className="rounded-full border border-line px-4 py-2 text-sm font-medium text-navy hover:border-navy">
                          {c.name}
                        </Link>
                      ))}
                      <Link href="/shop?new=true" onClick={onClose} data-result className="rounded-full border border-line px-4 py-2 text-sm font-medium text-navy hover:border-navy">
                        New arrivals
                      </Link>
                    </div>
                  </div>
                )}
                {matchedCategories.length > 0 && (
                  <div className="mb-6 flex flex-wrap gap-2">
                    {matchedCategories.map((c) => (
                      <Link key={c.id} href={`/categories/${c.slug}`} onClick={onClose} data-result className="inline-flex items-center gap-1.5 rounded-full bg-mist px-4 py-2 text-sm font-semibold text-navy">
                        {c.name} <ArrowRight size={14} />
                      </Link>
                    ))}
                  </div>
                )}
                {showing.status === "loading" && (
                  <ul className="grid gap-3" aria-label="Loading results">
                    {[0, 1, 2].map((n) => (
                      <li key={n} className="flex items-center gap-4">
                        <span className="size-16 animate-pulse rounded-xl bg-soft" />
                        <span className="h-4 w-1/2 animate-pulse rounded bg-soft" />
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
                    <p className="text-sm text-sub">Try a different word, or browse a category above.</p>
                  </div>
                )}
                {showing.status === "done" && showing.items.length > 0 && (
                  <>
                    <ul className="grid gap-1">
                      {showing.items.map((p) => (
                        <li key={p.id}>
                          <Link href={`/products/${p.slug}`} onClick={onClose} data-result className="flex items-center gap-4 rounded-xl p-2 hover:bg-ivory focus-visible:bg-ivory">
                            <span className="relative size-16 flex-none overflow-hidden rounded-xl bg-soft">
                              <Image src={productImage(p)} alt="" fill sizes="64px" className="object-cover" unoptimized={loadUnoptimized(productImage(p))} />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[15px] font-medium text-ink">{p.name}</span>
                              <span className="text-xs text-muted">{p.category.name}</span>
                            </span>
                            <span className="text-sm font-semibold text-navy">{money(p.sellingPricePaise)}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                    <Link href={`/shop?search=${encodeURIComponent(q)}`} onClick={onClose} data-result className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-blue hover:underline">
                      See all results for “{q}” <ArrowRight size={15} />
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// Searchable category list shared by the desktop mega menu and the mobile Shop section.
function CategoryList({ categories, onNavigate, className = "", scrollClass = "" }) {
  const [term, setTerm] = useState("");
  const q = term.trim().toLowerCase();
  const shown = q ? categories.filter((c) => c.name.toLowerCase().includes(q)) : categories;
  const searchable = categories.length > 8;
  return (
    <div>
      {searchable && (
        <label className="mb-3 flex h-10 items-center gap-2 rounded-full bg-mist px-3.5 text-muted focus-within:outline-2 focus-within:outline-blue">
          <Search size={15} aria-hidden="true" />
          <input
            type="search"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder={`Find a category (${categories.length})`}
            aria-label="Filter categories"
            className="min-w-0 flex-1 bg-transparent text-sm text-navy outline-none placeholder:text-muted [&::-webkit-search-cancel-button]:hidden"
          />
        </label>
      )}
      {categories.length === 0 ? (
        <p className="py-3 text-sm text-muted">Categories will appear here soon.</p>
      ) : shown.length === 0 ? (
        <p className="py-3 text-sm text-muted" role="status">No categories match “{term}”.</p>
      ) : (
        <div className={`${scrollClass} overflow-y-auto overscroll-contain pr-1`} tabIndex={categories.length > 12 ? 0 : undefined} role={categories.length > 12 ? "region" : undefined} aria-label={categories.length > 12 ? "Category list" : undefined}>
        <ul className={className}>
          {shown.map((c) => (
            <li key={c.id} className="break-inside-avoid">
              <Link
                href={`/categories/${c.slug}`}
                onClick={onNavigate}
                className="flex items-center rounded-lg px-2.5 py-2 text-sm text-ink transition-colors hover:bg-mist hover:text-navy"
              >
                <span className="truncate">{c.name}</span>
              </Link>
            </li>
          ))}
        </ul>
        </div>
      )}
    </div>
  );
}

// useSearchParams() makes its caller dynamic, so it lives in this tiny boundary instead of the whole header
// (otherwise every page shell would be postponed behind the splash screen).
function QuerySync({ onQuery }) {
  const value = useSearchParams().toString();
  useEffect(() => {
    onQuery(value);
  }, [value, onQuery]);
  return null;
}

export function SiteHeader({ categories = [], hasNew = false, hasFeatured = false }) {
  const pathname = usePathname();
  const [queryString, setQueryString] = useState("");
  const query = new URLSearchParams(queryString);
  const { count, openCart } = useCart();
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const visibleCount = hydrated ? count : 0;
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mega, setMega] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuButton = useRef(null);
  const drawer = useRef(null);
  const headerRef = useRef(null);
  const megaTimer = useRef(0);
  const megaToggle = useRef(null);
  const wasOpen = useRef(false); // hover may already have opened the menu when the toggle is clicked

  useEffect(() => {
    const listener = () => setScrolled(window.scrollY > 24);
    listener();
    window.addEventListener("scroll", listener, { passive: true });
    return () => window.removeEventListener("scroll", listener);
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
    const frame = requestAnimationFrame(() => drawer.current?.querySelector("[data-autofocus]")?.focus());
    const onKey = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        menuButton.current?.focus();
      }
      if (e.key === "Tab" && drawer.current) {
        const items = [...drawer.current.querySelectorAll(FOCUSABLE)];
        if (e.shiftKey && document.activeElement === items[0]) {
          e.preventDefault();
          items.at(-1).focus();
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
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      // Keep keyboard focus: if it was inside the panel, hand it back to the toggle button.
      if (document.getElementById("dk-mega")?.contains(document.activeElement)) megaToggle.current?.focus();
      setMega(false);
    };
    const onFocus = (e) => headerRef.current && !headerRef.current.contains(e.target) && setMega(false);
    document.addEventListener("keydown", onKey);
    document.addEventListener("focusin", onFocus);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("focusin", onFocus);
    };
  }, [mega]);

  const isActive = (href) => {
    const [path, qs] = href.split("?");
    if (path === "/") return pathname === "/";
    if (path === "/shop") {
      const filtered = query.get("new") === "true" || query.get("featured") === "true";
      if (!pathname.startsWith("/shop")) return false;
      return qs ? query.get(qs.split("=")[0]) === "true" : !filtered;
    }
    return pathname.startsWith(path);
  };
  // Fixed primary navigation. Categories never appear here; they live in the Shop menu.
  const nav = [
    { href: "/", label: "Home" },
    { href: "/shop", label: "Shop", mega: true },
    ...(hasNew ? [{ href: "/shop?new=true", label: "New Arrivals" }] : []),
    ...(hasFeatured ? [{ href: "/shop?featured=true", label: "Best Sellers" }] : []),
    { href: "/about", label: "About Us" },
    { href: "/contact", label: "Contact" },
  ];
  const openMega = () => {
    clearTimeout(megaTimer.current);
    setMega(true);
  };
  const closeMega = () => {
    clearTimeout(megaTimer.current);
    megaTimer.current = window.setTimeout(() => setMega(false), 140);
  };
  const linkClass = (active) =>
    `relative inline-flex h-9 items-center rounded-full px-3.5 text-sm font-medium transition-colors hover:bg-mist ${
      active ? "text-navy after:absolute after:inset-x-3.5 after:bottom-0.5 after:h-0.5 after:rounded-full after:bg-orange" : "text-ink"
    }`;
  const mobileLink = "flex items-center justify-between border-b border-line py-3.5";

  return (
    <>
      <a href="#main" className="fixed -top-24 left-4 z-[100] rounded-full bg-navy px-5 py-3 text-sm font-semibold text-white focus:top-3">
        Skip to content
      </a>
      <Suspense fallback={null}>
        <QuerySync onQuery={setQueryString} />
      </Suspense>
      <AnnouncementBar />
      <header
        ref={headerRef}
        className={`sticky top-0 z-50 border-b border-line bg-white/95 backdrop-blur transition-shadow duration-300 ${scrolled ? "shadow-[0_6px_20px_#05285f12]" : ""}`}
        onMouseLeave={closeMega}
      >
        <div className="container flex h-16 items-center gap-4 max-[900px]:h-14 max-[900px]:gap-1">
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

          <Link href="/" aria-label="Doorkart home" className="flex-none max-[900px]:mx-auto min-[901px]:mr-3">
            <span className="hidden min-[901px]:block"><Brand size={62} /></span>
            <span className="min-[901px]:hidden"><Brand size={52} /></span>
          </Link>

          <nav className="flex items-center gap-0.5 max-[900px]:hidden" aria-label="Main navigation">
            {nav.map((item) =>
              item.mega ? (
                <div key={item.href} className="relative flex items-center" onMouseEnter={openMega}>
                  <Link href={item.href} aria-current={isActive(item.href) ? "page" : undefined} className={`${linkClass(isActive(item.href))} pr-1`}>
                    {item.label}
                  </Link>
                  <button
                    ref={megaToggle}
                    type="button"
                    aria-label="Browse shop categories"
                    aria-expanded={mega}
                    aria-controls="dk-mega"
                    onPointerDown={() => (wasOpen.current = mega)}
                    onClick={(e) => {
                      const next = e.detail === 0 ? !mega : !wasOpen.current;
                      setMega(next);
                      // Keyboard users land inside the panel (filter box or first link).
                      if (next && e.detail === 0) requestAnimationFrame(() => requestAnimationFrame(() => document.querySelector("#dk-mega input, #dk-mega a")?.focus()));
                    }}
                    className="-ml-0.5 grid size-8 place-items-center rounded-full text-ink hover:bg-mist"
                  >
                    <ChevronDown size={15} className={`transition-transform duration-300 ${mega ? "rotate-180" : ""}`} aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <Link key={item.href} href={item.href} onMouseEnter={closeMega} aria-current={isActive(item.href) ? "page" : undefined} className={linkClass(isActive(item.href))}>
                  {item.label}
                </Link>
              ),
            )}
          </nav>

          <div className="ml-auto flex items-center max-[900px]:ml-0">
            <button className={iconButton} aria-label="Search products" onClick={() => setSearchOpen(true)}>
              <Search size={19} />
            </button>
            <Link className={`${iconButton} max-[900px]:hidden`} href="/orders" aria-label="Track an order">
              <PackageSearch size={19} />
            </Link>
            <Link className={`${iconButton} max-[560px]:hidden`} href="/signin" aria-label="Account">
              <UserRound size={19} />
            </Link>
            <button className={iconButton} aria-label={`Open shopping bag, ${visibleCount} items`} onClick={openCart}>
              <ShoppingBag size={19} />
              <AnimatePresence mode="popLayout">
                {visibleCount > 0 && (
                  <motion.span
                    key={visibleCount}
                    className="absolute top-0.5 right-0 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-orange px-1 text-[10px] font-bold text-navy"
                    initial={{ scale: 0.5 }}
                    animate={{ scale: 1 }}
                    aria-hidden="true"
                  >
                    {visibleCount > 99 ? "99+" : visibleCount}
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
          </div>
        </div>

        {/* Scalable mega menu: every category from the API, filterable, scrolls instead of clipping. */}
        <AnimatePresence>
          {mega && (
            <motion.div
              id="dk-mega"
              className="absolute inset-x-0 top-full border-b border-line bg-white shadow-lift max-[900px]:hidden"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
              onMouseEnter={openMega}
            >
              <div className="container grid grid-cols-[210px_1fr] gap-8 py-5">
                <div className="border-r border-line pr-6">
                  <p className="text-[11px] font-semibold tracking-[0.16em] text-orange-ink uppercase">Shop</p>
                  <ul className="mt-3 grid gap-0.5 text-sm font-medium text-navy">
                    <li><Link href="/shop" onClick={() => setMega(false)} className="flex items-center justify-between rounded-lg px-2.5 py-2 hover:bg-mist">All products <ArrowRight size={14} /></Link></li>
                    {hasNew && <li><Link href="/shop?new=true" onClick={() => setMega(false)} className="block rounded-lg px-2.5 py-2 hover:bg-mist">New arrivals</Link></li>}
                    {hasFeatured && <li><Link href="/shop?featured=true" onClick={() => setMega(false)} className="block rounded-lg px-2.5 py-2 hover:bg-mist">Best sellers</Link></li>}
                    <li><Link href="/categories" onClick={() => setMega(false)} className="block rounded-lg px-2.5 py-2 hover:bg-mist">All categories</Link></li>
                  </ul>
                </div>
                <div>
                  <p className="mb-2 text-[11px] font-semibold tracking-[0.16em] text-muted uppercase">Categories</p>
                  <CategoryList
                    categories={categories}
                    onNavigate={() => setMega(false)}
                    scrollClass="max-h-[min(55vh,360px)]"
                    className="columns-3 gap-x-4 min-[1100px]:columns-4"
                  />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} categories={categories} />

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              className="fixed inset-0 z-[70] bg-deep/50"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
              aria-hidden="true"
            />
            <motion.div
              ref={drawer}
              id="dk-mobile-menu"
              role="dialog"
              aria-modal="true"
              aria-label="Menu"
              className="fixed inset-y-0 left-0 z-[75] flex w-[min(360px,90vw)] flex-col bg-white shadow-[20px_0_60px_#05285f2e]"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "tween", duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="flex items-center justify-between border-b border-line px-4 py-2">
                <Link href="/" onClick={() => setOpen(false)} aria-label="Doorkart home"><Brand size={52} /></Link>
                <button data-autofocus className={iconButton} aria-label="Close menu" onClick={() => setOpen(false)}>
                  <X size={22} />
                </button>
              </div>
              <button
                type="button"
                onClick={() => { setOpen(false); setSearchOpen(true); }}
                className="mx-4 mt-3 flex h-11 items-center gap-3 rounded-full bg-mist px-4 text-left text-sm text-muted"
              >
                <Search size={17} aria-hidden="true" /> Search products
              </button>
              <nav className="flex-1 overflow-y-auto px-4 pt-2 pb-4" aria-label="Mobile navigation">
                <ul className="text-[15px] font-medium text-navy">
                  <li><Link href="/" onClick={() => setOpen(false)} className={mobileLink}>Home</Link></li>
                  <li className="border-b border-line">
                    <button type="button" aria-expanded={shopOpen} aria-controls="dk-mobile-shop" onClick={() => setShopOpen((v) => !v)} className="flex w-full items-center justify-between py-3.5 text-left">
                      Shop <ChevronDown size={18} className={`transition-transform duration-300 ${shopOpen ? "rotate-180" : ""}`} aria-hidden="true" />
                    </button>
                    <AnimatePresence initial={false}>
                      {shopOpen && (
                        <motion.div id="dk-mobile-shop" className="overflow-hidden" initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} transition={{ duration: 0.22 }}>
                          <div className="pb-3">
                            <Link href="/shop" onClick={() => setOpen(false)} className="mb-2 flex items-center justify-between rounded-lg bg-mist px-3 py-2.5 text-sm font-semibold">
                              Shop all products <ArrowRight size={15} />
                            </Link>
                            <CategoryList categories={categories} onNavigate={() => setOpen(false)} scrollClass="max-h-[42vh]" />
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </li>
                  {hasNew && <li><Link href="/shop?new=true" onClick={() => setOpen(false)} className={mobileLink}>New Arrivals</Link></li>}
                  {hasFeatured && <li><Link href="/shop?featured=true" onClick={() => setOpen(false)} className={mobileLink}>Best Sellers</Link></li>}
                  <li><Link href="/about" onClick={() => setOpen(false)} className={mobileLink}>About Us</Link></li>
                  <li><Link href="/contact" onClick={() => setOpen(false)} className={mobileLink}>Contact</Link></li>
                </ul>
                <ul className="mt-3 grid gap-0.5 text-sm font-medium text-ink">
                  <li><Link href="/orders" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-lg px-1 py-2.5 hover:bg-mist"><PackageSearch size={18} /> Track an order</Link></li>
                  <li><Link href="/signin" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-lg px-1 py-2.5 hover:bg-mist"><UserRound size={18} /> Sign in</Link></li>
                </ul>
              </nav>
              <div className="border-t border-line p-4">
                <button
                  type="button"
                  onClick={() => { setOpen(false); openCart(); }}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-orange text-sm font-semibold text-navy"
                >
                  <ShoppingBag size={17} /> View bag{visibleCount > 0 ? ` (${visibleCount})` : ""}
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
