import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
} from "lucide-react";
import { getCatalog } from "@/lib/store-api";
import { productImage } from "@/lib/format";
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
const section = "mt-16 max-[760px]:mt-10";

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

// Fills the rest of a product row when there are only a few products, instead of leaving blank columns.
function DiscoveryTile({ image, className, count, categoryCount }) {
  return (
    <Link
      href="/shop"
      className={`group relative isolate flex min-h-[300px] flex-col justify-end overflow-hidden rounded-xl bg-navy p-6 text-white max-[1050px]:min-h-[220px] max-[760px]:min-h-[260px] max-[760px]:p-4 ${className}`}
    >
      {image && (
        <StoreImage
          className="-z-10 object-cover opacity-80 transition-transform duration-700 ease-soft group-hover:scale-[1.05]"
          src={image}
          alt=""
          sizes="(max-width: 760px) 50vw, 40vw"
        />
      )}
      <span className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,#05285f26_0%,#05285fe6_72%)]" aria-hidden="true" />
      <span className="text-[11px] font-semibold tracking-[0.14em] text-orange uppercase">The full collection</span>
      <span className="display mt-1 text-xl leading-tight min-[1281px]:text-2xl">Find something for every moment</span>
      <span className="mt-1.5 line-clamp-2 text-sm text-white/85">
        {count
          ? `${count} products across ${categoryCount} ${categoryCount === 1 ? "category" : "categories"}, ready to browse.`
          : "Stationery, gifts, toys and everyday favourites."}
      </span>
      <span className="mt-4 inline-flex h-11 w-fit items-center gap-2 rounded-full bg-orange px-5 text-sm font-semibold text-navy transition-colors group-hover:bg-[#ff9a26]">
        Explore All Products <ArrowRight size={16} />
      </span>
    </Link>
  );
}

// Column spans for the discovery tile so a row of 1-3 products is always filled (5 / 4 / 3 / 2 columns).
const TILE_SPAN = {
  1: "col-span-4 max-[1280px]:col-span-3 max-[1050px]:col-span-2 max-[760px]:col-span-1",
  2: "col-span-3 max-[1280px]:col-span-2 max-[1050px]:col-span-1 max-[760px]:col-span-2",
  3: "col-span-2 max-[1280px]:col-span-1 max-[1050px]:col-span-3 max-[760px]:col-span-1",
};

function categoryImage(category, products) {
  if (category.imageUrl) return category.imageUrl;
  const match = products.find(
    (p) => p.category.slug === category.slug && p.images.length,
  );
  return match ? productImage(match) : null;
}

export default async function Home() {
  const { products, categories, demo, error } = await getCatalog();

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

  // Discovery tile image: prefer a product not shown in the sections above, else a category photo.
  const arrivalImages = new Set(arrivals.map((p) => productImage(p)));
  const spare = products.find((p) => !used.has(p.id) && p.images.length);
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
  const tileImage =
    (spare && productImage(spare)) ||
    tiles.find((t) => !arrivalImages.has(t.image))?.image ||
    tiles[0]?.image ||
    null;

  return (
    <>
      {/* Hero: compact, text + framed lifestyle composition */}
      <section
        className="bg-[linear-gradient(180deg,#fff,#edf4fc)]"
        aria-labelledby="hero-title"
      >
        <div className="container grid min-h-[min(480px,64svh)] grid-cols-[1fr_1.1fr] items-center gap-12 py-10 max-[860px]:min-h-0 max-[860px]:grid-cols-1 max-[860px]:gap-6 max-[860px]:py-5">
          <div className="max-[860px]:order-2">
            <Enter>
              <span
                className="mb-4 block h-1 w-10 rounded-full bg-orange"
                aria-hidden="true"
              />
              <h1
                id="hero-title"
                className="editorial text-[clamp(2.125rem,3.9vw,3.375rem)] text-navy"
              >
                Discover Little Things That Make Life Better.
              </h1>
              <p className="mt-4 max-w-md text-base leading-[1.65] text-sub">
                Thoughtful gifts, creative essentials, and everyday favourites —
                all in one place.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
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
                  className="group relative block aspect-[4/3] overflow-hidden rounded-xl bg-navy min-[761px]:aspect-[16/10]"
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
                  className="flex aspect-[4/3] flex-col items-center justify-center gap-1 rounded-xl border min-[761px]:aspect-[16/10] border-navy/20 bg-white text-sm font-semibold text-navy transition-colors hover:border-navy hover:bg-navy hover:text-white"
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
          <div className="flex min-h-[230px] max-w-lg flex-col items-start justify-center px-10 py-8 max-[760px]:min-h-[200px] max-[760px]:px-5 max-[760px]:py-6">
            <h2
              id="promo-title"
              className="editorial text-[clamp(1.75rem,3vw,2.5rem)] text-navy"
            >
              Make every day a little more special
            </h2>
            <p className="mt-2 text-base text-sub">
              Finds for gifting, creating and everyday living.
            </p>
            <Link href="/shop" className={`${button} mt-5`}>
              Shop the Collection <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* New arrivals: layout adapts to how many unseen products there are */}
      {arrivals.length >= 1 && (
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
                  <ProductCard product={p} sizes="(max-width: 560px) 46vw, 240px" />
                </div>
              ))}
            </Carousel>
          ) : arrivals.length === 5 ? (
            <div className={grid5}>
              {arrivals.map((p, i) => (
                <div key={p.id} className={fit(i)}>
                  <ProductCard product={p} />
                </div>
              ))}
            </div>
          ) : arrivals.length === 4 ? (
            <div className="grid grid-cols-4 gap-4 max-[1050px]:grid-cols-2 max-[760px]:gap-3">
              {arrivals.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          ) : (
            <div className={grid5}>
              {arrivals.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
              <DiscoveryTile
                image={tileImage}
                className={TILE_SPAN[arrivals.length]}
                count={complete ? products.length : 0}
                categoryCount={categories.length}
              />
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
    </>
  );
}
