import { eyebrow } from "@/lib/ui";
import { Breadcrumb } from "@/components/ui/breadcrumb";

// Shared layout for the text pages (privacy, terms, contact). Styles the plain h2 / p / a inside.
export default function Legal({ title, children }) {
  return (
    <article className="container max-w-[820px] pt-10 pb-24 max-[760px]:pb-16 [&_a]:text-blue [&_a]:underline [&_a]:underline-offset-4 [&_h2]:display [&_h2]:mt-10 [&_h2]:mb-3 [&_h2]:text-3xl [&_h2]:text-navy [&_p]:text-[16px] [&_p]:leading-[1.9] [&_p]:text-sub">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: title }]} />
      <span className={`${eyebrow} mt-10`}>Doorkart</span>
      <h1 className="display mt-4 mb-8 text-[clamp(2.6rem,5vw,4rem)] text-navy">{title}</h1>
      <p className="!text-ink mb-2 rounded-xl border border-orange/30 bg-orange-soft px-5 py-4 !text-sm">
        <strong>Draft — pending business review.</strong> Operator details, contact information, and
        final commerce policies must be completed before accepting public orders.
      </p>
      {children}
    </article>
  );
}
