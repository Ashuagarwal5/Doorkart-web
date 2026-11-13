"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Menu, Search, ShoppingBag, UserRound, X } from "lucide-react";
import { useCart } from "./store-provider";

// `footer` switches to the white-on-navy version used in the site footer.
export function Brand({ footer = false }) {
  return (
    <span
      className={`inline-flex items-center gap-2 font-extrabold ${
        footer
          ? "text-[27px] tracking-[-1.4px] text-white"
          : "text-[30px] tracking-[-0.02em] text-dk-navy max-[860px]:text-[26px]"
      }`}
    >
      <span
        className={`size-[46px] overflow-hidden rounded-xl max-[760px]:size-[38px] ${
          footer ? "bg-white" : "mix-blend-multiply"
        }`}
      >
        <Image
          className="size-full object-contain"
          src="/assets/logo-mark.png"
          alt=""
          width={52}
          height={52}
          sizes="52px"
        />
      </span>
      <span>
        Door<span className="text-orange">Kart</span>
      </span>
    </span>
  );
}

const iconButton =
  "relative size-[42px] place-items-center max-[860px]:size-10 rounded-full text-dk-navy hover:bg-[#f3f5fb] hover:text-dk-orange";
const links = [
  ["/", "Home"],
  ["/shop", "Shop"],
  ["/categories", "Categories"],
  ["/orders", "Orders"],
  ["/contact", "Contact"],
];

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { count } = useCart();
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const visibleCount = hydrated ? count : 0;
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const searchRef = useRef(null);
  const menuButton = useRef(null);

  useEffect(() => {
    const listener = () => setScrolled(window.scrollY > 8);
    listener();
    window.addEventListener("scroll", listener, { passive: true });
    return () => window.removeEventListener("scroll", listener);
  }, []);

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
    const escape = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        setSearchOpen(false);
        menuButton.current?.focus();
      }
    };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [searchOpen]);

  const close = () => {
    setOpen(false);
    setSearchOpen(false);
  };
  const submitSearch = (e) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    router.push(`/shop?search=${encodeURIComponent(String(data.get("search") || "").trim())}`);
    close();
  };
  const isActive = (href) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <>
      <a
        href="#main"
        className="fixed -top-[100px] left-5 z-100 bg-navy px-[18px] py-3.5 text-white focus:top-2.5"
      >
        Skip to content
      </a>
      <header
        className={`sticky top-0 z-50 border-b border-dk-line bg-white transition-shadow duration-200 ${
          scrolled ? "shadow-[0_6px_24px_rgba(11,31,75,0.08)]" : ""
        }`}
      >
        <div className="mx-auto flex h-[76px] w-[min(1320px,calc(100%-48px))] items-center gap-8 max-[860px]:h-[66px] max-[860px]:gap-3 max-[860px]:w-[calc(100%-32px)]">
          <Link href="/" className="inline-flex flex-none" onClick={close} aria-label="DoorKart home">
            <Brand />
          </Link>
          <nav
            className="ml-3 flex items-center gap-[30px] max-[1180px]:gap-[22px] max-[860px]:hidden"
            aria-label="Main navigation"
          >
            {links.map(([href, label]) => (
              <Link
                href={href}
                key={href}
                className={`relative py-[26px] text-[14.5px] font-semibold hover:text-dk-orange ${
                  isActive(href)
                    ? "text-dk-orange after:absolute after:inset-x-0 after:bottom-3.5 after:h-0.5 after:rounded-sm after:bg-dk-orange"
                    : "text-dk-navy"
                }`}
                aria-current={isActive(href) ? "page" : undefined}
              >
                {label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2 max-[860px]:gap-0.5">
            <form
              className="mr-2.5 flex h-[42px] w-[260px] items-center gap-2 rounded-full bg-[#f3f5fb] px-4 text-[#7b8497] focus-within:shadow-[0_0_0_2px_var(--color-dk-orange)] max-[1180px]:hidden"
              role="search"
              onSubmit={submitSearch}
            >
              <Search size={17} aria-hidden="true" />
              <input
                className="min-w-0 flex-1 bg-transparent text-sm text-dk-navy outline-0"
                type="search"
                name="search"
                maxLength={100}
                placeholder="Search for products..."
                aria-label="Search products"
              />
            </form>
            <button
              className={`${iconButton} hidden max-[1180px]:grid`}
              aria-label={searchOpen ? "Close search" : "Search products"}
              aria-expanded={searchOpen}
              aria-controls="dk-search-panel"
              onClick={() => {
                setSearchOpen(!searchOpen);
                setOpen(false);
              }}
            >
              {searchOpen ? <X size={22} /> : <Search size={22} />}
            </button>
            <Link className={`${iconButton} grid`} href="/signin" aria-label="Sign in">
              <UserRound size={22} />
            </Link>
            <Link
              className={`${iconButton} grid`}
              href="/cart"
              aria-label={`Shopping bag, ${visibleCount} items`}
              onClick={close}
            >
              <ShoppingBag size={22} />
              <AnimatePresence mode="popLayout">
                {visibleCount > 0 && (
                  <motion.span
                    key={visibleCount}
                    className="absolute top-0.5 right-0 grid h-[19px] min-w-[19px] place-items-center rounded-full bg-dk-orange px-[5px] text-[11px] font-extrabold text-white"
                    initial={{ scale: 0.6 }}
                    animate={{ scale: 1 }}
                  >
                    {visibleCount > 99 ? "99+" : visibleCount}
                  </motion.span>
                )}
              </AnimatePresence>
            </Link>
            <button
              ref={menuButton}
              className={`${iconButton} hidden max-[860px]:grid`}
              aria-label={open ? "Close navigation" : "Open navigation"}
              aria-expanded={open}
              aria-controls="dk-mobile-menu"
              onClick={() => {
                setOpen(!open);
                setSearchOpen(false);
              }}
            >
              {open ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {searchOpen && (
            <motion.div
              id="dk-search-panel"
              className="overflow-hidden border-t border-dk-line bg-white"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
            >
              <form
                className="mx-auto my-3 flex w-[min(720px,calc(100%-32px))] items-center gap-2.5 rounded-full bg-[#f3f5fb] py-1.5 pr-1.5 pl-4 text-[#7b8497]"
                onSubmit={submitSearch}
              >
                <Search size={19} aria-hidden="true" />
                <input
                  className="h-[38px] min-w-0 flex-1 bg-transparent text-dk-navy outline-0"
                  ref={searchRef}
                  type="search"
                  name="search"
                  maxLength={100}
                  placeholder="Search for products..."
                  aria-label="Search products"
                />
                <button
                  className="inline-flex h-[38px] items-center gap-1 rounded-full bg-dk-orange px-[18px] font-bold text-white"
                  type="submit"
                >
                  Search <ArrowUpRight size={16} />
                </button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {open && (
            <>
              <motion.button
                type="button"
                className="fixed inset-0 z-60 bg-[rgba(11,31,75,0.45)]"
                aria-label="Close navigation"
                tabIndex={-1}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={close}
              />
              <motion.nav
                id="dk-mobile-menu"
                className="fixed inset-y-0 right-0 z-70 flex w-[min(340px,86vw)] flex-col bg-white px-[22px] pt-[84px] pb-6 shadow-[-12px_0_40px_rgba(11,31,75,0.18)] [&>a]:flex [&>a]:items-center [&>a]:justify-between [&>a]:border-b [&>a]:border-dk-line [&>a]:px-1 [&>a]:py-4 [&>a]:text-[17px] [&>a]:font-bold [&>a]:text-dk-navy [&>a[aria-current=page]]:text-dk-orange"
                aria-label="Mobile navigation"
                initial={{ x: "100%" }}
                animate={{ x: 0 }}
                exit={{ x: "100%" }}
                transition={{ type: "tween", duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              >
                {links.map(([href, label]) => (
                  <Link
                    key={href}
                    href={href}
                    onClick={close}
                    aria-current={isActive(href) ? "page" : undefined}
                  >
                    {label}
                    <ArrowUpRight size={17} />
                  </Link>
                ))}
                <Link href="/signin" onClick={close}>
                  Sign in
                  <ArrowUpRight size={17} />
                </Link>
                <Link href="/checkout" onClick={close}>
                  Guest checkout
                  <ArrowUpRight size={17} />
                </Link>
              </motion.nav>
            </>
          )}
        </AnimatePresence>
      </header>
    </>
  );
}
