"use client";
// The parts the return form and the replacement form share.
import type { ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Minus, Plus } from "lucide-react";
import { loadUnoptimized } from "@/lib/format";

export const BackToOrder = ({ orderNumber }: { orderNumber: string }) => (
  <Link href={`/account/orders/${orderNumber}`} className="tap relative inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-blue hover:underline">
    <ArrowLeft size={15} /> Back to order {orderNumber}
  </Link>
);

/** One order line to choose, with how many of it. With `max` 0 it cannot be chosen; `note` says why. */
export function ItemLine({ verb, name, image, note, max, quantity, onQuantity }: { verb: string; name: string; image: string | null; note: ReactNode; max: number; quantity: number; onQuantity: (quantity: number) => void }) {
  return (
    <li className="flex flex-wrap items-center gap-3 py-3">
      <input type="checkbox" disabled={max < 1} checked={quantity > 0} onChange={(e) => onQuantity(e.target.checked ? 1 : 0)} aria-label={`${verb} ${name}`} className="size-5 flex-none" />
      <span className="relative size-14 flex-none overflow-hidden rounded-[10px] bg-surface-soft">
        {image && <Image src={image} alt="" fill sizes="56px" className="object-contain p-1 mix-blend-multiply" unoptimized={loadUnoptimized(image)} />}
      </span>
      <span className="min-w-32 flex-1 text-sm">
        <span className="line-clamp-2 font-medium text-navy">{name}</span>
        <span className="text-text-muted">{note}</span>
      </span>
      {quantity > 0 && max > 1 && (
        <span className="ml-auto inline-flex h-11 items-center overflow-hidden rounded-full border border-border">
          <button type="button" className="grid h-full w-11 place-items-center text-navy" aria-label={`Fewer ${name}`} disabled={quantity <= 1} onClick={() => onQuantity(quantity - 1)}>
            <Minus size={14} />
          </button>
          <span className="min-w-6 text-center text-sm font-semibold">{quantity}</span>
          <button type="button" className="grid h-full w-11 place-items-center text-navy" aria-label={`More ${name}`} disabled={quantity >= max} onClick={() => onQuantity(quantity + 1)}>
            <Plus size={14} />
          </button>
        </span>
      )}
    </li>
  );
}

/** "Something else" needs a few words; otherwise they are optional, but never fewer than 5 characters. */
export const detailsOk = (reason: string, details: string) => {
  const length = details.trim().length;
  return length >= 5 || (length === 0 && reason !== "OTHER");
};

export function ReasonFields<R extends string>({ options, reason, onReason, details, onDetails }: { options: readonly { value: R; label: string }[]; reason: R | ""; onReason: (reason: R) => void; details: string; onDetails: (details: string) => void }) {
  return (
    <>
      <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Reason">
        {options.map((r) => (
          <button
            key={r.value}
            type="button"
            role="radio"
            aria-checked={reason === r.value}
            onClick={() => onReason(r.value)}
            className={`h-11 rounded-full border px-4 text-sm font-medium ${reason === r.value ? "border-blue bg-blue text-white" : "border-border text-navy hover:border-navy"}`}
          >
            {r.label}
          </button>
        ))}
      </div>
      <label className="mt-4 grid gap-1.5 text-sm font-semibold text-navy">
        <span>
          Tell the shop more {reason === "OTHER" ? "" : <span className="font-normal text-text-muted">(optional)</span>}
        </span>
        <textarea
          value={details}
          onChange={(e) => onDetails(e.target.value.slice(0, 500))}
          rows={3}
          className="rounded-[12px] border border-border px-3.5 py-2.5 text-[15px] font-normal text-text outline-none focus:border-blue"
          placeholder="For example: the box was crushed and two pens were broken."
        />
        <span className="text-xs font-normal text-text-muted">
          {details.length}/500{!detailsOk(reason, details) && " · please write at least 5 characters"}
        </span>
      </label>
    </>
  );
}
