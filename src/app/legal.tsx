import type { ReactNode } from "react";
import { Breadcrumb } from "@/components/ui/breadcrumb";

// Shared layout for the policy pages. Styles the plain h2 / p / a inside.
export default function Legal({ title, children, draft = true }: { title: string; children: ReactNode; draft?: boolean }) {
  return (
    <article className="container max-w-[820px] pt-6 pb-14 [&_a]:font-semibold [&_a]:text-blue [&_a]:underline [&_a]:underline-offset-4 [&_h2]:mt-8 [&_h2]:mb-2.5 [&_h2]:font-heading [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-navy [&_p]:text-[15px] [&_p]:leading-[1.8] [&_p]:text-text">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: title }]} />
      <h1 className="display mt-5 mb-5 text-[clamp(1.875rem,3.4vw,2.5rem)] font-extrabold text-navy">{title}</h1>
      {draft && (
        <p className="mb-2 rounded-[12px] border border-orange/30 bg-orange-tint px-5 py-4 !text-sm">
          <strong>Draft, pending business review.</strong> Operator details and final policies must be completed before accepting public orders.
        </p>
      )}
      {children}
    </article>
  );
}
