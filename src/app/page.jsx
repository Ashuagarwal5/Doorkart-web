import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Banknote, HeartHandshake, Mail, Phone, Plus, Sparkles, Store } from "lucide-react";
import { getCatalog } from "@/lib/store-api";
import { playStoreUrl } from "@/lib/site-config";
import { money, productImage } from "@/lib/format";
import { CONTACT } from "@/lib/contact";
import { button, buttonOutline, eyebrow } from "@/lib/ui";
import { Enter, Reveal } from "@/components/motion";
import { ProductCard, StoreImage } from "@/components/product-card";
import { Carousel } from "@/components/home-client";

export const metadata = {
  title: { absolute: "Doorkart — Little Things. Beautifully Found." },
  description:
    "Thoughtful gifts, creative stationery, toys and everyday favourites, carefully curated and delivered to your door. Cash on Delivery available.",
  alternates: { canonical: "/" },
};

const WHY = [
  { Icon: Sparkles, title: "Curated everyday finds", text: "A considered range of stationery, gifts and toys, not an endless aisle." },
  { Icon: Store, title: "Easy online shopping", text: "Browse, add to your bag and check out in a few simple steps." },
  { Icon: Banknote, title: "Cash on Delivery", text: "Pay when your order reaches you, where delivery is available." },
  { Icon: HeartHandshake, title: "Helpful support", text: "A real team to write to or call when you need a hand." },
];

// Heading used by every section.
function SectionHead({ id, eyebrowText, title, sub, href, link }) {
  return (
    <div className="mb-10 flex items-end justify-between gap-6 max-[760px]:mb-8 max-[760px]:flex-col max-[760px]:items-start max-[760px]:gap-4">
      <div className="max-w-2xl">
        {eyebrowText && <span className={eyebrow}>{eyebrowText}</span>}
        <h2 id={id} className="display mt-4 text-[clamp(2.1rem,4vw,3.4rem)] text-navy">
          {title}
        </h2>
        {sub && <p className="mt-4 max-w-xl text-base leading-[1.75] text-sub">{sub}</p>}
      </div>
      {href && link && (
        <Link
          href={href}
          className="group inline-flex flex-none items-center gap-2 border-b border-navy pb-1 text-sm font-semibold text-navy hover:border-orange"
        >
          {link} <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-1" />
        </Link>
      )}
    </div>
  );
}

