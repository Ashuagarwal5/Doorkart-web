import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  ChevronRight,
  Banknote,
  Bell,
  Download,
  Gem,
  Gift,
  Heart,
  Mail,
  PackageCheck,
  PackageSearch,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Truck,
  Wallet,
} from "lucide-react";
import { getCatalog } from "@/lib/store-api";
import { playStoreUrl } from "@/lib/site-config";
import { money, productImage } from "@/lib/format";
import { CONTACT } from "@/lib/contact";
import { pillLight, pillNavy, spotlight } from "@/lib/ui";
import { Reveal } from "@/components/motion";
import { ProductCard, StoreImage } from "@/components/product-card";
import { FeaturedProduct, HomeEffects, PinnedCarousel } from "@/components/home-client";

// ---- Static content for the sections below ----

const HERO_FEATURES = [
  { icon: Truck, label: "Fast Delivery", tone: "bg-[#ffe9db] text-[#f26a1b]" },
  { icon: Gift, label: "Wide Selection", tone: "bg-[#dcebff] text-[#1d6fe0]" },
  { icon: ShieldCheck, label: "Quality Products", tone: "bg-[#dcf5e6] text-[#1f9d55]" },
  { icon: Heart, label: "Gifts for Every Occasion", tone: "bg-[#ffe0ea] text-[#e8457a]" },
];

const MARQUEE_WORDS = [
  "Good Things",
  "Great Finds",
  "Right at Your Door",
  "Thoughtful Gifts",
  "Everyday Essentials",
  "Shop Smarter",
];

const BENTO_KICKERS = ["Thoughtful picks", "Made for you", "Everyday finds"];
// Grid placement of each bento card (index = card position); mobile stacks them in one column.
const BENTO_CELLS = [
  "col-span-7 row-span-2",
  "col-span-5",
  "col-span-5",
  "col-span-6",
  "col-span-6",
];

// "Why Choose" cards: every class is written out so Tailwind can find it.
const WHY_CARDS = [
  { Icon: Gift, title: "Curated Collection", text: "Handpicked stationery and unique gifts", card: "bg-[linear-gradient(160deg,#ffe3ea,#fff2f5)]", circle: "bg-[#ffc9d6]/80 text-[#f43f7a]", heading: "text-[#c81e5b]", dash: "bg-[#f43f7a]" },
  { Icon: Truck, title: "Doorstep Delivery", text: "Fast and reliable delivery to your area", card: "bg-[linear-gradient(160deg,#dfecff,#f1f7ff)]", circle: "bg-[#c4dcff]/80 text-[#1d5fd6]", heading: "text-[#1d5fd6]", dash: "bg-[#3b82f6]" },
  { Icon: Gem, title: "Premium Quality", text: "Only the best, always", card: "bg-[linear-gradient(160deg,#ffefc4,#fff8e5)]", circle: "bg-[#ffe09a]/80 text-[#f26a1b]", heading: "text-[#f26a1b]", dash: "bg-[#f5a623]" },
  { Icon: ShieldCheck, title: "Safe & Secure", text: "Hassle-free shopping with Cash on Delivery", card: "bg-[linear-gradient(160deg,#dcf5e3,#effaf2)]", circle: "bg-[#bfebcb]/80 text-[#1b8a46]", heading: "text-[#176b3a]", dash: "bg-[#22a45d]" },
];

const HOW_STEPS = [
  { Icon: Search, image: "/assets/how-browse.webp", title: "Browse", text: "Explore our wide range of products", circle: "bg-[#f43f7a]", heading: "text-[#c81e5b]" },
  { Icon: ShoppingCart, image: "/assets/how-cart.webp", title: "Add to Cart", text: "Choose your favourites and place an order", circle: "bg-[#1d6fe0]", heading: "text-[#1d5fd6]" },
  { Icon: Wallet, image: "/assets/how-pay.webp", title: "Pay on Delivery", text: "Pay in cash when your order arrives", circle: "bg-[#f5a623]", heading: "text-[#f26a1b]" },
  { Icon: PackageCheck, image: "/assets/how-delivery.webp", title: "Get it Delivered", text: "Sit back and enjoy your products at your doorstep", circle: "bg-[#22a45d]", heading: "text-[#176b3a]" },
];

