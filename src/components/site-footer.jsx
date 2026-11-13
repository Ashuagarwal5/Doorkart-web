import Link from "next/link";
import { ArrowUpRight, Mail, MapPin, Phone, Smartphone } from "lucide-react";
import { Brand } from "./brand";
import { CONTACT } from "@/lib/contact";

const columnTitle = "mb-3 text-[11px] font-semibold tracking-[0.16em] text-orange uppercase";
const footerLink =
  "block w-fit py-1 text-sm leading-[1.5] text-white/75 transition-colors duration-200 hover:text-white";

export function SiteFooter({ categories, shop, playUrl = null }) {
  const email = shop?.email || CONTACT.email;
  const phone = shop?.phone || CONTACT.phone;
  return (
    <footer className="mt-14 bg-deep text-white">
      <div className="container grid grid-cols-[1.4fr_0.8fr_0.9fr_1.1fr] gap-8 pt-9 pb-7 max-[1050px]:grid-cols-2 max-[1050px]:gap-x-8 max-[560px]:grid-cols-1">
        <div className="max-[1050px]:col-span-full">
          <Link href="/" aria-label="Doorkart home" className="inline-block rounded-xl bg-white p-2">
            <Brand size={92} />
          </Link>
          <p className="mt-3 max-w-sm text-sm leading-[1.7] text-white/70">
            Stationery, gifts, toys and everyday favourites, carefully chosen and brought to your door.
          </p>
          {playUrl && (
            <a
              className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/30 px-4 py-2.5 text-sm font-medium text-white hover:bg-white hover:text-navy"
              href={playUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Smartphone size={17} aria-hidden="true" /> Get it on Google Play
            </a>
          )}
        </div>
        <nav aria-label="Shop">
          <h2 className={columnTitle}>Shop</h2>
          <Link className={footerLink} href="/shop">All products</Link>
          <Link className={footerLink} href="/shop?new=true">New arrivals</Link>
          {categories.slice(0, 6).map((c) => (
            <Link className={footerLink} key={c.id} href={`/categories/${c.slug}`}>
              {c.name}
            </Link>
          ))}
        </nav>
        <nav aria-label="Help">
          <h2 className={columnTitle}>Help</h2>
          <Link className={footerLink} href="/orders">Track an order</Link>
          <Link className={footerLink} href="/cart">Your bag</Link>
          <Link className={footerLink} href="/contact">Contact us</Link>
          <Link className={footerLink} href="/faq">FAQs</Link>
          <Link className={footerLink} href="/privacy-policy">Privacy policy</Link>
          <Link className={footerLink} href="/terms-and-conditions">Terms &amp; conditions</Link>
        </nav>
        <div>
          <h2 className={columnTitle}>Say hello</h2>
          <a className={`${footerLink} flex items-center gap-2.5`} href={`mailto:${email}`}>
            <Mail size={16} className="flex-none text-orange" aria-hidden="true" /> {email}
          </a>
          <a className={`${footerLink} flex items-center gap-2.5`} href={`tel:+91${phone}`}>
            <Phone size={16} className="flex-none text-orange" aria-hidden="true" /> +91 {phone}
          </a>
          <p className="flex items-start gap-2.5 py-1.5 text-[15px] leading-[1.6] text-white/75">
            <MapPin size={16} className="mt-1 flex-none text-orange" aria-hidden="true" /> {shop?.address || CONTACT.address}
          </p>
          {shop?.hours && <p className="py-1.5 text-[15px] leading-[1.6] text-white/75">{shop.hours}</p>}
          <p className="mt-4 inline-flex items-center gap-2 text-sm text-white/75">
            Cash on Delivery available <ArrowUpRight size={15} className="text-orange" aria-hidden="true" />
          </p>
        </div>
      </div>
      <div className="border-t border-white/12">
        <div className="container flex justify-between gap-4 py-4 text-xs text-white/60 max-[560px]:flex-col">
          <span>© 2026 Doorkart. All rights reserved.</span>
          <span>Everyday finds, thoughtfully chosen.</span>
        </div>
      </div>
    </footer>
  );
}
