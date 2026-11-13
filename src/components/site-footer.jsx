import Link from "next/link";
import { ArrowUpRight, Smartphone } from "lucide-react";
import { Brand } from "./site-header";
import { CONTACT } from "@/lib/contact";

const columnTitle = "mt-[9px] mb-[19px] text-[15px] text-white";
const footerLink =
  "relative mb-3 block w-fit text-[15px] leading-[1.6] text-[#b9c6dc] transition-colors duration-200 after:absolute after:inset-x-0 after:-bottom-0.5 after:h-[1.5px] after:origin-left after:scale-x-0 after:bg-orange after:transition-transform after:duration-300 after:ease-soft hover:text-white hover:after:scale-x-100";
const footerText = "text-[15px] leading-[1.8] text-[#b9c6dc]";

export function SiteFooter({ categories, shop, playUrl = null }) {
  const email = shop?.email || CONTACT.email;
  return (
    <footer className="mt-[72px] bg-navy pt-[54px] text-white">
      <div className="container">
        <div className="grid grid-cols-[1.5fr_0.8fr_1fr_1.2fr] gap-[42px] pb-12 max-[1050px]:gap-7 max-[760px]:grid-cols-2 max-[760px]:gap-x-[23px] max-[420px]:grid-cols-1">
          <div className="max-[760px]:col-span-full">
            <Link href="/" aria-label="DoorKart home">
              <Brand footer />
            </Link>
            <p className="mt-[17px] mb-[22px] text-[15px] leading-[1.9] text-[#b9c6dc]">
              For everyday needs.
              <br />
              And the little things that make your day.
            </p>
            <span className="inline-flex items-center gap-[9px] text-[15px] text-[#ffb473]">
              Open the door to more. <ArrowUpRight size={17} />
            </span>
            {playUrl && (
              <a
                className="mt-1 flex w-fit items-center gap-2 rounded-xl border-[1.5px] border-[#ffffff44] px-3.5 py-2 text-white"
                href={playUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Smartphone size={18} aria-hidden="true" /> Get it on Google Play
              </a>
            )}
          </div>
          <div>
            <h3 className={columnTitle}>Explore</h3>
            <Link className={footerLink} href="/shop">Shop all</Link>
            <Link className={footerLink} href="/categories">Our categories</Link>
            <Link className={footerLink} href="/shop?new=true">New arrivals</Link>
            <Link className={footerLink} href="/cart">Your bag</Link>
          </div>
          <div>
            <h3 className={columnTitle}>Find your favourites</h3>
            {categories.slice(0, 6).map((c) => (
              <Link className={footerLink} key={c.id} href={`/categories/${c.slug}`}>
                {c.name}
              </Link>
            ))}
          </div>
          <div>
            <h3 className={columnTitle}>Here to help</h3>
            <Link className={footerLink} href="/orders">Track an order</Link>
            <Link className={footerLink} href="/checkout">Cash on Delivery checkout</Link>
            <Link className={footerLink} href="/contact">Contact us</Link>
            <Link className={footerLink} href="/privacy-policy">Privacy Policy</Link>
            <Link className={footerLink} href="/terms-and-conditions">Terms &amp; Conditions</Link>
            <a className={footerLink} href={`mailto:${email}`}>{email}</a>
            <a className={footerLink} href={`tel:+91${CONTACT.phone}`}>
              +91 {shop?.phone || CONTACT.phone}
            </a>
            <p className={footerText}>{shop?.address || CONTACT.address}</p>
            {shop?.hours && <p className={footerText}>{shop.hours}</p>}
          </div>
        </div>
        <div className="flex justify-between gap-5 border-t border-[#ffffff22] py-[22px] text-sm text-[#b9c6dc] max-[760px]:leading-[1.7] max-[400px]:flex-col max-[400px]:gap-[7px]">
          <span>© 2026 DoorKart. All rights reserved.</span>
          <span>
            A little closer to the things you love. <span className="text-orange">✳</span>
          </span>
        </div>
      </div>
    </footer>
  );
}