// First product photo of a category (categories themselves carry no photo in the store yet).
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

  const withPhoto = products.filter((p) => p.images.some((i) => i.mediaType !== "VIDEO"));
  const featured = [...products.filter((p) => p.isFeatured), ...products.filter((p) => !p.isFeatured)];
  const arrivals = [...products.filter((p) => p.isNew), ...products.filter((p) => !p.isNew)].slice(0, 10);
  const heroProduct = withPhoto.find((p) => p.isFeatured) || withPhoto[0] || null;
  const showcase = featured.find((p) => p.images.length) || null;
  const showcaseMore = featured.filter((p) => p.id !== showcase?.id).slice(0, 2);
  const storyImages = withPhoto.length >= 4 ? withPhoto.slice(2, 4) : withPhoto.slice(0, 2);

  const catTiles = categories
    .map((c) => ({ ...c, image: categoryImage(c, products) }))
    .filter((c) => c.image)
    .slice(0, 3);

  // "Shop by occasion": only collections that resolve to a real category or page.
  const find = (re) => categories.find((c) => re.test(`${c.slug} ${c.name}`));
  const occasions = [
    { label: "Thoughtful Gifts", c: find(/gift/i) },
    { label: "Creative Essentials", c: find(/stat|office|art|craft|desk/i) },
    { label: "Little Surprises", c: find(/toy|kid|play/i) },
  ]
    .filter((o) => o.c)
    .map((o) => ({ label: o.label, href: `/categories/${o.c.slug}`, image: categoryImage(o.c, products), text: `Shop ${o.c.name.toLowerCase()}` }));
  const fresh = withPhoto.find((p) => !occasions.some((o) => o.image === productImage(p))) || showcase;
  if (fresh) {
    occasions.push({ label: "Everyday Favourites", href: "/shop", image: productImage(fresh), text: "Shop everything" });
  }

  const faqs = [
    { q: "How do I place an order?", a: "Add what you like to your bag, open it, and check out. You don’t need an account to order." },
    { q: "What payment options do you offer?", a: "We currently offer Cash on Delivery, so you pay when your order arrives." },
    { q: "How much is delivery?", a: "Delivery charges depend on your delivery area. Choose your area at checkout and the charge is shown before you place the order." },
    { q: "How can I track my order?", a: "Open the Orders page on this device to see the progress of orders you placed here." },
    ...(playUrl ? [{ q: "Is there a Doorkart app?", a: "Yes. Doorkart is available on Google Play for Android." }] : []),
    { q: "Who do I contact for help with an order?", a: `Write to ${email} or call +91 ${phone}. We’re happy to help.` },
  ];
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };

  return (
    <>
      {/* 1 — Editorial hero */}
      <section className="relative overflow-hidden" aria-labelledby="hero-title">
        <div className="container grid min-h-[min(760px,calc(100svh-130px))] grid-cols-[1.02fr_1fr] items-center gap-12 py-12 max-[900px]:min-h-0 max-[900px]:grid-cols-1 max-[900px]:gap-9 max-[900px]:py-8">
          <div className="max-[900px]:order-2">
            <Enter delay={0.05}>
              <span className={eyebrow}>Stationery · Gifts · Toys</span>
            </Enter>
            <h1 id="hero-title" className="display mt-6 text-[clamp(3rem,7vw,6.25rem)] text-navy">
              <Enter delay={0.12} className="block">Little Things.</Enter>
              <Enter delay={0.24} className="block"><em className="text-blue">Beautifully</em> Found.</Enter>
            </h1>
            <Enter delay={0.38}>
              <p className="mt-7 max-w-[34rem] text-[17px] leading-[1.75] text-sub max-[560px]:text-base">
                Discover thoughtful gifts, creative essentials, and everyday favourites, carefully curated to make every moment a little more special.
              </p>
            </Enter>
            <Enter delay={0.5} className="mt-9 flex flex-wrap gap-3 max-[560px]:flex-col">
              <Link href="/shop" className={button}>Explore Collection <ArrowRight size={17} /></Link>
              <Link href="#story" className={buttonOutline}>Discover Doorkart</Link>
            </Enter>
          </div>

          <Enter delay={0.1} y={0} scale={1.04} fade={false} className="relative max-[900px]:order-1">
            <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] bg-mist max-[900px]:aspect-[5/4] max-[560px]:aspect-square">
              <Image
                src="/assets/hero-bg.webp"
                alt="A styled arrangement of notebooks, pens, a mug, gifts and a teddy bear"
                fill
                priority
                sizes="(max-width: 900px) 100vw, 600px"
                className="object-cover object-[76%_55%]"
              />
            </div>
            {heroProduct && (
              <Link
                href={`/products/${heroProduct.slug}`}
                className="group absolute -bottom-6 -left-8 flex w-[250px] items-center gap-3 rounded-2xl bg-white p-2.5 shadow-lift transition-transform duration-500 ease-soft hover:-translate-y-1 max-[900px]:bottom-4 max-[900px]:left-4 max-[900px]:w-[220px] max-[560px]:w-[200px]"
              >
                <span className="relative size-16 flex-none overflow-hidden rounded-xl bg-soft">
                  <StoreImage className="object-cover" src={productImage(heroProduct)} alt="" sizes="64px" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-navy">{heroProduct.name}</span>
                  <span className="text-sm text-sub">{money(heroProduct.sellingPricePaise)}</span>
                </span>
                <ArrowUpRight size={16} className="ml-auto flex-none text-orange transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
            )}
          </Enter>
        </div>
      </section>

      {(error || demo) && (
        <div className="container mt-6">
          <p role={error ? "alert" : undefined} className={`rounded-xl border px-5 py-4 text-sm leading-[1.7] ${error ? "border-[#efc6bb] bg-[#fff3ef] text-[#8f2f21]" : "border-orange/30 bg-orange-soft text-ink"}`}>
            {error ? <>{error} <Link className="font-semibold underline" href="/shop">Try browsing again</Link></> : "Preview collection: sample products and prices. Purchases are not available yet."}
          </p>
        </div>
      )}

      {/* 2 — Category discovery */}
      {catTiles.length > 0 && (
        <section className="container pt-24 max-[760px]:pt-16" aria-labelledby="cat-title">
          <Reveal>
            <SectionHead
              id="cat-title"
              eyebrowText="Shop by category"
              title="Explore the Little Joys"
              sub="From creative essentials to thoughtful surprises, find something for every moment."
            />
          </Reveal>
          <div
            className={`grid gap-5 max-[760px]:grid-cols-1 ${
              catTiles.length >= 3 ? "grid-cols-[1.25fr_1fr] grid-rows-2 min-[761px]:h-[min(760px,66vw)]" : "grid-cols-2 min-[761px]:h-[460px]"
            }`}
          >
            {catTiles.map((c, i) => (
              <Reveal key={c.id} delay={i * 0.08} className={`min-h-[280px] ${catTiles.length >= 3 && i === 0 ? "row-span-2 max-[760px]:row-span-1" : ""}`}>
                <Link href={`/categories/${c.slug}`} className="group relative block h-full min-h-[280px] overflow-hidden rounded-[1.75rem] bg-navy">
                  <StoreImage
                    className="object-cover transition-transform duration-[1200ms] ease-soft group-hover:scale-[1.06]"
                    src={c.image}
                    alt=""
                    sizes={i === 0 ? "(max-width: 760px) 100vw, 55vw" : "(max-width: 760px) 100vw, 40vw"}
                  />
                  <span className="absolute inset-0 bg-[linear-gradient(180deg,transparent_45%,#031a40d9)]" aria-hidden="true" />
                  <span className="absolute inset-x-7 bottom-7 flex items-end justify-between gap-4 text-white max-[560px]:inset-x-5 max-[560px]:bottom-5">
                    <span>
                      <span className="display block text-[clamp(2rem,3.4vw,3.2rem)]">{c.name}</span>
                      <span className="mt-1 block text-sm text-white/80">Shop {c.name.toLowerCase()}</span>
                    </span>
                    <span className="grid size-12 flex-none place-items-center rounded-full bg-white text-navy transition duration-500 ease-soft group-hover:rotate-45 group-hover:bg-orange" aria-hidden="true">
                      <ArrowUpRight size={20} />
                    </span>
                  </span>
                </Link>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* 3 — Featured products */}
      <section className="container pt-32 max-[760px]:pt-20" aria-labelledby="fav-title">
        <Reveal>
          <SectionHead
            id="fav-title"
            eyebrowText="Our favourites"
            title="Thoughtfully Picked for You"
            sub="Handpicked finds we love, fresh from the Doorkart shelves."
            href="/shop"
            link="Shop all products"
          />
        </Reveal>
        {featured.length === 0 ? (
          <p className="rounded-2xl bg-soft px-6 py-10 text-center text-sub">
            {error || "Fresh finds are on the way."} <Link className="font-semibold text-blue" href="/shop">Visit the shop</Link>
          </p>
        ) : (
          <div className="grid grid-cols-4 gap-x-5 gap-y-10 max-[1050px]:grid-cols-3 max-[760px]:grid-cols-2 max-[760px]:gap-x-3 max-[760px]:gap-y-8">
            {featured.slice(0, 8).map((p, i) => (
              <Reveal key={p.id} delay={(i % 4) * 0.06}>
                <ProductCard product={p} />
              </Reveal>
            ))}
          </div>
        )}
      </section>

      {/* 4 — Brand story */}
      {storyImages.length > 0 && (
        <section id="story" className="container grid grid-cols-2 items-center gap-20 pt-36 max-[900px]:grid-cols-1 max-[900px]:gap-12 max-[760px]:pt-20" aria-labelledby="story-title">
          <Reveal className="relative aspect-[5/6] max-[900px]:aspect-[4/3]">
            <div className="absolute top-0 left-0 h-[78%] w-[72%] overflow-hidden rounded-[1.75rem] bg-soft">
              <StoreImage className="object-cover" src={productImage(storyImages[0])} alt={storyImages[0].name} sizes="(max-width: 900px) 70vw, 36vw" />
            </div>
            {storyImages[1] && (
              <div className="absolute right-0 bottom-0 h-[56%] w-[52%] overflow-hidden rounded-[1.75rem] border-[10px] border-ivory bg-soft">
                <StoreImage className="object-cover" src={productImage(storyImages[1])} alt={storyImages[1].name} sizes="(max-width: 900px) 50vw, 26vw" />
              </div>
            )}
          </Reveal>
          <Reveal delay={0.1}>
            <span className={eyebrow}>Our story</span>
            <h2 id="story-title" className="display mt-5 text-[clamp(2.4rem,4.6vw,4.25rem)] text-navy">
              Made for the Moments <em className="text-blue">That Matter</em>
            </h2>
            <p className="mt-7 max-w-lg text-[17px] leading-[1.85] text-sub">
              Some things are more than everyday essentials. They’re the little details that bring joy, spark creativity, and turn simple moments into memories. At Doorkart, we bring those discoveries together in one thoughtful place.
            </p>
            <Link href="/contact" className={`${buttonOutline} mt-9`}>Explore Our Story <ArrowRight size={17} /></Link>
          </Reveal>
        </section>
      )}

      {/* 5 — New arrivals */}
      {arrivals.length > 0 && (
        <section className="container pt-36 max-[760px]:pt-20" aria-labelledby="new-title">
          <Reveal>
            <SectionHead id="new-title" eyebrowText="New in" title="Just Landed" sub="Fresh finds worth making room for." href="/shop?new=true" link="See what’s new" />
          </Reveal>
          <Carousel label="New arrivals">
            {arrivals.map((p) => (
              <div key={p.id} className="w-[calc((100%-60px)/4)] min-w-[220px] flex-none snap-start max-[560px]:w-[68%]">
                <ProductCard product={p} sizes="(max-width: 560px) 70vw, 300px" />
              </div>
            ))}
          </Carousel>
        </section>
      )}

      {/* 6 — Shop by occasion */}
      {occasions.length >= 2 && (
        <section className="container pt-28 max-[760px]:pt-20" aria-labelledby="occ-title">
          <Reveal>
            <SectionHead id="occ-title" eyebrowText="Shop by occasion" title="Something for Every Occasion" />
          </Reveal>
          <ul className={`grid gap-4 max-[900px]:grid-cols-2 max-[480px]:grid-cols-1 ${occasions.length === 4 ? "grid-cols-4" : occasions.length === 3 ? "grid-cols-3" : "grid-cols-2"}`}>
            {occasions.map((o, i) => (
              <li key={o.label}>
                <Reveal delay={i * 0.07} className="h-full">
                  <Link href={o.href} className="group relative block aspect-[3/4] overflow-hidden rounded-3xl bg-navy max-[900px]:aspect-[4/5]">
                    {o.image && (
                      <StoreImage className="object-cover transition-transform duration-[1200ms] ease-soft group-hover:scale-[1.07]" src={o.image} alt="" sizes="(max-width: 900px) 50vw, 25vw" />
                    )}
                    <span className="absolute inset-0 bg-[linear-gradient(180deg,transparent_50%,#031a40e6)]" aria-hidden="true" />
                    <span className="absolute inset-x-5 bottom-5 text-white">
                      <span className="display block text-[clamp(1.6rem,2.2vw,2.1rem)] leading-[1.05]">{o.label}</span>
                      <span className="mt-2 inline-flex items-center gap-1.5 text-sm text-white/85">
                        {o.text} <ArrowRight size={14} className="transition-transform duration-300 group-hover:translate-x-1" />
                      </span>
                    </span>
                  </Link>
                </Reveal>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 7 — Promotional banner (no invented offers) */}
      <section className="mt-32 max-[760px]:mt-20" aria-labelledby="promo-title">
        <div className="relative isolate overflow-hidden bg-[#fbf3ea]">
          <Image src="/assets/gift-banner-wide-2.webp" alt="" fill sizes="100vw" className="-z-10 object-cover object-[78%_50%] max-[900px]:object-[85%_50%]" />
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#fbf3eaee_0%,#fbf3eacc_35%,transparent_65%)] max-[900px]:bg-[linear-gradient(180deg,#fbf3eaf2_0%,#fbf3ead9_55%,#fbf3ea66_100%)]" />
          <div className="container py-28 max-[900px]:py-20">
            <Reveal className="max-w-xl">
              <h2 id="promo-title" className="display text-[clamp(2.4rem,4.8vw,4.5rem)] text-navy">Make Every Day a Little More Special.</h2>
              <p className="mt-5 max-w-md text-base leading-[1.8] text-sub">Explore thoughtfully selected finds for gifting, creating, and everyday living.</p>
              <Link href="/shop" className={`${button} mt-8`}>Shop the Collection <ArrowRight size={17} /></Link>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 8 — Why Doorkart */}
      <section className="container pt-28 max-[760px]:pt-20" aria-labelledby="why-title">
        <Reveal><SectionHead id="why-title" eyebrowText="Why Doorkart" title="Easy, Thoughtful, Dependable" /></Reveal>
        <ul className="grid grid-cols-4 gap-x-8 gap-y-10 border-t border-line pt-10 max-[1050px]:grid-cols-2 max-[560px]:grid-cols-1">
          {WHY.map(({ Icon, title, text }, i) => (
            <li key={title}>
              <Reveal delay={i * 0.06}>
                <Icon size={28} strokeWidth={1.4} className="text-blue" aria-hidden="true" />
                <h3 className="mt-5 text-[17px] font-semibold text-navy">{title}</h3>
                <p className="mt-2 text-[15px] leading-[1.75] text-sub">{text}</p>
              </Reveal>
            </li>
          ))}
        </ul>
      </section>

      {/* 9 — Editorial product showcase */}
      {showcase && (
        <section className="container pt-32 max-[760px]:pt-20" aria-labelledby="edit-title">
          <div className="grid grid-cols-[1.15fr_1fr] gap-14 max-[900px]:grid-cols-1 max-[900px]:gap-10">
            <Reveal>
              <Link href={`/products/${showcase.slug}`} className="group relative block aspect-[4/5] overflow-hidden rounded-[2rem] bg-soft max-[900px]:aspect-[4/3]">
                <StoreImage className="object-cover transition-transform duration-[1400ms] ease-soft group-hover:scale-[1.04]" src={productImage(showcase)} alt={showcase.images[0]?.altText || showcase.name} sizes="(max-width: 900px) 100vw, 650px" />
                <span className="absolute bottom-5 left-5 rounded-full bg-white px-4 py-2 text-sm font-semibold text-navy">{showcase.name} · {money(showcase.sellingPricePaise)}</span>
              </Link>
            </Reveal>
            <Reveal delay={0.1} className="flex flex-col justify-center">
              <span className={eyebrow}>The edit</span>
              <h2 id="edit-title" className="display mt-5 text-[clamp(2.2rem,4vw,3.6rem)] text-navy">Discover Your Next <em className="text-blue">Favourite</em></h2>
              <p className="mt-5 max-w-md text-base leading-[1.8] text-sub">
                {showcase.description ? `${showcase.description.slice(0, 140)}${showcase.description.length > 140 ? "…" : ""}` : "A closer look at something we think you’ll love."}
              </p>
              {showcaseMore.length > 0 && (
                <div className="mt-9 grid grid-cols-2 gap-4">
                  {showcaseMore.map((p) => <ProductCard key={p.id} product={p} sizes="(max-width: 900px) 45vw, 22vw" />)}
                </div>
              )}
              <Link href={`/products/${showcase.slug}`} className={`${button} mt-9 self-start`}>View this find <ArrowRight size={17} /></Link>
            </Reveal>
          </div>
        </section>
      )}

      {/* 10 — FAQ + contact (no newsletter service exists, so no fake sign-up form) */}
      <section className="container pt-32 max-[760px]:pt-20" aria-labelledby="faq-title">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema).replace(/</g, "\\u003c") }} />
        <div className="grid grid-cols-[0.8fr_1.2fr] gap-16 max-[900px]:grid-cols-1 max-[900px]:gap-10">
          <Reveal>
            <span className={eyebrow}>Good to know</span>
            <h2 id="faq-title" className="display mt-5 text-[clamp(2.2rem,4vw,3.4rem)] text-navy">Questions, answered.</h2>
            <p className="mt-5 text-base leading-[1.8] text-sub">Can’t find what you need? We’re happy to help.</p>
            <div className="mt-6 grid gap-2.5 text-[15px] font-medium text-navy">
              <a className="inline-flex items-center gap-2.5 hover:text-blue" href={`mailto:${email}`}><Mail size={17} className="text-orange" /> {email}</a>
              <a className="inline-flex items-center gap-2.5 hover:text-blue" href={`tel:+91${phone}`}><Phone size={17} className="text-orange" /> +91 {phone}</a>
            </div>
          </Reveal>
          <Reveal delay={0.08}>
            <div className="divide-y divide-line border-y border-line">
              {faqs.map((f) => (
                <details className="group" name="faq" key={f.q}>
                  <summary className="flex list-none items-center justify-between gap-4 py-5 text-[17px] font-medium text-navy [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <Plus className="flex-none text-orange transition-transform duration-300 group-open:rotate-45" size={20} aria-hidden="true" />
                  </summary>
                  <p className="max-w-xl pb-5 text-[15px] leading-[1.8] text-sub group-open:animate-fq-open">{f.a}</p>
                </details>
              ))}
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
