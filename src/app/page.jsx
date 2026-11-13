import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Banknote, HeartHandshake, Mail, Phone, Plus, Sparkles, Store } from "lucide-react";
import { getCatalog } from "@/lib/store-api";
import { playStoreUrl } from "@/lib/site-config";
import { productImage } from "@/lib/format";
import { CONTACT } from "@/lib/contact";
import { button, buttonOutline } from "@/lib/ui";
import { Enter, Reveal } from "@/components/motion";
import { ProductCard, StoreImage } from "@/components/product-card";
import { Carousel } from "@/components/home-client";

export const metadata = {
  title: { absolute: "Doorkart — Gifts, Stationery & Toys Delivered to Your Door" },
  description:
    "Thoughtful gifts, creative stationery, toys and everyday favourites in one place. Cash on Delivery available.",
  alternates: { canonical: "/" },
};

const WHY = [
  { Icon: Sparkles, title: "Curated finds", text: "A considered range, not an endless aisle." },
  { Icon: Store, title: "Easy shopping", text: "Browse, add to bag and check out in minutes." },
  { Icon: Banknote, title: "Cash on Delivery", text: "Pay when your order arrives." },
  { Icon: HeartHandshake, title: "Helpful support", text: "A real team to call or write to." },
];

// Show only complete rows of a 5 / 4 / 3 / 2 column grid (1280+, 1051-1279, 761-1050, up to 760).
const fit = (i) =>
  i < 3 ? "" : i === 3 ? "min-[761px]:max-[1050px]:hidden" : i === 4 ? "hidden min-[1281px]:block" : "hidden";

const section = "mt-12 max-[760px]:mt-9";

