import type { Metadata } from "next";
import { Fragment, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, MessageCircle, Phone, Smartphone, Store, Wallet } from "lucide-react";
import { getCatalog, getHomePage, getMostBought, getProductPage } from "@/lib/store-api";
import { productImage } from "@/lib/format";
import { resolveHome } from "@/lib/home-page";
import { BUDGETS, TINT_CLASS, bestOffers, categoryTint, topLevel, type Tint } from "@/lib/merch";
import { shopTown, toShopInfo, whatsappLink } from "@/lib/shop";
import { playStoreUrl } from "@/lib/site-config";
import type { Category, HomeSection, Product } from "@/lib/types";
import { button } from "@/lib/ui";
import { StoreImage } from "@/components/product-card";
import { CategoryIcon } from "@/components/category-icon";
import { ProductTabs, Row } from "@/components/home/product-tabs";
import { SearchPrompt } from "@/components/home/search-prompt";
import { ProductCard } from "@/components/product-card";

// The town comes from the shop address in admin, so the title follows it if the shop moves.
export async function generateMetadata(): Promise<Metadata> {
  const { shop } = await getCatalog();
  const town = shopTown(shop?.address);
  return {
    title: {
      absolute: town
        ? `DoorKart — Gifts, Stationery & Toys in ${town}, Cash on Delivery`
        : "DoorKart — Gifts, Stationery, Toys & More, Cash on Delivery",
    },
    description: `Stationery, gifts, toys, sports, decoration and fragrances from your local DoorKart shop${town ? ` in ${town}` : ""}. Pay cash on delivery.`,
    alternates: { canonical: "/" },
  };
}

const section = "container mt-16 max-[760px]:mt-12";

