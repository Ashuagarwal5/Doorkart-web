import Link from "next/link";
import { ArrowRight, Banknote, HeartHandshake, Sparkles, Store } from "lucide-react";
import { getCatalog } from "@/lib/store-api";
import { productImage } from "@/lib/format";
import { StoreImage } from "@/components/product-card";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { button, buttonOutline, pageSection, pageTitle } from "@/lib/ui";

export const metadata = {
  title: "About Us",
  description: "Doorkart brings stationery, gifts, toys and everyday favourites together in one thoughtful place.",
  alternates: { canonical: "/about" },
};

const POINTS = [
  { Icon: Sparkles, title: "Curated finds", text: "A considered range of stationery, gifts and toys." },
  { Icon: Store, title: "Easy shopping", text: "Sign in with just your email. One account for the website and the app." },
  { Icon: Banknote, title: "Cash on Delivery", text: "Pay when your order arrives, where delivery is available." },
  { Icon: HeartHandshake, title: "Helpful support", text: "Call or write to us about any order or product." },
];

// Dev-only check off for this page, like the home page (see app/page.tsx): the page is still prerendered.
export const instant = false;

export default async function About() {
  const { products } = await getCatalog();
  const photos = products.filter((p) => p.images.length).slice(-2);
  return (
    <div className={pageSection}>
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "About Us" }]} />
      <div className="mt-5 grid grid-cols-[1.1fr_1fr] items-center gap-10 max-[860px]:grid-cols-1 max-[860px]:gap-6">
        <div>
          <h1 className="editorial text-[clamp(2rem,3.6vw,3rem)] text-navy">Made for the moments that matter</h1>
          <div className="mt-4 grid max-w-xl gap-3 text-[15px] leading-[1.75] text-sub">
            <p>
              Some things are more than everyday essentials. They’re the little details that bring joy, spark creativity, and turn simple moments into memories. At Doorkart, we bring those discoveries together in one thoughtful place.
            </p>
            <p>We stock stationery, gifts, toys and everyday favourites, and bring them to your door.</p>
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/shop" className={button}>Shop Now <ArrowRight size={16} /></Link>
            <Link href="/contact" className={buttonOutline}>Contact Us</Link>
          </div>
        </div>
        {photos.length > 0 && (
          <div className="grid grid-cols-2 gap-3">
            {photos.map((p, i) => (
              <div key={p.id} className={`relative aspect-[4/5] overflow-hidden rounded-xl bg-soft ${i === 1 ? "mt-8" : ""}`}>
                <StoreImage className="object-cover" src={productImage(p)} alt={p.name} sizes="(max-width: 860px) 45vw, 300px" eager />
              </div>
            ))}
          </div>
        )}
      </div>
      <ul className="mt-10 grid grid-cols-4 gap-4 border-t border-line pt-6 max-[900px]:grid-cols-2 max-[480px]:grid-cols-1">
        {POINTS.map(({ Icon, title, text }) => (
          <li key={title} className="flex items-start gap-3">
            <Icon size={22} strokeWidth={1.5} className="mt-0.5 flex-none text-blue" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-semibold text-navy">{title}</h2>
              <p className="mt-0.5 text-[13px] leading-[1.55] text-sub">{text}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
