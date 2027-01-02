import Link from "next/link";
import { cacheLife } from "next/cache";
import { Clock, Mail, MapPin, MessageCircle, Phone, Smartphone } from "lucide-react";
import { Brand } from "./brand";
import { FooterGroup } from "./footer-group";
import { toShopInfo, whatsappLink } from "@/lib/shop";
import { topLevel } from "@/lib/merch";
import type { Category, Shop } from "@/lib/types";

const footerLink = "block w-fit py-1 max-[760px]:flex max-[760px]:min-h-11 max-[760px]:w-full max-[760px]:items-center text-sm leading-[1.5] text-white/75 transition-colors duration-200 hover:text-white";

const contactButton =
  "inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full border border-white/30 text-sm font-semibold text-white hover:bg-white hover:text-navy";

/** Cached, so the date does not hold back the prerendered pages; a new year shows within about an hour. */
async function CopyrightYear() {
  "use cache";
  cacheLife({ stale: 300, revalidate: 3600, expire: 86400 });
  return new Intl.DateTimeFormat("en-IN", { year: "numeric", timeZone: "Asia/Kolkata" }).format(new Date());
}

export function SiteFooter({
  categories,
  shop,
  playUrl = null,
}: {
  categories: Category[];
  shop: Shop | null;
  playUrl?: string | null;
}) {
  const info = toShopInfo(shop);
  const shopLinks = topLevel(categories).slice(0, 7);
  return (
    <footer className="mt-16 bg-navy text-white max-[760px]:mt-12">
      <div className="footer-main container grid grid-cols-[1.5fr_1fr_1fr_1fr_1.4fr] gap-8 pt-12 pb-10 max-[1050px]:grid-cols-3 max-[760px]:block max-[760px]:pt-8 max-[760px]:pb-2">
        <div className="max-[1050px]:col-span-full max-[760px]:pb-4">
          <Link href="/" aria-label="DoorKart home" className="inline-block">
            <Brand size={36} plate />
          </Link>
          <p className="mt-4 max-w-xs text-sm leading-[1.7] text-white/70 max-[760px]:hidden">
            Stationery, gifts, toys, sports, decoration and fragrances from our own local shop, brought to your door.
          </p>
          <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/10 max-[760px]:hidden px-3.5 py-1.5 text-[13px] font-medium text-white">
            Cash on Delivery
          </p>
          {playUrl && (
            <a
              className="mt-4 ml-2 inline-flex items-center gap-2 rounded-full border border-white/30 px-3.5 py-1.5 text-[13px] font-medium text-white hover:bg-white hover:text-navy"
              href={playUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Smartphone size={15} aria-hidden="true" /> Get the app
            </a>
          )}
          {/* Phones: the columns below are closed, so calling and WhatsApp stay one tap away. */}
          <p className="mt-5 flex gap-3 min-[761px]:hidden">
            <a href={`tel:+91${info.phone}`} className={contactButton}>
              <Phone size={16} aria-hidden="true" /> Call the shop
            </a>
            <a href={whatsappLink(info.whatsapp, "Hi DoorKart!")} target="_blank" rel="noopener noreferrer" className={contactButton}>
              <MessageCircle size={16} aria-hidden="true" /> WhatsApp
            </a>
          </p>
        </div>
        <FooterGroup title="Shop">
          <Link className={footerLink} href="/shop">All products</Link>
          {shopLinks.map((c) => (
            <Link className={footerLink} key={c.id} href={`/categories/${c.slug}`}>
              {c.name}
            </Link>
          ))}
        </FooterGroup>
        <FooterGroup title="Help">
          <Link className={footerLink} href="/orders">Track an order</Link>
          <Link className={footerLink} href="/cart">Your bag</Link>
          <Link className={footerLink} href="/wishlist">Wishlist</Link>
          <Link className={footerLink} href="/faq">FAQs</Link>
          <Link className={footerLink} href="/contact">Contact us</Link>
          <Link className={footerLink} href="/about">Our story</Link>
        </FooterGroup>
        <FooterGroup title="Policies">
          <Link className={footerLink} href="/returns-and-replacements">Returns &amp; replacements</Link>
          <Link className={footerLink} href="/privacy-policy">Privacy policy</Link>
          <Link className={footerLink} href="/terms-and-conditions">Terms &amp; conditions</Link>
          {shop?.privacyPolicyUrl && (
            <a className={footerLink} href={shop.privacyPolicyUrl} target="_blank" rel="noopener noreferrer">Full privacy notice</a>
          )}
          {shop?.termsUrl && (
            <a className={footerLink} href={shop.termsUrl} target="_blank" rel="noopener noreferrer">Full terms</a>
          )}
        </FooterGroup>
        <FooterGroup title="Talk to the shop" links={false} className="max-[760px]:border-b-0">
          <a className={`${footerLink} flex items-center gap-2.5`} href={`tel:+91${info.phone}`}>
            <Phone size={15} className="flex-none text-orange" aria-hidden="true" /> +91 {info.phone}
          </a>
          <a
            className={`${footerLink} flex items-center gap-2.5`}
            href={whatsappLink(info.whatsapp, "Hi DoorKart!")}
            target="_blank"
            rel="noopener noreferrer"
          >
            <MessageCircle size={15} className="flex-none text-orange" aria-hidden="true" /> WhatsApp us
          </a>
          <a className={`${footerLink} flex items-center gap-2.5 break-all`} href={`mailto:${info.email}`}>
            <Mail size={15} className="flex-none text-orange" aria-hidden="true" /> {info.email}
          </a>
          <p className="flex items-start gap-2.5 py-1 text-sm leading-[1.5] text-white/75">
            <MapPin size={15} className="mt-0.5 flex-none text-orange" aria-hidden="true" /> {info.address}
          </p>
          {info.hours && (
            <p className="flex items-start gap-2.5 py-1 text-sm leading-[1.5] text-white/75">
              <Clock size={15} className="mt-0.5 flex-none text-orange" aria-hidden="true" /> {info.hours}
            </p>
          )}
        </FooterGroup>
      </div>
      <div className="border-t border-white/12">
        <div className="container flex justify-between gap-4 py-4 text-xs text-white/60 max-[560px]:flex-col max-[560px]:gap-1">
          <span className="footer-slim-links gap-5">
            <Link className="inline-flex min-h-11 items-center hover:text-white" href="/privacy-policy">Privacy policy</Link>
            <Link className="inline-flex min-h-11 items-center hover:text-white" href="/terms-and-conditions">Terms &amp; conditions</Link>
            <Link className="inline-flex min-h-11 items-center hover:text-white" href="/contact">Contact us</Link>
          </span>
          <span>© <CopyrightYear /> DoorKart. All rights reserved.</span>
          <span>Pay in cash when your order arrives.</span>
        </div>
      </div>
    </footer>
  );
}
