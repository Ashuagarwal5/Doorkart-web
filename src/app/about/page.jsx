import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { button, buttonOutline, eyebrow, pageSection, pageTitle } from "@/lib/ui";

export const metadata = {
  title: "About Us",
  description: "Doorkart brings stationery, gifts, toys and everyday favourites together in one thoughtful place.",
  alternates: { canonical: "/about" },
};

export default function About() {
  return (
    <div className={pageSection}>
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "About Us" }]} />
      <div className="mt-6 max-w-2xl">
        <span className={eyebrow}>About Doorkart</span>
        <h1 className={pageTitle}>Made for the moments that matter</h1>
        <div className="mt-5 grid gap-4 text-[15px] leading-[1.8] text-sub">
          <p>
            Some things are more than everyday essentials. They’re the little details that bring joy, spark creativity, and turn simple moments into memories. At Doorkart, we bring those discoveries together in one thoughtful place.
          </p>
          <p>
            We stock stationery, gifts, toys and everyday favourites, and bring them to your door. You can shop without an account and pay with Cash on Delivery where delivery is available.
          </p>
          <p>Questions about an order or a product? Our team is a call or an email away.</p>
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/shop" className={button}>Shop Now <ArrowRight size={16} /></Link>
          <Link href="/contact" className={buttonOutline}>Contact Us</Link>
        </div>
      </div>
    </div>
  );
}