function Head({ id, title, sub, href, link }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <div>
        <h2 id={id} className="display text-[clamp(1.5rem,2.4vw,2rem)] text-navy">{title}</h2>
        {sub && <p className="mt-1 text-sm text-sub">{sub}</p>}
      </div>
      {href && link && (
        <Link href={href} className="group inline-flex flex-none items-center gap-1.5 text-sm font-semibold text-navy hover:text-blue">
          {link} <ArrowRight size={15} className="transition-transform duration-300 group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}

function categoryImage(category, products) {
  if (category.imageUrl) return category.imageUrl;
  const match = products.find((p) => p.category.slug === category.slug && p.images.length);
  return match ? productImage(match) : null;
}

export default async function Home() {
  const { products, categories, demo, error, shop } = await getCatalog();
  const playUrl = playStoreUrl();
  const email = shop?.email || CONTACT.email;
  const phone = shop?.phone || CONTACT.phone;

  const featured = products.filter((p) => p.isFeatured).slice(0, 5);
  const featuredIds = new Set(featured.map((p) => p.id));
  const fillFeatured = featured.length < 5 ? [...featured, ...products.filter((p) => !featuredIds.has(p.id))].slice(0, 5) : featured;
  const arrivals = [...products.filter((p) => p.isNew), ...products.filter((p) => !p.isNew)].slice(0, 10);
  const used = new Set([...fillFeatured, ...arrivals].map((p) => p.id));

  // Curated collections: unseen products from the first categories that still have some.
  const collections = categories
    .map((c) => ({ c, items: products.filter((p) => p.category.slug === c.slug && !used.has(p.id)).slice(0, 5) }))
    .filter((x) => x.items.length >= 2)
    .slice(0, 2);

  const tiles = categories.map((c) => ({ ...c, image: categoryImage(c, products) })).filter((c) => c.image).slice(0, 12);
  const storyProduct = products.find((p) => !used.has(p.id) && p.images.length) || null;

  const faqs = [
    { q: "How do I place an order?", a: "Add what you like to your bag and check out. You don’t need an account to order." },
    { q: "What payment options do you offer?", a: "We currently offer Cash on Delivery, so you pay when your order arrives." },
    { q: "How much is delivery?", a: "Delivery charges depend on your area. Choose it at checkout and the charge is shown before you place the order." },
    { q: "How can I track my order?", a: "Open the Orders page on this device to see the progress of orders you placed here." },
    ...(playUrl ? [{ q: "Is there a Doorkart app?", a: "Yes. Doorkart is available on Google Play for Android." }] : []),
    { q: "Who do I contact for help?", a: `Write to ${email} or call +91 ${phone}. We’re happy to help.` },
  ];
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };

  return (
    <>
      {/* Hero: compact two-column band */}
      <section className="bg-[linear-gradient(180deg,#fff,#edf4fc)]" aria-labelledby="hero-title">
        <div className="container grid min-h-[min(460px,60svh)] grid-cols-[1fr_1.05fr] items-center gap-10 py-8 max-[860px]:min-h-0 max-[860px]:grid-cols-1 max-[860px]:gap-6 max-[860px]:py-6">
          <div className="max-[860px]:order-2">
            <Enter>
              <h1 id="hero-title" className="display text-[clamp(2rem,3.9vw,3.25rem)] text-navy">
                Discover Little Things That Make Life Better.
              </h1>
              <p className="mt-4 max-w-md text-base leading-[1.65] text-sub">
                Thoughtful gifts, creative essentials, and everyday favourites — all in one place.
              </p>
              <div className="mt-6 flex flex-wrap gap-3 max-[420px]:flex-col">
                <Link href="/shop" className={button}>Shop Now <ArrowRight size={16} /></Link>
                <Link href="/categories" className={buttonOutline}>Explore Collections</Link>
              </div>
            </Enter>
          </div>
          <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-mist shadow-soft max-[860px]:order-1 max-[860px]:aspect-[16/9]">
            <Image
              src="/assets/hero-bg.webp"
              alt="Notebooks, pens, a mug, gifts and a teddy bear arranged on pastel stands"
              fill
              priority
              sizes="(max-width: 860px) 100vw, 640px"
              className="object-cover object-[80%_60%] max-[860px]:object-[82%_60%]"
            />
          </div>
        </div>
      </section>

      {(error || demo) && (
        <div className="container mt-4">
          <p role={error ? "alert" : undefined} className={`rounded-xl border px-4 py-3 text-sm ${error ? "border-[#efc6bb] bg-[#fff3ef] text-[#8f2f21]" : "border-orange/30 bg-orange-soft text-ink"}`}>
            {error ? <>{error} <Link className="font-semibold underline" href="/shop">Try browsing again</Link></> : "Preview collection: sample products and prices. Purchases are not available yet."}
          </p>
        </div>
      )}

      {/* Category discovery: scales with the number of categories */}
      {tiles.length > 0 && (
        <section className={`container ${section}`} aria-labelledby="cat-title">
          <Head id="cat-title" title="Shop by Category" sub="Find something for every moment." href="/categories" link="All categories" />
          <ul className="flex snap-x gap-3 overflow-x-auto pb-1 [scrollbar-width:none] min-[761px]:grid min-[761px]:grid-cols-[repeat(auto-fit,minmax(190px,1fr))] min-[761px]:gap-4 min-[761px]:overflow-visible [&::-webkit-scrollbar]:hidden">
            {tiles.map((c) => (
              <li key={c.id} className="w-[38%] min-w-[130px] flex-none snap-start min-[761px]:w-auto">
                <Link href={`/categories/${c.slug}`} className="group block">
                  <span className="relative block aspect-[4/3] overflow-hidden rounded-xl bg-soft min-[761px]:aspect-[2/1]">
                    <StoreImage className="object-cover transition-transform duration-500 ease-soft group-hover:scale-[1.05]" src={c.image} alt="" sizes="(max-width: 760px) 40vw, 180px" />
                  </span>
                  <span className="mt-2 flex items-center justify-between gap-2 text-sm font-semibold text-navy">
                    <span className="truncate">{c.name}</span>
                    <ArrowRight size={14} className="flex-none text-orange transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Featured products */}
      <section className={`container ${section}`} aria-labelledby="fav-title">
        <Head id="fav-title" title="Featured Products" sub="Handpicked favourites from the Doorkart shelves." href="/shop" link="Shop all" />
        {fillFeatured.length === 0 ? (
          <p className="rounded-xl bg-soft px-5 py-8 text-center text-sm text-sub">
            {error || "Fresh finds are on the way."} <Link className="font-semibold text-blue" href="/shop">Visit the shop</Link>
          </p>
        ) : (
          <div className="grid grid-cols-5 gap-4 max-[1280px]:grid-cols-4 max-[1050px]:grid-cols-3 max-[760px]:grid-cols-2 max-[760px]:gap-3">
            {fillFeatured.map((p, i) => (
              <div key={p.id} className={fit(i)}><ProductCard product={p} priority={i < 4} /></div>
            ))}
          </div>
        )}
      </section>

      {/* Compact promotional banner (no invented offers) */}
      <section className={`container ${section}`} aria-labelledby="promo-title">
        <div className="relative isolate overflow-hidden rounded-2xl bg-[#fbf3ea]">
          <Image src="/assets/gift-banner-wide-2.webp" alt="" fill sizes="(max-width: 1280px) 100vw, 1280px" className="-z-10 object-cover object-[78%_55%]" />
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#fbf3eaf2_0%,#fbf3eac4_40%,transparent_70%)] max-[760px]:bg-[linear-gradient(90deg,#fbf3eaf5,#fbf3eadd)]" />
          <div className="flex min-h-[170px] max-w-md flex-col items-start justify-center px-8 py-7 max-[760px]:px-5">
            <h2 id="promo-title" className="display text-[clamp(1.4rem,2.4vw,2rem)] text-navy">Make Every Day a Little More Special</h2>
            <p className="mt-1.5 text-sm text-sub">Thoughtfully selected finds for gifting, creating and everyday living.</p>
            <Link href="/shop" className={`${button} mt-4`}>Shop the Collection <ArrowRight size={16} /></Link>
          </div>
        </div>
      </section>

      {/* New arrivals */}
      {arrivals.length > 0 && (
        <section className={`container ${section}`} aria-labelledby="new-title">
          <Head id="new-title" title="New Arrivals" sub="Fresh finds worth making room for." href="/shop?new=true" link="See all new" />
          <Carousel label="New arrivals">
            {arrivals.map((p) => (
              <div key={p.id} className="w-[calc((100%-64px)/5)] min-w-[170px] flex-none snap-start max-[560px]:w-[46%] max-[560px]:min-w-0">
                <ProductCard product={p} sizes="(max-width: 560px) 46vw, 240px" />
              </div>
            ))}
          </Carousel>
        </section>
      )}

      {/* Curated collections from real categories */}
      {collections.map(({ c, items }) => (
        <section key={c.id} className={`container ${section}`} aria-label={`${c.name} collection`}>
          <Head title={`More in ${c.name}`} href={`/categories/${c.slug}`} link={`View all ${c.name}`} />
          <div className="grid grid-cols-5 gap-4 max-[1280px]:grid-cols-4 max-[1050px]:grid-cols-3 max-[760px]:grid-cols-2 max-[760px]:gap-3">
            {items.map((p, i) => (
              <div key={p.id} className={fit(i)}><ProductCard product={p} /></div>
            ))}
          </div>
        </section>
      ))}

      {/* Short brand story */}
      <section id="story" className={`container ${section}`} aria-labelledby="story-title">
        <div className="grid grid-cols-[1fr_auto] items-center gap-8 rounded-2xl bg-mist p-6 max-[760px]:grid-cols-1 max-[760px]:p-5 min-[761px]:px-10">
          <div className="max-w-xl">
            <h2 id="story-title" className="display text-[clamp(1.5rem,2.4vw,2rem)] text-navy">Made for the Moments That Matter</h2>
            <p className="mt-2 text-[15px] leading-[1.7] text-sub">
              Some things are more than everyday essentials. They’re the little details that bring joy, spark creativity, and turn simple moments into memories. At Doorkart, we bring those discoveries together in one thoughtful place.
            </p>
            <Link href="/about" className={`${buttonOutline} mt-4`}>About Doorkart <ArrowRight size={16} /></Link>
          </div>
          {storyProduct && (
            <div className="relative aspect-[4/3] w-[300px] overflow-hidden rounded-xl bg-white max-[760px]:hidden">
              <StoreImage className="object-cover" src={productImage(storyProduct)} alt={storyProduct.name} sizes="300px" />
            </div>
          )}
        </div>
      </section>

      {/* Why Doorkart */}
      <section className={`container ${section}`} aria-label="Why shop with Doorkart">
        <ul className="grid grid-cols-4 gap-4 rounded-2xl border border-line bg-white p-4 max-[900px]:grid-cols-2 max-[480px]:grid-cols-1">
          {WHY.map(({ Icon, title, text }) => (
            <li key={title} className="flex items-start gap-3 p-2">
              <Icon size={22} strokeWidth={1.5} className="mt-0.5 flex-none text-blue" aria-hidden="true" />
              <div>
                <h3 className="text-sm font-semibold text-navy">{title}</h3>
                <p className="mt-0.5 text-[13px] leading-[1.5] text-sub">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* FAQ + contact */}
      <section className={`container ${section}`} aria-labelledby="faq-title">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema).replace(/</g, "\\u003c") }} />
        <div className="grid grid-cols-[0.7fr_1.3fr] gap-10 max-[860px]:grid-cols-1 max-[860px]:gap-5">
          <div>
            <h2 id="faq-title" className="display text-[clamp(1.5rem,2.4vw,2rem)] text-navy">Questions, answered</h2>
            <p className="mt-1.5 text-sm text-sub">Can’t find what you need? We’re happy to help.</p>
            <div className="mt-4 grid gap-2 text-sm font-medium text-navy">
              <a className="inline-flex items-center gap-2 hover:text-blue" href={`mailto:${email}`}><Mail size={16} className="text-orange" /> {email}</a>
              <a className="inline-flex items-center gap-2 hover:text-blue" href={`tel:+91${phone}`}><Phone size={16} className="text-orange" /> +91 {phone}</a>
            </div>
          </div>
          <div className="divide-y divide-line border-y border-line">
            {faqs.map((f) => (
              <details className="group" name="faq" key={f.q}>
                <summary className="flex list-none items-center justify-between gap-4 py-3.5 text-[15px] font-medium text-navy [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <Plus className="flex-none text-orange transition-transform duration-300 group-open:rotate-45" size={18} aria-hidden="true" />
                </summary>
                <p className="max-w-xl pb-4 text-sm leading-[1.7] text-sub group-open:animate-fq-open">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
