import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Banknote,
  HeartHandshake,
  Phone,
  Sparkles,
  Store,
} from "lucide-react";
import { getCatalog } from "@/lib/store-api";
import { productImage } from "@/lib/format";
import { CONTACT } from "@/lib/contact";
import { button } from "@/lib/ui";
import { Enter } from "@/components/motion";
import { ProductCard, StoreImage } from "@/components/product-card";
import { Carousel } from "@/components/home-client";

export const metadata = {
  title: {
    absolute: "Doorkart — Gifts, Stationery & Toys Delivered to Your Door",
  },
  description:
    "Thoughtful gifts, creative stationery, toys and everyday favourites in one place. Cash on Delivery available.",
  alternates: { canonical: "/" },
};

const PERKS = [
  { Icon: Sparkles, text: "Curated everyday finds" },
  { Icon: Store, text: "Easy online shopping" },
  { Icon: Banknote, text: "Cash on Delivery" },
  { Icon: HeartHandshake, text: "Helpful support" },
];

// Show only complete rows of a 5 / 4 / 3 / 2 column grid (1280+, 1051-1279, 761-1050, up to 760).
const fit = (i) =>
  i < 3
    ? ""
    : i === 3
      ? "min-[761px]:max-[1050px]:hidden"
      : i === 4
        ? "hidden min-[1281px]:block"
        : "hidden";
const grid5 =
  "grid grid-cols-5 gap-4 max-[1280px]:grid-cols-4 max-[1050px]:grid-cols-3 max-[760px]:grid-cols-2 max-[760px]:gap-3";
const section = "mt-11 max-[760px]:mt-8";

// Product-focused section heading (modern sans).
function Head({ id, title, sub, href, link }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <div>
        <h2
          id={id}
          className="display text-[clamp(1.25rem,2vw,1.625rem)] text-navy"
        >
          {title}
        </h2>
        {sub && <p className="mt-0.5 text-sm text-sub">{sub}</p>}
      </div>
      {href && link && (
        <Link
          href={href}
          className="group inline-flex flex-none items-center gap-1 text-sm font-semibold text-blue hover:text-navy"
        >
          {link}{" "}
          <ArrowRight
            size={15}
            className="transition-transform duration-300 group-hover:translate-x-0.5"
          />
        </Link>
      )}
    </div>
  );
}

function categoryImage(category, products) {
  if (category.imageUrl) return category.imageUrl;
  const match = products.find(
    (p) => p.category.slug === category.slug && p.images.length,
  );
  return match ? productImage(match) : null;
}