// Customer reviews are not available from the store API yet, so this shows verified platform facts instead.
const TRUST_POINTS = [
  { Icon: BadgeCheck, label: "Live catalogue", text: "Products and prices come straight from our store." },
  { Icon: Banknote, label: "Cash on Delivery", text: "Pay when your order reaches you." },
  { Icon: Truck, label: "Area-based delivery", text: "Charges shown before you place an order." },
  { Icon: PackageSearch, label: "Track your order", text: "Check progress any time from Orders." },
];

// Shared classes
const section = "container pt-16 pb-2 max-[760px]:pt-12";
const sectionTitle =
  "text-[length:clamp(26px,3.2vw,40px)] leading-[1.12] font-bold tracking-[-0.03em]";

// Section heading used by every section. Words slide up as it scrolls into view (see .word-up in globals.css).
function SectionHead({ id, eyebrow, title, sub, href, link, center = false, light = false, compact = false }) {
  return (
    <div
      className={`flex items-end justify-between gap-6 max-[760px]:flex-col max-[760px]:items-start max-[760px]:gap-3.5 ${
        compact ? "mb-[26px]" : "mb-[38px] max-[760px]:mb-[26px]"
      } ${center ? "justify-center text-center max-[760px]:items-center" : ""}`}
    >
      <div>
        {eyebrow && (
        <span
          className={`inline-flex items-center gap-2.5 rounded-full py-1.5 pr-3.5 pl-2.5 text-[12.5px] font-extrabold tracking-[1.4px] uppercase ${
            light ? "bg-[#ffffff18] text-[#ffb473]" : "bg-orange-soft text-[#c24a00]"
          }`}
        >
          <i
            className="size-2 animate-ping-soft rounded-full bg-orange shadow-[0_0_0_0_#ff6b1a80]"
            aria-hidden="true"
          />
          {eyebrow}
        </span>
        )}
        <h2 id={id} className={`${eyebrow ? "mt-4" : ""} ${sectionTitle} ${light ? "text-white" : "text-navy"}`}>
          {title.split(" ").map((word, i) => (
            <span key={i}>
              <span className="-mb-[0.1em] inline-block overflow-hidden pb-[0.1em] align-top">
                <span className="word-up inline-block" style={{ "--i": i }}>
                  {word}
                </span>
              </span>{" "}
            </span>
          ))}
        </h2>
        {sub && <p className="mt-3.5 max-w-[760px] text-base leading-[1.6] text-sub">{sub}</p>}
      </div>
      {href && link && (
        <Link
          className="inline-flex flex-none items-center gap-2 rounded-full border-[1.5px] border-[#1d6fe0] bg-white px-6 py-2.5 font-bold text-[#1d6fe0] transition duration-[250ms] ease-soft hover:-translate-y-0.5 hover:bg-[#1d6fe0] hover:text-white"
          href={href}
        >
          {link} <ChevronRight size={17} />
        </Link>
      )}
    </div>
  );
}

