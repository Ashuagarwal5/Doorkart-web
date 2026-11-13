import { eyebrow } from "@/lib/ui";
import { Breadcrumb } from "@/components/ui/breadcrumb";

// Shared layout for the text pages (privacy, terms, contact). Styles the plain h2 / p / a inside.
export default function Legal({ title, children }) {
  return (
    <article className="container max-w-[820px] pt-6 pb-14 [&_a]:text-blue [&_a]:underline [&_a]:underline-offset-4 [&_h2]:display [&_h2]:mt-7 [&_h2]:mb-3 [&_h2]:text-xl [&_h2]:text-navy [&_p]:text-[15px] [&_p]:leading-[1.8] [&_p]:text-sub">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: title }]} />
      <span className={`${eyebrow} mt-6`}>Doorkart</span>
      <h1 className="display mt-3 mb-5 text-[clamp(1.75rem,3.2vw,2.5rem)] text-navy">{title}</h1>
      <p className="!text-ink mb-2 rounded-xl border border-orange/30 bg-orange-soft px-5 py-4 !text-sm">
        <strong>Draft — pending business review.</strong> Operator details, contact information, and
        final commerce policies must be completed before accepting public orders.
      </p>
      {children}
    </article>
  );
}