export default async function Home() {
  const { products, categories, demo, error, shop } = await getCatalog();
  const phone = shop?.phone || CONTACT.phone;

  // Merchandising: every product appears in at most one product section.
  const used = new Set();
  const take = (list, max) => {
    const picked = list.filter((p) => !used.has(p.id)).slice(0, max);
    picked.forEach((p) => used.add(p.id));
    return picked;
  };
  const arrivals = take(
    products.filter((p) => p.isNew),
    8,
  );
  const featured = take(
    products.filter((p) => p.isFeatured),
    5,
  );
  // Genuine category collections built from products not shown above.
  const collections = categories
    .map((c) => ({
      c,
      items: products.filter(
        (p) => p.category.slug === c.slug && !used.has(p.id),
      ),
    }))
    .filter((x) => x.items.length >= 3)
    .slice(0, 3)
    .map((x) => ({ ...x, items: take(x.items, 4) }));

  const complete = products.length < 50; // the home catalogue fetch is capped, so counts are only shown when complete
  const tiles = categories
    .map((c) => ({
      ...c,
      image: categoryImage(c, products),
      count: products.filter((p) => p.category.slug === c.slug).length,
    }))
    .filter((c) => c.image);
  const shownTiles = tiles.slice(0, 7);
  const chips = categories.slice(0, 4);

  return (
    <>
      {/* Hero: compact, text + framed lifestyle composition */}
      <section
        className="bg-[linear-gradient(180deg,#fff,#edf4fc)]"
        aria-labelledby="hero-title"
      >
        <div className="container grid min-h-[min(430px,60svh)] grid-cols-[1fr_1.1fr] items-center gap-12 py-8 max-[860px]:min-h-0 max-[860px]:grid-cols-1 max-[860px]:gap-6 max-[860px]:py-5">
          <div className="max-[860px]:order-2">
            <Enter>
              <span
                className="mb-4 block h-1 w-10 rounded-full bg-orange"
                aria-hidden="true"
              />
              <h1
                id="hero-title"
                className="editorial text-[clamp(2rem,3.7vw,3.125rem)] text-navy"
              >
                Discover Little Things That Make Life Better.
              </h1>
              <p className="mt-3 max-w-md text-[15px] leading-[1.65] text-sub">
                Thoughtful gifts, creative essentials, and everyday favourites —
                all in one place.
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
                <Link href="/shop" className={button}>
                  Shop Now <ArrowRight size={16} />
                </Link>
                <Link
                  href="/categories"
                  className="group inline-flex items-center gap-1.5 text-sm font-semibold text-navy hover:text-blue"
                >
                  Explore Collections{" "}
                  <ArrowRight
                    size={15}
                    className="transition-transform duration-300 group-hover:translate-x-0.5"
                  />
                </Link>
              </div>
              {chips.length > 0 && (
                <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-navy/10 pt-4">
                  <span className="text-xs font-medium text-muted">
                    Popular:
                  </span>
                  {chips.map((c) => (
                    <Link
                      key={c.id}
                      href={`/categories/${c.slug}`}
                      className="rounded-full border border-navy/15 bg-white px-3 py-1 text-xs font-medium text-navy transition-colors hover:border-navy hover:bg-navy hover:text-white"
                    >
                      {c.name}
                    </Link>
                  ))}
                </div>
              )}
            </Enter>
          </div>
          <div className="relative max-[860px]:order-1">
            <span
              className="absolute -right-3 -bottom-3 h-2/3 w-2/3 rounded-2xl bg-orange/20 max-[860px]:right-0 max-[860px]:-bottom-2"
              aria-hidden="true"
            />
            <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-mist ring-1 ring-navy/10 max-[860px]:aspect-[16/9]">
              <Image
                src="/assets/hero-bg.webp"
                alt="Notebooks, pens, a mug, gifts and a teddy bear arranged on pastel stands"
                fill
                priority
                sizes="(max-width: 860px) 100vw, 660px"
                className="object-cover object-[80%_60%]"
              />
            </div>
          </div>
        </div>
      </section>

      {(error || demo) && (
        <div className="container mt-4">
          <p
            role={error ? "alert" : undefined}
            className={`rounded-lg border px-4 py-3 text-sm ${error ? "border-[#efc6bb] bg-[#fff3ef] text-[#8f2f21]" : "border-orange/30 bg-orange-soft text-ink"}`}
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

      {/* Category discovery: scales with the number of categories */}
      {shownTiles.length > 0 && (
        <section className={`container ${section}`} aria-labelledby="cat-title">
          <Head id="cat-title" title="Shop by Category" />
          <ul className="flex snap-x gap-3 overflow-x-auto pb-1 [scrollbar-width:none] min-[761px]:grid min-[761px]:grid-cols-[repeat(auto-fit,minmax(170px,1fr))] min-[761px]:gap-4 min-[761px]:overflow-visible [&::-webkit-scrollbar]:hidden">
            {shownTiles.map((c) => (
              <li
                key={c.id}
                className="w-[44%] min-w-[150px] flex-none snap-start min-[761px]:w-auto"
              >
                <Link
                  href={`/categories/${c.slug}`}
                  className="group relative block aspect-[5/4] overflow-hidden rounded-xl bg-navy"
                >
                  <StoreImage
                    className="object-cover opacity-95 transition-transform duration-700 ease-soft group-hover:scale-[1.06]"
                    src={c.image}
                    alt=""
                    sizes="(max-width: 760px) 44vw, 220px"
                  />
                  <span
                    className="absolute inset-0 bg-[linear-gradient(180deg,transparent_45%,#031a40cc)]"
                    aria-hidden="true"
                  />
                  <span className="absolute inset-x-3 bottom-2.5 flex items-end justify-between gap-2 text-white">
                    <span className="min-w-0">
                      <span className="block truncate text-[15px] leading-tight font-bold">
                        {c.name}
                      </span>
                      {complete && (
                        <span className="text-xs text-white/75">
                          {c.count} {c.count === 1 ? "product" : "products"}
                        </span>
                      )}
                    </span>
                    <span
                      className="grid size-7 flex-none place-items-center rounded-full bg-white text-navy transition-colors duration-300 group-hover:bg-orange"
                      aria-hidden="true"
                    >
                      <ArrowUpRight size={14} />
                    </span>
                  </span>
                </Link>
              </li>
            ))}
            {tiles.length > shownTiles.length && (
              <li className="w-[44%] min-w-[150px] flex-none snap-start min-[761px]:w-auto">
                <Link
                  href="/categories"
                  className="flex aspect-[5/4] flex-col items-center justify-center gap-1 rounded-xl border border-navy/20 bg-white text-sm font-semibold text-navy transition-colors hover:border-navy hover:bg-navy hover:text-white"
                >
                  All {categories.length} categories <ArrowRight size={16} />
                </Link>
              </li>
            )}
          </ul>
        </section>
      )}

      {/* Featured picks (unique products only) */}
      {featured.length >= 2 && (
        <section className={`container ${section}`} aria-labelledby="fav-title">
          <Head
            id="fav-title"
            title="Featured Picks"
            sub="Handpicked from the Doorkart shelves."
            href="/shop?featured=true"
            link="View all"
          />
          <div className={grid5}>
            {featured.map((p, i) => (
              <div key={p.id} className={fit(i)}>
                <ProductCard product={p} priority={i < 4} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Promotional banner: a few editorial words, no invented offers */}
      <section className={`container ${section}`} aria-labelledby="promo-title">
        <div className="relative isolate overflow-hidden rounded-2xl bg-[#fbf3ea]">
          <Image
            src="/assets/gift-banner-wide-2.webp"
            alt=""
            fill
            sizes="(max-width: 1280px) 100vw, 1280px"
            className="-z-10 object-cover object-[78%_55%]"
          />
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#fbf3eaf2_0%,#fbf3eac4_40%,transparent_70%)] max-[760px]:bg-[linear-gradient(90deg,#fbf3eaf5,#fbf3eadd)]" />
          <div className="flex min-h-[160px] max-w-md flex-col items-start justify-center px-8 py-6 max-[760px]:px-5">
            <h2
              id="promo-title"
              className="editorial text-[clamp(1.5rem,2.5vw,2.125rem)] text-navy"
            >
              Make every day a little more special
            </h2>
            <p className="mt-1.5 text-sm text-sub">
              Finds for gifting, creating and everyday living.
            </p>
            <Link href="/shop" className={`${button} mt-4`}>
              Shop the Collection <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* New arrivals (only what is not already shown above) */}
      {arrivals.length >= 2 && (
        <section className={`container ${section}`} aria-labelledby="new-title">
          <Head
            id="new-title"
            title="New Arrivals"
            sub="Just added to the shop."
            href="/shop?new=true"
            link="See all new"
          />
          {arrivals.length > 5 ? (
            <Carousel label="New arrivals">
              {arrivals.map((p) => (
                <div
                  key={p.id}
                  className="w-[calc((100%-64px)/5)] min-w-[170px] flex-none snap-start max-[560px]:w-[46%] max-[560px]:min-w-0"
                >
                  <ProductCard
                    product={p}
                    sizes="(max-width: 560px) 46vw, 240px"
                  />
                </div>
              ))}
            </Carousel>
          ) : (
            <div className={grid5}>
              {arrivals.map((p, i) => (
                <div key={p.id} className={fit(i)}>
                  <ProductCard product={p} />
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Category collections: image panel + products, only when a category has unseen products */}
      {collections.map(({ c, items }) => {
        const image = categoryImage(c, products);
        return (
          <section
            key={c.id}
            className={`container ${section}`}
            aria-label={`${c.name} collection`}
          >
            <div className="grid grid-cols-[230px_1fr] gap-5 max-[900px]:grid-cols-1">
              <Link
                href={`/categories/${c.slug}`}
                className="group relative isolate flex min-h-[180px] flex-col justify-end overflow-hidden rounded-xl bg-navy p-5 text-white max-[900px]:min-h-[110px]"
              >
                {image && (
                  <StoreImage
                    className="-z-10 object-cover opacity-70 transition-transform duration-700 ease-soft group-hover:scale-[1.05]"
                    src={image}
                    alt=""
                    sizes="230px"
                  />
                )}
                <span
                  className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,#05285f33,#05285fe6)]"
                  aria-hidden="true"
                />
                <span className="text-xs font-medium tracking-[0.1em] text-white/80 uppercase">
                  Collection
                </span>
                <span className="display mt-0.5 text-xl">{c.name}</span>
                <span className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-orange">
                  Shop all{" "}
                  <ArrowRight
                    size={15}
                    className="transition-transform duration-300 group-hover:translate-x-0.5"
                  />
                </span>
              </Link>
              <div className="grid grid-cols-4 gap-4 max-[1050px]:grid-cols-3 max-[760px]:grid-cols-2 max-[760px]:gap-3">
                {items.map((p, i) => (
                  <div
                    key={p.id}
                    className={i === 3 ? "min-[761px]:max-[1050px]:hidden" : ""}
                  >
                    <ProductCard
                      product={p}
                      sizes="(max-width: 760px) 50vw, 18vw"
                    />
                  </div>
                ))}
              </div>
            </div>
          </section>
        );
      })}

      {/* Condensed benefits + help */}
      <section
        className="mt-11 bg-navy text-white max-[760px]:mt-8"
        aria-label="Why shop with Doorkart"
      >
        <div className="container flex flex-wrap items-center justify-between gap-x-8 gap-y-3 py-4 text-sm">
          <ul className="flex flex-wrap items-center gap-x-7 gap-y-2">
            {PERKS.map(({ Icon, text }) => (
              <li key={text} className="flex items-center gap-2 font-medium">
                <Icon
                  size={17}
                  strokeWidth={1.6}
                  className="text-orange"
                  aria-hidden="true"
                />{" "}
                {text}
              </li>
            ))}
          </ul>
          <p className="flex items-center gap-4 text-white/80">
            <a
              href={`tel:+91${phone}`}
              className="inline-flex items-center gap-1.5 font-medium text-white hover:text-orange"
            >
              <Phone size={15} /> +91 {phone}
            </a>
            <Link href="/faq" className="underline-offset-4 hover:underline">
              FAQs
            </Link>
          </p>
        </div>
      </section>
    </>
  );
}