export default async function Home() {
  const { products, categories, demo, error, shop } = await getCatalog();
  const playUrl = playStoreUrl();
  const email = shop?.email || CONTACT.email;
  const phone = shop?.phone || CONTACT.phone;

  // Trending: featured products first, then the rest.
  const trending = [
    ...products.filter((p) => p.isFeatured),
    ...products.filter((p) => !p.isFeatured),
  ].slice(0, 12);

  const trendHead = (
    <>
      <SectionHead
        id="trend-title"
        title="Best Sellers"
        sub="Customer favourites, ready to brighten your day."
        href="/shop"
        link="View All Products"
      />
      {demo && (
        <p className="-mt-3 mb-[23px] text-sm tracking-[0.5px] text-muted">
          PREVIEW COLLECTION · Sample products and prices. Purchases are not available yet.
        </p>
      )}
    </>
  );

  // Bento grid: up to 3 category cards, a "New Arrivals" card, and a "Shop All" card.
  const arrivals = products.filter((p) => p.isNew);
  const bentoCards = categories
    .filter((c) => c.imageUrl)
    .slice(0, 3)
    .map((c, i) => ({
      key: c.id,
      href: `/categories/${c.slug}`,
      kicker: BENTO_KICKERS[i],
      title: c.name,
      text: c.description || "Discover something for you.",
      image: c.imageUrl,
      alt: c.name,
    }));
  if (arrivals.length) {
    bentoCards.splice(Math.min(1, bentoCards.length), 0, {
      key: "new",
      href: "/shop?new=true",
      kicker: "Just in",
      title: "New Arrivals",
      text: "Fresh finds, freshly listed.",
      image: productImage(arrivals[0]),
      alt: arrivals[0].name,
    });
  }
  const spare = products.find((p) => !bentoCards.some((c) => c.image === productImage(p)));
  if (bentoCards.length < 5 && spare) {
    bentoCards.push({
      key: "shop",
      href: "/shop",
      kicker: "The whole collection",
      title: "Shop All Finds",
      text: "Browse everything in one place.",
      image: productImage(spare),
      alt: spare.name,
    });
  }
  const bento = bentoCards.slice(0, 5);

  // Gift banner button goes to the gift category when the store has one.
  const giftCategory = categories.find((c) => /gift/i.test(`${c.slug} ${c.name}`));

  // App download phone mock-up shows up to 4 products that have a picture.
  const appProducts = products
    .filter((p) => p.images.some((i) => i.mediaType !== "VIDEO"))
    .slice(0, 4);

  // FAQ (also rendered as FAQPage structured data for search engines).
  const faqs = [
    { q: "How do I place an order?", a: "Add what you like to your bag, open it, and check out. You don’t need an account to order." },
    { q: "What payment options do you offer?", a: "We currently offer Cash on Delivery, so you pay when your order arrives." },
    { q: "How much is delivery?", a: "Delivery charges depend on your delivery area. Choose your area at checkout and the charge is shown before you place the order." },
    { q: "How can I track my order?", a: "Open the Orders page on this device to see the progress of orders you placed here." },
    ...(playUrl
      ? [{ q: "Is there a DoorKart app?", a: "Yes. DoorKart is available on Google Play for Android. Use the download button on this page." }]
      : []),
    { q: "Who do I contact for help with an order?", a: `Write to ${email} or call +91 ${phone}. We’re happy to help.` },
  ];
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  return (
    <>
      <HomeEffects />

      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-[#7fc4f5]" aria-labelledby="hero-title">
        <Image
          className="-z-20 object-cover object-[70%_center] max-[860px]:object-[78%_center]"
          src="/assets/hero-bg.webp"
          alt=""
          fill
          priority
          sizes="100vw"
        />
        <div
          className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(255,255,255,0.55)_0%,rgba(255,255,255,0.25)_38%,transparent_58%)] max-[860px]:bg-[linear-gradient(180deg,rgba(255,255,255,0.82)_0%,rgba(255,255,255,0.6)_55%,rgba(255,255,255,0.2)_100%)]"
          aria-hidden="true"
        />
        <div className="mx-auto flex min-h-[max(520px,calc(100svh-77px))] w-[min(1320px,calc(100%-48px))] items-center py-14 max-[860px]:min-h-[max(560px,calc(100svh-67px))] max-[860px]:w-[calc(100%-32px)] max-[860px]:pt-10 max-[860px]:pb-11">
          <div className="max-w-[720px]">
            <h1
              id="hero-title"
              className="text-[length:clamp(36px,4.2vw,62px)] leading-[1.08] font-extrabold tracking-[-0.03em] text-dk-navy"
            >
              Beautiful
              <span className="block text-dk-orange"> Stationery &amp; Gifts,</span>
              Delivered to Your Door
            </h1>
            <p className="mt-[22px] max-w-[520px] text-[length:clamp(15px,1.25vw,18px)] leading-[1.6] font-medium text-[#24365f]">
              Curated stationery, gift items, office supplies, notebooks, pens, planners, art
              supplies, and everyday essentials and thoughtful gifts &mdash; all in one place.
            </p>
            <Link
              className="mt-7 inline-flex h-[54px] items-center gap-2.5 rounded-full bg-dk-orange px-8 text-base font-bold text-white shadow-[0_12px_28px_rgba(242,106,27,0.35)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_34px_rgba(242,106,27,0.45)]"
              href="/shop"
            >
              Order Now <ArrowRight size={18} />
            </Link>
            <ul className="mt-10 grid max-w-[560px] grid-cols-4 gap-4 max-[860px]:gap-2">
              {HERO_FEATURES.map(({ icon: Icon, label, tone }) => (
                <li
                  key={label}
                  className="flex flex-col items-center gap-2 text-center text-[13px] leading-tight font-bold text-dk-navy max-[860px]:text-xs"
                >
                  <span
                    className={`grid size-[52px] place-items-center rounded-full max-[860px]:size-[46px] ${tone}`}
                  >
                    <Icon size={22} aria-hidden="true" />
                  </span>
                  {label}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {error && (
        <div
          className="container mb-6 rounded-lg border border-[#efcfc5] bg-[#fff3ef] px-[19px] py-[15px] text-sm leading-[1.8] text-[#9b392a]"
          role="alert"
        >
          {error} <Link href="/shop">Try browsing again →</Link>
        </div>
      )}

      {/* Marquee */}
      {/* <div
        className="group -mx-[2%] mt-7  overflow-hidden bg-navy py-[22px] text-white  max-[760px]:mt-[18px] max-[760px]:py-2.5"
        aria-hidden="true"
      >
        <div className="flex w-max animate-marquee group-hover:[animation-play-state:paused]">
          {[0, 1].map((copy) => (
            <div className="flex flex-none" key={copy}>
              {MARQUEE_WORDS.map((word) => (
                <span
                  className="inline-flex items-center gap-7 pr-7 text-[length:clamp(20px,2.6vw,30px)] font-bold tracking-[-0.03em] whitespace-nowrap even:text-transparent even:[-webkit-text-stroke:1.5px_#ffffffb0]"
                  key={word}
                >
                  {word}
                  <i className="animate-[spin-slow_6s_linear_infinite] text-orange not-italic" aria-hidden="true">
                    ✳
                  </i>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div> */}

      {/* Trending products */}
      <section className={section} aria-labelledby="trend-title">
        {trending.length < 2 && trendHead}
        {trending.length === 0 ? (
          <div
            className="rounded-3xl bg-soft px-6 py-9 text-center text-sub [&_a]:font-bold [&_a]:text-blue"
            role={error ? "alert" : undefined}
          >
            {error || "Fresh finds are on the way. The catalogue will appear here."}{" "}
            <Link href="/shop">{error ? "Try browsing again →" : "Visit the shop →"}</Link>
          </div>
        ) : trending.length === 1 ? (
          <Reveal>
            <FeaturedProduct product={trending[0]} />
          </Reveal>
        ) : (
          <PinnedCarousel label="Trending products" head={trendHead}>
            {trending.map((p) => (
              <div className="w-[calc((100%-110px)/6)] min-w-[165px] flex-none snap-start" key={p.id}>
                <ProductCard product={p} />
              </div>
            ))}
          </PinnedCarousel>
        )}
      </section>

      

      {/* Discover (bento grid) */}
      {/* {bento.length >= 2 && (
        <section className={section} aria-labelledby="bento-title">
          <SectionHead id="bento-title" eyebrow="Discover" title="Discover More. Spend Smarter." />
          <div className="grid auto-rows-[250px] grid-flow-dense grid-cols-12 gap-5 max-[760px]:auto-rows-[240px] max-[760px]:grid-cols-1">
            {bento.map((c, i) => (
              <Reveal
                className={`${
                  bento.length === 2 ? "col-span-6 row-span-2 max-[760px]:row-span-1" : BENTO_CELLS[i]
                } max-[760px]:col-span-1`}
                key={c.key}
                delay={i * 0.06}
              >
                <Link
                  data-spotlight
                  className={`${spotlight} group isolate block h-full overflow-hidden rounded-[38px] bg-navy transition duration-[450ms] ease-soft hover:-translate-y-1.5 hover:shadow-lift`}
                  href={c.href}
                >
                  <StoreImage
                    className="parallax [transform:scale(1.12)] object-cover"
                    src={c.image}
                    alt={c.alt}
                    sizes={i === 0 ? "(max-width: 760px) 100vw, 50vw" : "(max-width: 760px) 100vw, 33vw"}
                  />
                  <span
                    className="absolute inset-0 bg-[linear-gradient(180deg,transparent_30%,#0a234bd9)]"
                    aria-hidden="true"
                  />
                  <span className="absolute right-[76px] bottom-[22px] left-6 grid gap-1 text-white">
                    <small className="justify-self-start rounded-full bg-[#ffffff26] px-3 py-[5px] text-xs font-extrabold tracking-[1.4px] text-white uppercase backdrop-blur-sm">
                      {c.kicker}
                    </small>
                    <b className="text-[length:clamp(20px,2vw,27px)] leading-[1.1] tracking-[-0.03em]">
                      {c.title}
                    </b>
                    <span className="line-clamp-2 max-h-0 text-[14.5px] text-[#ffffffd0] opacity-0 transition-[max-height,opacity] duration-500 ease-soft group-hover:max-h-[3em] group-hover:opacity-100 group-focus-visible:max-h-[3em] group-focus-visible:opacity-100 [@media(hover:none)]:max-h-[3em] [@media(hover:none)]:opacity-100">
                      {c.text}
                    </span>
                  </span>
                  <span
                    className="absolute right-5 bottom-[22px] grid size-[46px] place-items-center rounded-full bg-orange text-white transition-transform duration-[400ms] ease-soft group-hover:rotate-45 group-hover:scale-[1.08]"
                    aria-hidden="true"
                  >
                    <ArrowUpRight size={20} />
                  </span>
                </Link>
              </Reveal>
            ))}
          </div>
        </section>
      )} */}

      {/* Why choose DoorKart + how it works */}
      <section className="mt-16 bg-[#fafaf8] py-14" aria-labelledby="why-title">
        <div className="container">
          <h2 id="why-title" className="text-[length:clamp(30px,3.7vw,46px)] leading-[1.1] font-extrabold tracking-[-0.02em] text-dk-navy">
            Why Choose Doorkart?
          </h2>
          <p className="mt-2 mb-7 text-[length:clamp(15px,1.4vw,18px)] text-dk-navy/80">
            More than just a store — we bring joy, creativity and convenience to your everyday life.
          </p>
          <div className="grid grid-cols-4 gap-5 max-[1050px]:grid-cols-2 max-[560px]:grid-cols-1">
            {WHY_CARDS.map(({ Icon, title, text, card, circle, heading, dash }, i) => (
              <Reveal key={title} delay={i * 0.06}>
                <article
                  className={`relative h-full overflow-hidden rounded-3xl px-5 pt-7 pb-6 text-center transition duration-300 hover:-translate-y-1.5 hover:shadow-lift ${card}`}
                >
                  <span className={`absolute top-7 right-[16%] h-1 w-3.5 rotate-[-55deg] rounded-full ${dash}`} aria-hidden="true" />
                  <span className={`absolute top-[74px] left-[8%] h-1 w-3.5 rotate-[15deg] rounded-full ${dash}`} aria-hidden="true" />
                  <span className={`absolute top-[34px] left-[14%] h-1 w-2.5 rotate-[-30deg] rounded-full opacity-70 ${dash}`} aria-hidden="true" />
                  <span className={`mx-auto grid size-[88px] place-items-center rounded-full ${circle}`}>
                    <Icon size={46} fill="currentColor" stroke="#fff" strokeWidth={1.5} />
                  </span>
                  <h3 className={`mt-4 text-[length:clamp(20px,2vw,26px)] leading-tight font-extrabold ${heading}`}>{title}</h3>
                  <p className="mx-auto mt-2 max-w-[250px] text-[length:clamp(14px,1.3vw,17px)] leading-[1.45] text-dk-navy/85">{text}</p>
                </article>
              </Reveal>
            ))}
          </div>

          <h2 className="mt-12 text-[length:clamp(30px,3.7vw,46px)] leading-[1.1] font-extrabold tracking-[-0.02em] text-dk-navy">
            How It Works
          </h2>
          <p className="mt-2 mb-6 text-[length:clamp(15px,1.4vw,18px)] text-dk-navy/80">
            Shop your favourites in just a few simple steps.
          </p>
          <Reveal>
            <div className="grid grid-cols-4 gap-4 max-[1050px]:grid-cols-2 max-[560px]:grid-cols-1">
              {HOW_STEPS.map(({ Icon, image, title, text, circle, heading }) => (
                <article key={title} className="flex items-center gap-1 rounded-[30px] border border-white bg-white/80 px-4 py-5 shadow-[0_8px_26px_#0a234b0d]">
                  <div className="min-w-0 flex-1 pl-1">
                    <div className="flex items-center gap-2.5">
                      <span className={`grid size-12 flex-none place-items-center rounded-full text-white ${circle}`}>
                        <Icon size={24} />
                      </span>
                      <h3 className={`text-lg leading-tight font-extrabold ${heading}`}>{title}</h3>
                    </div>
                    <p className="mt-2.5 text-[13px] leading-[1.45] text-dk-navy/80">{text}</p>
                  </div>
                  {image && (
                    <Image className="-my-3 -mr-1 size-[96px] flex-none object-contain" src={image} alt="" width={276} height={276} />
                  )}
                </article>
              ))}
            </div>
          </Reveal>
        </div>
      </section>


      {/* Gift banner */}
      <section className="pt-16 pb-2 max-[760px]:pt-12" aria-labelledby="gift-title">
        <Reveal>
          <div className="relative isolate flex min-h-[340px] items-center overflow-hidden bg-[#fdf3e7] min-[761px]:aspect-[4/1] min-[761px]:min-h-0">
            <Image
              className="-z-20 object-cover object-right max-[760px]:object-[78%_center]"
              src="/assets/gift-banner-wide-2.webp"
              alt=""
              fill
              sizes="100vw"
            />
            <div
              className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(255,255,255,0.35),transparent_55%)] max-[760px]:bg-[linear-gradient(180deg,rgba(255,250,244,0.88),rgba(255,250,244,0.55)_70%,transparent)]"
              aria-hidden="true"
            />
            <div className="container py-9">
              <h2
                id="gift-title"
                className="max-w-[440px] text-[length:clamp(28px,3.9vw,48px)] leading-[1.1] font-extrabold tracking-[-0.02em] text-dk-navy"
              >
                Make Every Gift More Thoughtful
              </h2>
              <p className="mt-4 max-w-[500px] text-[length:clamp(15px,1.4vw,18px)] leading-[1.55] font-medium text-dk-navy/85">
                From birthdays to anniversaries, find the perfect gifts for your loved ones, beautifully packaged and delivered.
              </p>
              <Link
                className="mt-7 inline-flex h-[54px] items-center justify-center rounded-full bg-[#ff5a00] px-9 text-base font-bold text-white shadow-[0_12px_28px_#ff5a0040] transition duration-200 hover:-translate-y-0.5 hover:bg-[#e65100]"
                href={giftCategory ? `/categories/${giftCategory.slug}` : "/shop"}
              >
                Explore Gift Collection
              </Link>
            </div>
          </div>
        </Reveal>
      </section>

      {/* App download */}
      <section className={section} aria-labelledby="app-title">
        <div className="relative grid grid-cols-[1.1fr_1fr] items-center gap-6 overflow-hidden rounded-[40px] bg-[radial-gradient(circle_at_85%_20%,#0758c9,transparent_55%),linear-gradient(135deg,#0a234b,#0c2d62)] px-14 pt-14 text-white before:pointer-events-none before:absolute before:-inset-1/2 before:animate-drift before:bg-[radial-gradient(#ffffff1f_1.5px,transparent_1.6px)] before:bg-[length:28px_28px] max-[1050px]:px-9 max-[1050px]:pt-11 max-[860px]:grid-cols-1 max-[860px]:px-6 max-[860px]:pt-9 max-[760px]:rounded-[28px] [&>*]:relative">
          <Reveal className="pb-14 max-[860px]:pb-2">
            <span className="text-[13px] font-extrabold tracking-[1.5px] text-[#ffb473] uppercase">
              DoorKart for Android
            </span>
            <h2 id="app-title" className={`mt-3 mb-4 ${sectionTitle}`}>
              Your Favourite Finds. Now in Your Pocket.
            </h2>
            <p className="max-w-[480px] text-[17px] leading-[1.7] text-[#d3def0]">
              Discover, browse and shop your favourite products anytime, anywhere with the DoorKart app.
            </p>
            {playUrl ? (
              <a
                className="mt-2 inline-flex items-center gap-3.5 rounded-2xl border-[1.5px] border-[#ffffff44] bg-[#050d1b] py-3 pr-6 pl-[18px] transition duration-[250ms] ease-soft hover:-translate-y-[3px] hover:shadow-[0_14px_30px_#00000055]"
                href={playUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Download size={26} aria-hidden="true" />
                <span className="grid text-[22px] leading-[1.1] font-extrabold">
                  <small className="text-xs font-semibold tracking-[0.5px] uppercase">Download on</small>
                  Google Play
                </span>
              </a>
            ) : (
              <p className="max-w-[480px] text-[15px] text-[#a9bbd8]">
                The Google Play link will appear here once it is added to the site settings.
              </p>
            )}
            <p className="max-w-[480px] text-[15px] text-[#a9bbd8] [&_a]:text-[#ffb473] [&_a]:underline [&_a]:underline-offset-4">
              Prefer the browser? <Link href="/shop">Shop on the website</Link> any time.
            </p>
          </Reveal>
          <Reveal className="flex h-[430px] justify-center self-end max-[860px]:h-[380px]" delay={0.1}>
            <span
              className="absolute -bottom-[30%] size-[380px] animate-halo rounded-full bg-[radial-gradient(closest-side,#ff6b1a99,transparent)]"
              aria-hidden="true"
            />
            <div
              className="relative h-full w-[250px] origin-bottom -rotate-3 translate-y-3.5 rounded-t-[40px] border-2 border-[#3a4a68] bg-[#0a0f1c] px-2.5 pt-2.5 shadow-[0_-10px_60px_#00000066,inset_0_0_0_2px_#1d2940]"
              role="img"
              aria-label="Illustration of the DoorKart app showing products"
            >
              <div className="relative h-full overflow-hidden rounded-t-[30px] bg-paper px-3 pt-3.5 text-navy">
                <div className="flex items-center justify-between text-[15px]">
                  <b>
                    Door<i className="text-orange not-italic">Kart</i>
                  </b>
                  <Bell size={14} />
                </div>
                <div className="my-2.5 flex items-center gap-1.5 rounded-full bg-soft px-2.5 py-2 text-[11px] text-[#6b7a93]">
                  <Search size={13} /> Find your next favourite
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {appProducts.map((p) => (
                    <div
                      className="grid gap-[3px] rounded-[14px] bg-white p-1.5 text-[10.5px] shadow-[0_2px_8px_#0a234b12]"
                      key={p.id}
                    >
                      <span className="relative aspect-square overflow-hidden rounded-[10px] bg-[#eef0f2]">
                        <StoreImage className="object-cover" src={productImage(p)} alt="" sizes="90px" />
                      </span>
                      <b className="truncate">{p.name}</b>
                      <span className="font-extrabold text-orange">{money(p.sellingPricePaise)}</span>
                    </div>
                  ))}
                </div>
                <div className="absolute bottom-0 left-1/2 grid h-[34px] w-[70%] -translate-x-1/2 place-items-center rounded-t-[20px] bg-navy text-white">
                  <ShoppingBag size={15} />
                </div>
              </div>
            </div>
            <span
              className="absolute top-[22%] -left-[2%] flex animate-float-b items-center gap-2 rounded-2xl bg-[#ffffffee] px-3.5 py-2.5 text-[13px] font-bold text-navy shadow-lift max-[760px]:-left-[4%] [&_svg]:text-orange"
              aria-hidden="true"
            >
              <Bell size={15} /> Your order is on its way
            </span>
            {appProducts[0] && (
              <span
                className="absolute top-[48%] -right-[2%] flex max-w-[190px] animate-float-a items-center gap-2 rounded-2xl bg-[#ffffffee] px-3.5 py-2.5 text-[13px] font-bold text-navy shadow-lift max-[760px]:hidden"
                aria-hidden="true"
              >
                {appProducts[0].name}
                <b className="ml-1.5 text-orange">{money(appProducts[0].sellingPricePaise)}</b>
              </span>
            )}
          </Reveal>
        </div>
      </section>

      {/* Trust */}
      <section className={section} aria-labelledby="trust-title">
        <SectionHead
          id="trust-title"
          eyebrow="Built for everyday shopping"
          title="Simple, clear and made to be trusted."
        />
        <div className="grid grid-cols-4 gap-[18px] max-[1050px]:grid-cols-2 max-[760px]:grid-cols-1">
          {TRUST_POINTS.map(({ Icon, label, text }, i) => (
            <Reveal key={label} delay={i * 0.06}>
              <div
                className={`${spotlight} h-full overflow-hidden rounded-[22px] border-[1.5px] border-[#e1e6ee] bg-white p-[22px] transition duration-[350ms] ease-soft hover:-translate-y-[5px] hover:shadow-lift`}
                data-spotlight
              >
                <span className="mb-3.5 inline-grid size-[42px] place-items-center rounded-full bg-orange-soft text-orange">
                  <Icon size={22} />
                </span>
                <b className="block text-[17px]">{label}</b>
                <p className="mt-1.5 text-[15px] leading-[1.6] text-sub">{text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className={section} aria-labelledby="faq-title">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema).replace(/</g, "\u003c") }}
        />
        <div className="grid grid-cols-[1.05fr_1fr] items-start gap-10 max-[900px]:grid-cols-1">
          <div>
            <h2 id="faq-title" className="text-[length:clamp(28px,3.2vw,42px)] leading-[1.1] font-extrabold tracking-[-0.02em] text-dk-navy">
              Frequently Asked Questions
            </h2>
            <p className="mt-2 text-[length:clamp(15px,1.4vw,18px)] text-dk-navy/80">
              Find answers to common questions about ordering, delivery and more.
            </p>

            {/* Illustration + "still have a question" bubble (bubble overlaps the bottom-right on desktop). */}
            <div className="relative mt-4 mb-16 max-w-[600px] max-[560px]:mb-0">
              <Image
                className="h-auto w-full"
                src="/assets/faq-illustration-1.webp"
                alt=""
                width={1792}
                height={896}
                sizes="(max-width: 900px) 90vw, 600px"
              />
              <div className="absolute -right-4 -bottom-14 w-[230px] rounded-3xl bg-[#fff0d4] p-5 shadow-soft max-[560px]:static max-[560px]:mt-3 max-[560px]:w-full">
                <p className="text-xl leading-[1.3] font-bold text-dk-navy">
                  Still have a question? We’re here to help:
                </p>
                <div className="mt-3 grid gap-1.5 text-sm font-semibold text-dk-navy [&_a]:inline-flex [&_a]:items-center [&_a]:gap-2 [&_a:hover]:text-orange">
                  <a href={`mailto:${email}`}>
                    <Mail size={16} /> {email}
                  </a>
                  <a href={`tel:+91${phone}`}>
                    <Phone size={16} /> +91 {phone}
                  </a>
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-2.5">
            {faqs.map((f) => (
              <details
                className="group rounded-2xl border border-[#dce6f5] bg-white/85 shadow-[0_4px_14px_#0a234b08] transition-colors duration-300 open:border-[#9ec0f5]"
                name="faq"
                key={f.q}
              >
                <summary className="flex list-none items-center justify-between gap-4 px-5 py-4 text-[15px] font-medium text-dk-navy [&::-webkit-details-marker]:hidden">
                  <span>{f.q}</span>
                  <Plus className="flex-none transition-transform duration-300 group-open:rotate-45" size={20} strokeWidth={2.6} aria-hidden="true" />
                </summary>
                <p className="px-5 pb-4 text-sm leading-[1.6] text-dk-navy/75 group-open:animate-fq-open">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Stay connected (no newsletter endpoint exists yet, so no sign-up form) */}
      <section className={section} aria-labelledby="stay-title">
        <Reveal className="flex animate-gradient-pan items-center justify-between gap-7 rounded-[36px] bg-[linear-gradient(120deg,var(--color-orange),#ff9a3d,#ff6b1a,#ff8a3d)] bg-[length:300%_100%] px-12 py-11 text-white max-[1050px]:flex-col max-[1050px]:items-start max-[760px]:rounded-[28px] max-[760px]:px-6 max-[760px]:py-8">
          <div>
            <h2 id="stay-title" className={`mb-2 ${sectionTitle}`}>
              Good Finds. Great Updates.
            </h2>
            <p className="text-[17px] text-[#fff3ea]">
              Stay in the loop with new arrivals, discoveries and DoorKart updates.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 max-[760px]:w-full max-[760px]:[&>*]:w-full">
            <Link className={pillNavy} href="/shop?new=true">
              See what’s new <ArrowUpRight size={18} />
            </Link>
            <a className={pillLight} href={`mailto:${email}`}>
              <Mail size={18} /> Write to us
            </a>
          </div>
        </Reveal>
      </section>
    </>
  );
}
