import { Suspense } from "react";
import type { Metadata } from "next";
import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { getCatalog } from "@/lib/store-api";
import { toShopInfo, whatsappLink } from "@/lib/shop";
import { Breadcrumb } from "@/components/ui/breadcrumb";

export const metadata: Metadata = {
  title: "Contact us",
  description: "Call, WhatsApp, email or visit the DoorKart shop.",
  alternates: { canonical: "/contact" },
};

async function Details() {
  const { shop } = await getCatalog();
  const info = toShopInfo(shop);
  const row = "flex items-start gap-4 rounded-[14px] border border-border p-5";
  const icon = "grid size-11 flex-none place-items-center rounded-full bg-blue-tint text-blue";
  return (
    <ul className="grid grid-cols-2 gap-4 max-[760px]:grid-cols-1">
      <li className={row}>
        <span className={icon}><Phone size={20} aria-hidden="true" /></span>
        <span>
          <strong className="block font-heading text-navy">Call</strong>
          <a className="text-[15px] font-semibold text-blue hover:underline" href={`tel:+91${info.phone}`}>+91 {info.phone}</a>
        </span>
      </li>
      <li className={row}>
        <span className={icon}><MessageCircle size={20} aria-hidden="true" /></span>
        <span>
          <strong className="block font-heading text-navy">WhatsApp</strong>
          <a className="text-[15px] font-semibold text-blue hover:underline" href={whatsappLink(info.whatsapp, "Hi DoorKart!")} target="_blank" rel="noopener noreferrer">Message the shop</a>
        </span>
      </li>
      <li className={row}>
        <span className={icon}><Mail size={20} aria-hidden="true" /></span>
        <span className="min-w-0">
          <strong className="block font-heading text-navy">Email</strong>
          <a className="text-[15px] font-semibold break-all text-blue hover:underline" href={`mailto:${info.email}`}>{info.email}</a>
        </span>
      </li>
      <li className={row}>
        <span className={icon}><MapPin size={20} aria-hidden="true" /></span>
        <span>
          <strong className="block font-heading text-navy">Shop</strong>
          <span className="text-[15px] text-text">{info.address}</span>
        </span>
      </li>
      {info.hours && (
        <li className={row}>
          <span className={icon}><Clock size={20} aria-hidden="true" /></span>
          <span>
            <strong className="block font-heading text-navy">Open</strong>
            <span className="text-[15px] text-text">{info.hours}</span>
          </span>
        </li>
      )}
    </ul>
  );
}

export default function Contact() {
  return (
    <div className="container max-w-4xl pt-6 pb-14">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Contact us" }]} />
      <h1 className="display mt-5 text-[clamp(1.875rem,3.4vw,2.5rem)] font-extrabold text-navy">Contact us</h1>
      <p className="mt-2 mb-8 max-w-xl text-[15px] text-text-muted">For orders, questions about a product or help with a return, talk to the shop directly.</p>
      <Suspense fallback={<div className="h-48 animate-pulse rounded-[14px] bg-surface-soft" />}>
        <Details />
      </Suspense>
    </div>
  );
}
