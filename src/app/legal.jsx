import Link from "next/link";
import { eyebrow } from "@/lib/ui";

// Shared layout for the text pages (privacy, terms, contact). Styles the plain h2 / p / a inside.
export default function Legal({ title, children }) {
  return (
    <article className="container max-w-[850px] pt-12 pb-[85px] max-[760px]:pt-[34px] max-[760px]:pb-[62px] [&_a]:text-blue [&_a]:underline [&_h2]:mt-[33px] [&_h2]:mb-3.5 [&_h2]:text-[21px] [&_h2]:leading-[1.18] [&_h2]:font-[550] [&_p]:text-[15px] [&_p]:leading-[1.95] [&_p]:text-muted max-[760px]:[&_p]:text-sm">
      <Link className="mb-[33px] inline-block text-sm" href="/">
        ← Back to DoorKart
      </Link>
      <br />
      <span className={eyebrow}>DOORKART · LEGAL</span>
      <h1 className="mt-[19px] mb-7 text-[44px] font-[550] tracking-[-2px] max-[760px]:text-[35px]">
        {title}
      </h1>
      <p className="rounded-sm border-l-[3px] border-orange bg-[#fff2e2] p-[19px]">
        <strong>Draft — pending business review.</strong> Operator details, contact information, and
        final commerce policies must be completed before accepting public orders.
      </p>
      {children}
    </article>
  );
}