function Heading({ id, title, sub, href, link }: { id: string; title: string; sub?: string; href?: string; link?: string }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <div>
        <h2 id={id} className="display text-[clamp(1.5rem,2.4vw,2rem)] font-extrabold text-navy">
          {title}
        </h2>
        {sub && <p className="mt-1 text-[15px] text-text-muted">{sub}</p>}
      </div>
      {href && link && (
        <Link href={href} className="group inline-flex flex-none items-center gap-1 text-sm font-semibold text-blue hover:text-blue-hover">
          {link} <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}

const ROW_TINTS: Tint[] = ["peach", "sky", "mint", "lilac"];

const firstImage = (items: Product[] | undefined) => {
  const p = items?.find((x) => x.images.length);
  return p ? productImage(p) : null;
};

// Turns off only the development-time instant-navigation check for this page; it is still prerendered and served
// as a static page. With no Suspense above it (so the hero paints with the first render), `next dev` reports
// "URL data outside of Suspense" here, although the page reads no params or searchParams: its only data is the
// cached catalogue. In `next start`, navigating here makes no request and shows the page at once.
export const instant = false;

export default async function Home() {
  const [catalog, savedHome] = await Promise.all([getCatalog(), getHomePage()]);
  const { categories, products, demo, error, shop } = catalog;
  const info = toShopInfo(shop);
  const tops = topLevel(categories);
  const bySlug = new Map(categories.map((c) => [c.slug, c]));
  const { banner, collections, rows, sections } = resolveHome(savedHome, categories);
  const heroCats = banner.image ? [] : tops.slice(0, 3);

  // Every list below is a cached backend call (same 60 s cache as the catalogue).
  const [bought, featured, fresh, rowPages, heroPages, collectionPages] = await Promise.all([
    getMostBought(),
    getProductPage({ featured: "true", limit: "10", sort: "newest" }),
    getProductPage({ new: "true", limit: "10", sort: "newest" }),
    Promise.all(rows.map((r) => getProductPage({ category: r.categorySlug, limit: "10", sort: "newest" }))),
    Promise.all(heroCats.map((c) => getProductPage({ category: c.slug, limit: "3", sort: "newest" }))),
    Promise.all(collections.items.map((c) => getProductPage({ category: c.categorySlug, limit: "4", sort: "newest" }))),
  ]);

  const featuredItems = featured?.items ?? products.filter((p) => p.isFeatured).slice(0, 10);
  const newItems = fresh?.items ?? products.filter((p) => p.isNew).slice(0, 10);
  const pool = new Map([...products, ...featuredItems, ...newItems].map((p) => [p.id, p]));
  const offers = bestOffers([...pool.values()]);

  // Round category tiles: the top-level categories first, then subcategories, up to 8.
  const tileCats = [...tops, ...categories.filter((c) => !tops.includes(c))].slice(0, 8);
  const playUrl = playStoreUrl();

  // Every section below the banner; the shop chooses which are shown and in what order.
  const parts: Record<HomeSection, ReactNode> = {
    // Three promise cards (factual only)
    PROMISES: (
      <section className={sections[0] === "PROMISES" ? "container mt-8 max-[560px]:mt-5" : section} aria-label="Why shop with DoorKart">
        <ul className="grid grid-cols-3 gap-4 max-[900px]:gap-3 max-[560px]:gap-2">
          <li className="flex items-center gap-4 rounded-[14px] bg-blue-tint p-5 max-[900px]:flex-col max-[900px]:gap-2 max-[900px]:p-4 max-[900px]:text-center max-[560px]:p-2.5">
            <span className="grid size-12 flex-none max-[560px]:size-9 place-items-center rounded-full bg-white text-blue">
              <Store size={22} aria-hidden="true" />
            </span>
            <span>
              <strong className="block font-heading text-base font-bold text-navy max-[560px]:text-xs max-[560px]:leading-tight">Our own local shop</strong>
              <span className="text-sm text-text-muted max-[560px]:hidden">{info.address}</span>
            </span>
          </li>
          <li className="flex items-center gap-4 rounded-[14px] bg-orange-tint p-5 max-[900px]:flex-col max-[900px]:gap-2 max-[900px]:p-4 max-[900px]:text-center max-[560px]:p-2.5">
            <span className="grid size-12 flex-none max-[560px]:size-9 place-items-center rounded-full bg-white text-orange-text">
              <Wallet size={22} aria-hidden="true" />
            </span>
            <span>
              <strong className="block font-heading text-base font-bold text-navy max-[560px]:text-xs max-[560px]:leading-tight">Cash on Delivery</strong>
              <span className="text-sm text-text-muted max-[560px]:hidden">Pay in cash when your order arrives.</span>
            </span>
          </li>
          <li className="flex items-center gap-4 rounded-[14px] bg-tint-mint p-5 max-[900px]:flex-col max-[900px]:gap-2 max-[900px]:p-4 max-[900px]:text-center max-[560px]:p-2.5">
            <span className="grid size-12 flex-none max-[560px]:size-9 place-items-center rounded-full bg-white text-icon-mint">
              <MessageCircle size={22} aria-hidden="true" />
            </span>
            <span>
              <strong className="block font-heading text-base font-bold text-navy max-[560px]:text-xs max-[560px]:leading-tight">Call or WhatsApp us</strong>
              <span className="text-sm text-text-muted max-[560px]:hidden">
                <a href={`tel:+91${info.phone}`} className="hover:text-blue">
                  +91 {info.phone}
                </a>
                {info.hours ? ` · ${info.hours}` : ""}
              </span>
            </span>
          </li>
        </ul>
      </section>
    ),
    // Round category tiles
    CATEGORIES: tileCats.length > 0 && (
        <section className={section} aria-labelledby="cat-title">
          <Heading id="cat-title" title="Shop by category" href="/categories" link={`All ${categories.length} categories`} />
          <ul className="relative grid grid-cols-9 gap-4 max-[1050px]:flex max-[1050px]:gap-3 max-[1050px]:overflow-x-auto max-[1050px]:pb-1 max-[1050px]:no-scrollbar">
            {tileCats.map((c) => (
              <li key={c.id} className="max-[1050px]:w-[88px] max-[1050px]:flex-none">
                <CategoryTile category={c} tint={categoryTint(c, categories)} />
              </li>
            ))}
            <li className="max-[1050px]:w-[88px] max-[1050px]:flex-none">
              <Link href="/categories" className="group flex flex-col items-center gap-2.5 text-center">
                <span className="grid aspect-square w-full max-w-[112px] place-items-center rounded-full border-2 border-dashed border-blue/40 bg-white text-blue transition-colors group-hover:border-blue group-hover:bg-blue-tint">
                  <ArrowRight size={26} aria-hidden="true" />
                </span>
                <span className="text-[13px] leading-tight font-semibold text-navy">All {categories.length} categories</span>
              </Link>
            </li>
          </ul>
        </section>
      ),
    // One product row with tabs and category chips
    PICKS: (
      <section className={section} aria-labelledby="picks-title">
        <h2 id="picks-title" className="display mb-4 text-[clamp(1.5rem,2.4vw,2rem)] font-extrabold text-navy">
          Picked for you
        </h2>
        <ProductTabs
          initial={{ bought, featured: featuredItems, new: newItems, offers }}
          chips={tops.map((c) => ({ slug: c.slug, name: c.name }))}
        />
      </section>
    ),
    // Collection cards
    COLLECTIONS: collections.items.length > 0 && (
        <section className={section} aria-labelledby="col-title">
          <Heading id="col-title" title={collections.title} sub={collections.text} />
          {/* Phones: one row to swipe instead of three tall cards. */}
          <ul className={`grid gap-4 ${collections.items.length < 3 ? "grid-cols-2" : collections.items.length === 4 ? "grid-cols-4" : "grid-cols-3"} max-[900px]:-mx-4 max-[900px]:flex max-[900px]:snap-x max-[900px]:snap-mandatory max-[900px]:gap-3 max-[900px]:overflow-x-auto max-[900px]:px-4 max-[900px]:scroll-px-4 max-[900px]:no-scrollbar`}>
            {collections.items.map((col, i) => {
              const page = collectionPages[i];
              const tint: Tint = (["peach", "lilac", "sky"] as Tint[])[i % 3];
              const images = (page?.items || []).filter((p) => p.images.length).map(productImage);
              const image = col.imageUrl || col.category.imageUrl || images[0];
              return (
                <li key={col.categorySlug} className="max-[900px]:w-[min(78%,360px)] max-[900px]:flex-none max-[900px]:snap-start">
                  <Link href={`/categories/${col.categorySlug}`} className={`group flex h-full flex-col overflow-hidden rounded-[14px] ${TINT_CLASS[tint].bg}`}>
                    <div className="relative aspect-[16/10]">
                      {image ? (
                        <StoreImage src={image} alt="" sizes="(max-width: 900px) 100vw, 420px" className="object-cover transition-transform duration-300 group-hover:scale-[1.04]" />
                      ) : (
                        <span className={`absolute inset-0 grid place-items-center ${TINT_CLASS[tint].icon}`}>
                          <CategoryIcon slug={col.categorySlug} size={56} />
                        </span>
                      )}
                    </div>
                    <div className="flex flex-1 items-end justify-between gap-3 bg-white/60 p-5">
                      <div>
                        <h3 className="font-heading text-lg font-bold text-navy">{col.title}</h3>
                        <p className="mt-0.5 text-sm text-text-muted">
                          {col.text}
                          {page?.pagination.total ? ` ${page.pagination.total} products.` : ""}
                        </p>
                      </div>
                      <span className="grid size-10 flex-none place-items-center rounded-full bg-navy text-white transition-colors group-hover:bg-blue" aria-hidden="true">
                        <ArrowUpRight size={17} />
                      </span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ),
    // Category rail
    ROWS: rows.map((row, i) => {
      const items = rowPages[i]?.items ?? [];
      if (items.length === 0) return null;
      const id = `row-${row.categorySlug}`;
      return (
        <section key={row.categorySlug} className={section} aria-labelledby={id}>
          <div className={`rounded-[14px] p-6 max-[760px]:-mx-4 max-[760px]:rounded-none max-[760px]:px-4 ${TINT_CLASS[ROW_TINTS[i % ROW_TINTS.length]].bg}`}>
            <Heading id={id} title={row.title} sub={row.text} href={`/categories/${row.categorySlug}`} link="Shop all" />
            <Row label={row.title}>
              {items.map((p) => (
                <ProductCard key={p.id} product={p} sizes="(max-width: 760px) 46vw, (max-width: 1050px) 31vw, 240px" />
              ))}
            </Row>
          </div>
        </section>
      );
    }),
    // Shop by budget (links to the real price filter)
    BUDGET: (
      <section className={section} aria-labelledby="budget-title">
        <Heading id="budget-title" title="Shop by budget" sub="Gift ideas and everyday picks for every pocket." />
        <ul className="grid grid-cols-4 gap-4 max-[900px]:grid-cols-2 max-[900px]:gap-3">
          {BUDGETS.filter((b) => !b.category || bySlug.has(b.category)).map((b) => (
            <li key={b.label}>
              <Link
                href={b.category ? `/categories/${b.category}?maxPrice=${b.maxPrice}` : `/shop?maxPrice=${b.maxPrice}`}
                className={`group flex h-full flex-col justify-between gap-6 rounded-[14px] p-5 ${TINT_CLASS[b.tint].bg}`}
              >
                <span className="text-sm font-medium text-text-muted">{b.category ? "Gifts" : "All products"}</span>
                <span className="flex items-end justify-between gap-2">
                  <span className="font-heading text-[clamp(1.25rem,2vw,1.625rem)] leading-tight font-extrabold text-navy">{b.label}</span>
                  <span className="grid size-9 flex-none place-items-center rounded-full bg-white text-navy transition-colors group-hover:bg-navy group-hover:text-white" aria-hidden="true">
                    <ArrowRight size={16} />
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    ),
    // Our story
    STORY: (
      <section className={section} aria-labelledby="story-title">
        <div className="grid grid-cols-[1.2fr_1fr] items-center gap-10 rounded-[14px] bg-navy p-10 text-white max-[900px]:grid-cols-1 max-[900px]:gap-6 max-[760px]:p-6">
          <div>
            <p className="text-[13px] font-semibold tracking-[0.12em] text-orange uppercase">Our story</p>
            <h2 id="story-title" className="editorial mt-3 text-[clamp(1.75rem,3vw,2.5rem)]">
              A real shop, now at your door.
            </h2>
            <p className="mt-4 max-w-xl text-[16px] leading-[1.7] text-white/80">
              DoorKart is our own shop at {info.address}. We choose the stationery, gifts, toys, sports goods, decoration and
              fragrances on our shelves ourselves, and bring your order from the shop to your door. You pay in cash when it arrives.
            </p>
            <Link href="/about" className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-navy hover:bg-blue-tint">
              Read our story <ArrowRight size={16} />
            </Link>
          </div>
          <ul className="grid grid-cols-2 gap-3 text-sm max-[760px]:hidden">
            {tops.slice(0, 6).map((c) => (
              <li key={c.id}>
                <Link href={`/categories/${c.slug}`} className="flex items-center gap-3 rounded-[12px] bg-white/8 p-3 transition-colors hover:bg-white/15">
                  <span className={`grid size-9 flex-none place-items-center rounded-full ${TINT_CLASS[categoryTint(c, categories)].bg} ${TINT_CLASS[categoryTint(c, categories)].icon}`}>
                    <CategoryIcon slug={c.slug} size={17} />
                  </span>
                  <span className="font-medium">{c.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    ),
    // App promo band, or ordering help when the app is not listed yet
    CONTACT: (
      <section className={section} aria-labelledby="app-title">
        <div className="flex items-center justify-between gap-6 rounded-[14px] bg-blue-tint px-8 py-7 max-[760px]:flex-col max-[760px]:items-start max-[760px]:px-5">
          <div className="flex items-center gap-4">
            <span className="grid size-14 flex-none place-items-center rounded-[14px] bg-blue text-white">
              {playUrl ? <Smartphone size={26} aria-hidden="true" /> : <Phone size={24} aria-hidden="true" />}
            </span>
            <div>
              <h2 id="app-title" className="font-heading text-xl font-extrabold text-navy">
                {playUrl ? "Shop faster with the DoorKart app" : "Prefer to order by phone?"}
              </h2>
              <p className="mt-0.5 text-sm text-text-muted">
                {playUrl
                  ? "Your bag, orders and offers in one place, on Android."
                  : "Call or WhatsApp the shop and we’ll help you choose and place your order."}
              </p>
            </div>
          </div>
          {playUrl ? (
            <a href={playUrl} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 flex-none items-center gap-2 rounded-full bg-navy px-6 text-sm font-semibold text-white hover:bg-blue">
              <Smartphone size={16} aria-hidden="true" /> Get it on Google Play
            </a>
          ) : (
            <div className="flex flex-none flex-wrap gap-2">
              <a href={`tel:+91${info.phone}`} className="inline-flex h-11 items-center gap-2 rounded-full bg-blue px-6 text-sm font-semibold text-white hover:bg-blue-hover">
                <Phone size={16} aria-hidden="true" /> Call the shop
              </a>
              <a
                href={whatsappLink(info.whatsapp, "Hi DoorKart, I'd like to place an order.")}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center gap-2 rounded-full border border-border bg-white px-6 text-sm font-semibold text-navy hover:border-navy"
              >
                <MessageCircle size={16} aria-hidden="true" /> WhatsApp
              </a>
            </div>
          )}
        </div>
      </section>
    ),
  };

  return (
    <>
      {/* Hero */}
      <section className="bg-blue text-white" aria-labelledby="hero-title">
        <div className="container grid grid-cols-[1.05fr_1fr] items-center gap-10 py-14 max-[900px]:grid-cols-1 max-[900px]:gap-8 max-[900px]:py-10 max-[560px]:gap-6 max-[560px]:pt-5 max-[560px]:pb-6">
          <div className="min-w-0">
            <SearchPrompt />
            <p className="inline-flex items-center gap-2 rounded-full bg-white/12 px-3.5 py-1.5 text-[13px] font-medium">
              <Store size={14} aria-hidden="true" /> Your local shop, online
            </p>
            <h1 id="hero-title" className="editorial mt-5 text-[clamp(2rem,4.6vw,3.5rem)] break-words">
              {banner.heading}
            </h1>
            {banner.text && <p className="mt-4 max-w-lg text-[17px] leading-[1.6] break-words text-white/85">{banner.text}</p>}
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href={banner.primary.href} className={`${button} h-12 px-7 text-[15px] max-[560px]:h-11 max-[560px]:px-5 max-[560px]:text-sm`}>
                {banner.primary.label} <ArrowRight size={17} />
              </Link>
              {banner.secondary && (
                <Link
                  href={banner.secondary.href}
                  className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-7 text-[15px] font-semibold text-blue transition-colors hover:bg-blue-tint max-[560px]:h-11 max-[560px]:px-5 max-[560px]:text-sm"
                >
                  {banner.secondary.label}
                </Link>
              )}
            </div>
          </div>
          {banner.image && (
            <div className="relative aspect-[4/3] overflow-hidden rounded-[14px] bg-white/10 max-[900px]:aspect-[16/9]">
              <StoreImage src={banner.image.url} alt={banner.image.altText} preload sizes="(max-width: 900px) 100vw, 600px" className="object-cover" />
            </div>
          )}
          {heroCats.length > 0 && (
            <div className="grid grid-cols-2 grid-rows-2 gap-4 max-[560px]:grid-cols-3 max-[560px]:grid-rows-1 max-[560px]:gap-2.5">
              {heroCats.map((c, i) => {
                const tint = TINT_CLASS[categoryTint(c, categories)];
                const image = c.imageUrl || firstImage(heroPages[i]?.items);
                return (
                  <Link
                    key={c.id}
                    href={`/categories/${c.slug}`}
                    className={`group relative flex overflow-hidden rounded-[14px] ${tint.bg} ${i === 0 ? "row-span-2 min-h-[340px] max-[560px]:row-span-1" : "min-h-[160px]"} max-[560px]:min-h-[150px]`}
                  >
                    {image ? (
                      <StoreImage
                        src={image}
                        alt=""
                        preload={i === 0}
                        sizes={i === 0 ? "(max-width: 900px) 50vw, 300px" : "(max-width: 900px) 50vw, 280px"}
                        className="object-contain p-[12%] pb-[22%] mix-blend-multiply transition-transform duration-300 group-hover:scale-[1.04]"
                      />
                    ) : (
                      <span className={`m-auto ${tint.icon}`}>
                        <CategoryIcon slug={c.slug} size={64} />
                      </span>
                    )}
                    <span className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2 rounded-full bg-white py-1.5 pr-1.5 pl-4 text-sm font-semibold text-navy max-[560px]:inset-x-1.5 max-[560px]:bottom-1.5 max-[560px]:justify-center max-[560px]:px-2 max-[560px]:py-1 max-[560px]:text-xs">
                      <span className="truncate">{c.name}</span>
                      <span className="grid size-7 flex-none place-items-center rounded-full bg-orange text-navy max-[560px]:hidden" aria-hidden="true">
                        <ArrowUpRight size={14} />
                      </span>
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {(error || demo) && (
        <div className="container mt-6">
          <p
            role={error ? "alert" : undefined}
            className={`rounded-[12px] border px-4 py-3 text-sm ${error ? "border-[#efc6bb] bg-[#fff3ef] text-[#8f2f21]" : "border-orange/30 bg-orange-tint text-text"}`}
          >
            {error ? (
              <>
                {error}{" "}
                <Link className="font-semibold underline" href="/shop">
                  Try browsing again
                </Link>
              </>
            ) : (
              "Preview collection: sample products and prices. Purchases are not available yet."
            )}
          </p>
        </div>
      )}

      {sections.map((key) => (
        <Fragment key={key}>{parts[key]}</Fragment>
      ))}
    </>
  );
}

function CategoryTile({ category, tint }: { category: Category; tint: Tint }) {
  const t = TINT_CLASS[tint];
  return (
    <Link href={`/categories/${category.slug}`} className="group flex flex-col items-center gap-2.5 text-center">
      <span className={`relative grid aspect-square w-full max-w-[112px] place-items-center overflow-hidden rounded-full ${t.bg} transition-transform duration-200 group-hover:-translate-y-0.5`}>
        {category.imageUrl ? (
          <StoreImage src={category.imageUrl} alt="" sizes="112px" className="object-contain p-[18%] mix-blend-multiply" />
        ) : (
          <span className={t.icon}>
            <CategoryIcon slug={category.slug} size={34} />
          </span>
        )}
      </span>
      <span className="line-clamp-2 text-[13px] leading-tight font-semibold text-navy group-hover:text-blue">{category.name}</span>
    </Link>
  );
}
