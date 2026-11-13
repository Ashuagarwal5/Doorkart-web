"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, ChevronDown, Menu, PackageSearch, Phone, Search, SearchX, ShoppingBag, UserRound, X } from "lucide-react";
import { useCart } from "./store-provider";
import { Brand } from "./brand";
import { storeRequest } from "@/lib/client-api";
import { money, productImage } from "@/lib/format";

export { Brand };

const FOCUSABLE = 'a[href],button:not(:disabled),input,[tabindex]:not([tabindex="-1"])';
const iconButton =
  "relative grid size-11 place-items-center rounded-full text-navy transition-colors duration-200 hover:bg-mist";

export function AnnouncementBar() {
  return (
    <div className="bg-navy text-center text-xs font-medium tracking-[0.08em] text-white/90">
      <p className="container py-2.5">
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
            className="relative max-h-[92svh] overflow-y-auto bg-white pt-5 pb-8 shadow-lift"
          >
            <div className="container max-w-[820px]">
              <form role="search" onSubmit={submit} className="flex items-center gap-3 border-b-2 border-navy pb-3">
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
                    <p className="display text-2xl text-navy">Nothing found for “{q}”.</p>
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
                              <Image src={productImage(p)} alt="" fill sizes="64px" className="object-cover" unoptimized={productImage(p).startsWith("http")} />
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

export function SiteHeader({ categories = [], menuProducts = [], hasNew = false }) {
  const pathname = usePathname();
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
  const [scrolled, setScrolled] = useState(false);
  const menuButton = useRef(null);
  const drawer = useRef(null);
  const megaTimer = useRef(0);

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

  const isActive = (href) => (href === "/" ? pathname === "/" : pathname.startsWith(href.split("?")[0]) && !href.includes("?"));
  const nav = [
    { href: "/", label: "Home" },
    { href: "/shop", label: "Shop", mega: true },
    ...categories.slice(0, 3).map((c) => ({ href: `/categories/${c.slug}`, label: c.name })),
    ...(hasNew ? [{ href: "/shop?new=true", label: "New arrivals" }] : []),
  ];
  const openMega = () => {
    clearTimeout(megaTimer.current);
    setMega(true);
  };
  const closeMega = () => {
    clearTimeout(megaTimer.current);
    megaTimer.current = window.setTimeout(() => setMega(false), 140);
  };

  return (
    <>
      <a href="#main" className="fixed -top-24 left-4 z-[100] rounded-full bg-navy px-5 py-3 text-sm font-semibold text-white focus:top-3">
        Skip to content
      </a>
      <AnnouncementBar />
      <header
        className={`sticky top-0 z-50 bg-white/95 backdrop-blur transition-shadow duration-300 ${
          scrolled ? "shadow-[0_8px_30px_#05285f14]" : "border-b border-line"
        }`}
        onMouseLeave={closeMega}
      >
        <div
          className={`container flex items-center gap-6 transition-[height] duration-300 ease-soft max-[900px]:gap-1 ${
            scrolled ? "h-[72px]" : "h-[84px]"
          } max-[900px]:h-[68px]`}
        >
          <button
            ref={menuButton}
            className={`${iconButton} -ml-2 min-[901px]:hidden`}
            aria-label="Open menu"
            aria-expanded={open}
            aria-controls="dk-mobile-menu"
            onClick={() => setOpen(true)}
          >
            <Menu size={24} />
          </button>

          <Link href="/" aria-label="Doorkart home" className="flex-none max-[900px]:mx-auto min-[901px]:mr-4">
            <span className="hidden min-[901px]:block"><Brand size={scrolled ? 80 : 90} /></span>
            <span className="min-[901px]:hidden"><Brand size={72} /></span>
          </Link>

          <nav className="flex items-center gap-1 max-[900px]:hidden" aria-label="Main navigation">
            {nav.map((item) => (
              <div key={item.href} className="relative" onMouseEnter={item.mega ? openMega : closeMega}>
                {item.mega ? (
                  <Link
                    href={item.href}
                    className={`group inline-flex items-center gap-1 rounded-full px-4 py-2.5 text-[15px] font-medium transition-colors hover:bg-mist ${
                      isActive(item.href) ? "text-navy" : "text-ink"
                    }`}
                    aria-haspopup="true"
                    aria-expanded={mega}
                    onFocus={openMega}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") setMega(false);
                    }}
                  >
                    {item.label}
                    <ChevronDown size={15} className={`transition-transform duration-300 ${mega ? "rotate-180" : ""}`} aria-hidden="true" />
                  </Link>
                ) : (
                  <Link
                    href={item.href}
                    aria-current={isActive(item.href) ? "page" : undefined}
                    className={`relative rounded-full px-4 py-2.5 text-[15px] font-medium transition-colors hover:bg-mist ${
                      isActive(item.href)
                        ? "text-navy after:absolute after:inset-x-4 after:bottom-1 after:h-0.5 after:rounded-full after:bg-orange"
                        : "text-ink"
                    }`}
                  >
                    {item.label}
                  </Link>
                )}
              </div>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-0.5 max-[900px]:ml-0">
            <button className={iconButton} aria-label="Search products" onClick={() => setSearchOpen(true)}>
              <Search size={21} />
            </button>
            <Link className={`${iconButton} max-[900px]:hidden`} href="/orders" aria-label="Track an order">
              <PackageSearch size={21} />
            </Link>
            <Link className={`${iconButton} max-[560px]:hidden`} href="/signin" aria-label="Account">
              <UserRound size={21} />
            </Link>
            <button className={iconButton} aria-label={`Open shopping bag, ${visibleCount} items`} onClick={openCart}>
              <ShoppingBag size={21} />
              <AnimatePresence mode="popLayout">
                {visibleCount > 0 && (
                  <motion.span
                    key={visibleCount}
                    className="absolute top-1 right-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-orange px-1 text-[11px] font-bold text-navy"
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

        {/* Mega menu: real categories, with a product photo for each */}
        <AnimatePresence>
          {mega && (
            <motion.div
              className="absolute inset-x-0 top-full border-t border-line bg-white shadow-lift max-[900px]:hidden"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              onMouseEnter={openMega}
            >
              <div className="container grid grid-cols-[1fr_2fr] gap-12 py-9">
                <div>
                  <p className="text-xs font-semibold tracking-[0.18em] text-orange-ink uppercase">Shop</p>
                  <ul className="mt-4 grid gap-1">
                    <li><MegaLink href="/shop" onNavigate={() => setMega(false)}>All products</MegaLink></li>
                    {hasNew && <li><MegaLink href="/shop?new=true" onNavigate={() => setMega(false)}>New arrivals</MegaLink></li>}
                    {categories.map((c) => (
                      <li key={c.id}><MegaLink href={`/categories/${c.slug}`} onNavigate={() => setMega(false)}>{c.name}</MegaLink></li>
                    ))}
                  </ul>
                </div>
                {menuProducts.length > 0 && (
                  <ul className="grid grid-cols-3 gap-5">
                    {menuProducts.slice(0, 3).map((p) => (
                      <li key={p.id}>
                        <Link href={`/products/${p.slug}`} onClick={() => setMega(false)} className="group block">
                          <span className="relative block aspect-[5/4] overflow-hidden rounded-2xl bg-soft">
                            <Image src={p.image} alt="" fill sizes="220px" className="object-cover transition-transform duration-700 ease-soft group-hover:scale-105" unoptimized={p.image.startsWith("http")} />
                          </span>
                          <span className="mt-3 block truncate text-sm font-medium text-ink">{p.name}</span>
                          <span className="text-xs text-muted">{p.categoryName}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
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
              className="fixed inset-y-0 left-0 z-[75] flex w-[min(380px,90vw)] flex-col bg-white shadow-[20px_0_60px_#05285f2e]"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "tween", duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="flex items-center justify-between border-b border-line px-5 py-3">
                <Link href="/" onClick={() => setOpen(false)} aria-label="Doorkart home"><Brand size={72} /></Link>
                <button data-autofocus className={iconButton} aria-label="Close menu" onClick={() => setOpen(false)}>
                  <X size={24} />
                </button>
              </div>
              <button
                type="button"
                onClick={() => { setOpen(false); setSearchOpen(true); }}
                className="mx-5 mt-5 flex h-12 items-center gap-3 rounded-full bg-mist px-5 text-left text-[15px] text-muted"
              >
                <Search size={18} aria-hidden="true" /> Search products
              </button>
              <nav className="flex-1 overflow-y-auto px-5 pt-3 pb-6" aria-label="Mobile navigation">
                <ul>
                  {[
                    { href: "/", label: "Home" },
                    { href: "/shop", label: "Shop all" },
                    ...categories.map((c) => ({ href: `/categories/${c.slug}`, label: c.name })),
                    ...(hasNew ? [{ href: "/shop?new=true", label: "New arrivals" }] : []),
                  ].map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setOpen(false)}
                        aria-current={isActive(item.href) ? "page" : undefined}
                        className="display flex items-center justify-between border-b border-line py-4 text-[28px] text-navy aria-[current=page]:text-blue"
                      >
                        {item.label} <ArrowRight size={18} className="text-muted" />
                      </Link>
                    </li>
                  ))}
                </ul>
                <ul className="mt-6 grid gap-1 text-[15px] font-medium text-ink">
                  <li><Link href="/orders" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-xl px-2 py-3 hover:bg-mist"><PackageSearch size={19} /> Track an order</Link></li>
                  <li><Link href="/signin" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-xl px-2 py-3 hover:bg-mist"><UserRound size={19} /> Sign in</Link></li>
                  <li><Link href="/contact" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-xl px-2 py-3 hover:bg-mist"><Phone size={19} /> Contact &amp; support</Link></li>
                </ul>
              </nav>
              <div className="border-t border-line p-5">
                <button
                  type="button"
                  onClick={() => { setOpen(false); openCart(); }}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-orange text-sm font-semibold text-navy"
                >
                  <ShoppingBag size={18} /> View bag{visibleCount > 0 ? ` (${visibleCount})` : ""}
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

function MegaLink({ href, children, onNavigate }) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      className="group flex items-center justify-between rounded-xl px-3 py-2.5 text-[17px] text-navy transition-colors hover:bg-mist"
    >
      <span className="display text-[26px]">{children}</span>
      <ArrowRight size={17} className="-translate-x-1 text-orange opacity-0 transition duration-300 group-hover:translate-x-0 group-hover:opacity-100" />
    </Link>
  );
}
