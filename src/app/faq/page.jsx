import Link from "next/link";
import { Mail, Phone, Plus } from "lucide-react";
import { getCatalog } from "@/lib/store-api";
import { playStoreUrl } from "@/lib/site-config";
import { CONTACT } from "@/lib/contact";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { pageLead, pageSection, pageTitle } from "@/lib/ui";

export const metadata = {
  title: "FAQs",
  description: "Answers about ordering, Cash on Delivery, delivery charges and order tracking at Doorkart.",
  alternates: { canonical: "/faq" },
};

// Dev-only check off for this page, like the home page (see app/page.tsx): the page is still prerendered.
export const instant = false;

export default async function Faq() {
  const { shop } = await getCatalog();
  const playUrl = playStoreUrl();
  const email = shop?.email || CONTACT.email;
  const phone = shop?.phone || CONTACT.phone;
  const faqs = [
    { q: "How do I place an order?", a: "Add what you like to your bag and go to checkout. Sign in with your email (we send you a 6-digit code, no password) or with Google, choose your delivery address and place the order." },
    { q: "What payment options do you offer?", a: "We currently offer Cash on Delivery, so you pay when your order arrives." },
    { q: "How much is delivery?", a: "Delivery charges depend on your area and, for some items, on the product. Checkout shows the exact charge before you place the order." },
    { q: "How can I track my order?", a: "Open Your account, then Orders. Each order shows its progress as the shop updates it, and you can cancel it there until the shop confirms it." },
    { q: "Can I return something?", a: "If something is wrong, open the order in Your account once it has been delivered and paid, and choose Request a return. The shop reviews every request and tells you about pickup and the refund. If an item is damaged, not working, wrong or has parts missing, you can also ask for a replacement or your money back.", link: { href: "/returns-and-replacements", label: "How returns and replacements work" } },
    ...(playUrl ? [{ q: "Is there a Doorkart app?", a: "Yes. Doorkart is available on Google Play for Android." }] : []),
    { q: "Who do I contact for help?", a: `Write to ${email} or call +91 ${phone}. We’re happy to help.` },
  ];
  const schema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
  return (
    <div className={pageSection}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "FAQs" }]} />
      <header className="pt-4 pb-5">
        <h1 className={pageTitle}>Frequently asked questions</h1>
        <p className={`${pageLead} mt-2`}>Quick answers about ordering and delivery.</p>
      </header>
      <div className="grid max-w-3xl divide-y divide-line border-y border-line">
        {faqs.map((f) => (
          <details className="group" name="faq" key={f.q}>
            <summary className="flex list-none items-center justify-between gap-4 py-4 text-[15px] font-semibold text-navy [&::-webkit-details-marker]:hidden">
              {f.q}
              <Plus className="flex-none text-orange transition-transform duration-300 group-open:rotate-45" size={18} aria-hidden="true" />
            </summary>
            <p className="max-w-2xl pb-4 text-sm leading-[1.7] text-sub group-open:animate-fq-open">
              {f.a}
              {f.link && (
                <>
                  {" "}
                  <Link className="font-semibold text-blue underline underline-offset-4" href={f.link.href}>{f.link.label}</Link>
                </>
              )}
            </p>
          </details>
        ))}
      </div>
      <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-navy">
        <a className="inline-flex items-center gap-2 hover:text-blue" href={`mailto:${email}`}><Mail size={16} className="text-orange" /> {email}</a>
        <a className="inline-flex items-center gap-2 hover:text-blue" href={`tel:+91${phone}`}><Phone size={16} className="text-orange" /> +91 {phone}</a>
      </div>
    </div>
  );
}
