import Link from "next/link";
import { Clock, Mail, MapPin, MessageCircle, Phone, Smartphone } from "lucide-react";
import { Brand } from "./brand";
import { toShopInfo, whatsappLink } from "@/lib/shop";
import { topLevel } from "@/lib/merch";
import type { Category, Shop } from "@/lib/types";

const columnTitle = "mb-3 font-heading text-sm font-bold text-white";
const footerLink = "block w-fit py-1 text-sm leading-[1.5] text-white/75 transition-colors duration-200 hover:text-white";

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
      <div className="container grid grid-cols-[1.5fr_1fr_1fr_1fr_1.4fr] gap-8 pt-12 pb-10 max-[1050px]:grid-cols-3 max-[760px]:grid-cols-2 max-[760px]:gap-x-6 max-[760px]:pt-10">
        <div className="max-[1050px]:col-span-full">
          <Link href="/" aria-label="DoorKart home" className="inline-block text-navy">
            <Brand size={44} tone="reversed" />
          </Link>
          <p className="mt-4 max-w-xs text-sm leading-[1.7] text-white/70">
            Stationery, gifts, toys, sports, decoration and fragrances from our own local shop, brought to your door.
          </p>
          <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-[13px] font-medium text-white">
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
        </div>
        <nav aria-label="Shop">
          <h2 className={columnTitle}>Shop</h2>
          <Link className={footerLink} href="/shop">All products</Link>
          {shopLinks.map((c) => (
            <Link className={footerLink} key={c.id} href={`/categories/${c.slug}`}>
              {c.name}
            </Link>
          ))}
        </nav>
        <nav aria-label="Help">
          <h2 className={columnTitle}>Help</h2>
          <Link className={footerLink} href="/orders">Track an order</Link>
          <Link className={footerLink} href="/cart">Your bag</Link>
          <Link className={footerLink} href="/wishlist">Wishlist</Link>
          <Link className={footerLink} href="/faq">FAQs</Link>
          <Link className={footerLink} href="/contact">Contact us</Link>
          <Link className={footerLink} href="/about">Our story</Link>
        </nav>
        <nav aria-label="Policies">
          <h2 className={columnTitle}>Policies</h2>
          <Link className={footerLink} href="/privacy-policy">Privacy policy</Link>
          <Link className={footerLink} href="/terms-and-conditions">Terms &amp; conditions</Link>
          {shop?.privacyPolicyUrl && (
            <a className={footerLink} href={shop.privacyPolicyUrl} target="_blank" rel="noopener noreferrer">Full privacy notice</a>
          )}
          {shop?.termsUrl && (
            <a className={footerLink} href={shop.termsUrl} target="_blank" rel="noopener noreferrer">Full terms</a>
          )}
        </nav>
        <div className="max-[760px]:col-span-full">
          <h2 className={columnTitle}>Talk to the shop</h2>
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
        </div>
      </div>
      <div className="border-t border-white/12">
        <div className="container flex justify-between gap-4 py-4 text-xs text-white/60 max-[560px]:flex-col">
          <span>© 2026 DoorKart. All rights reserved.</span>
          <span>Pay in cash when your order arrives.</span>
        </div>
      </div>
    </footer>
  );
}
