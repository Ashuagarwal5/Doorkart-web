"use client";
import Link from "next/link";
import { Minus, Plus, Trash2 } from "lucide-react";
import { StoreImage } from "./product-card";
import { useCart } from "./store-provider";
import { money, productImage } from "@/lib/format";
import { TINT_CLASS, productTint } from "@/lib/merch";
import { lineTotal, maxQuantity, minQuantity, unitPrice, type CartLine, type LineChange } from "@/lib/cart";

const NOTE: Record<Exclude<LineChange, null>, string> = {
  price: "The price has changed since you added it.",
  stock: "Only this many are available now, so we reduced the quantity.",
  gone: "This is no longer available. Please remove it to continue.",
};

/** One bag line: image, name, pack, unit price, quantity stepper within the min/max, line total, remove. */
export function CartLineRow({ line, change = null, onNavigate, compact = false }: { line: CartLine; change?: LineChange; onNavigate?: () => void; compact?: boolean }) {
  const { update, remove } = useCart();
  const { product, variant, quantity, key } = line;
  const max = product.inStock ? maxQuantity(line) : 0;
  const min = minQuantity(line);
  const href = `/products/${product.slug}`;
  const size = compact ? "size-20" : "size-24";
  return (
    <div className={`flex gap-4 py-4 max-[560px]:gap-3 ${change ? "rounded-[12px] bg-orange-tint/60 px-3" : ""}`}>
      <Link href={href} onClick={onNavigate} className={`relative ${size} flex-none overflow-hidden rounded-[12px] ${TINT_CLASS[productTint(product.category)].bg}`} aria-label={`View ${product.name}`}>
        <StoreImage className="object-contain p-2 mix-blend-multiply" src={productImage(product)} alt="" sizes="96px" />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start gap-2">
          <Link href={href} onClick={onNavigate} className="line-clamp-2 flex-1 text-sm leading-snug font-semibold text-navy hover:text-blue">
            {product.name}
          </Link>
          <button type="button" onClick={() => remove(key)} className="-mt-2.5 -mr-2.5 grid size-11 flex-none place-items-center rounded-full text-text-muted hover:bg-surface-soft hover:text-navy" aria-label={`Remove ${product.name}`}>
            <Trash2 size={16} />
          </button>
        </div>
        <p className="mt-0.5 text-xs text-text-muted">
          {variant ? `${variant.label} · ` : ""}
          {money(unitPrice(line))} each
          {min > 1 && ` · minimum ${min}`}
        </p>
        {change && (
          <p role="status" className="mt-1 text-xs font-semibold text-orange-text">
            {NOTE[change]}
          </p>
        )}
        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <div className="inline-flex h-11 items-center overflow-hidden rounded-full border border-border">
            <button type="button" className="grid h-full w-11 place-items-center text-navy enabled:hover:bg-surface-soft" aria-label={`Decrease ${product.name} quantity`} disabled={quantity <= min} onClick={() => update(key, quantity - 1)}>
              <Minus size={15} />
            </button>
            <span className="min-w-7 text-center text-sm font-semibold" aria-live="polite">
              {quantity}
            </span>
            <button type="button" className="grid h-full w-11 place-items-center text-navy enabled:hover:bg-surface-soft" aria-label={`Increase ${product.name} quantity`} disabled={quantity >= max} onClick={() => update(key, quantity + 1)}>
              <Plus size={15} />
            </button>
          </div>
          <strong className="text-sm text-navy">{money(lineTotal(line))}</strong>
        </div>
      </div>
    </div>
  );
}
