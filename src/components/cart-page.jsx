"use client";
import Link from "next/link";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useCart } from "./store-provider";
import { StoreImage } from "./product-card";
import { money, productImage } from "@/lib/format";
import {
  bigEmpty,
  bigEmptyTitle,
  button,
  buttonOutline,
  category,
  emptyText,
  errorNotice,
  eyebrow,
  notice,
  pageLoading,
  pageTitle,
  qtySmall,
  summaryBox,
  summaryNote,
  summaryRow,
  summaryTitle,
  summaryTotal,
  twoColumn,
} from "@/lib/ui";

export function CartPage({ demo }) {
  const { lines, ready, storageError, update, remove } = useCart();
  if (!ready) return <p className={pageLoading} role="status">Opening your bag…</p>;
  if (!lines.length)
    return (
      <div className={bigEmpty}>
        <ShoppingBag size={52} strokeWidth={1.1} />
        <span className={eyebrow}>Your bag</span>
        <h1 className={bigEmptyTitle}>Your bag is waiting.</h1>
        <p className={emptyText}>Nothing here yet. Let’s find something worth bringing home.</p>
        <Link href="/shop" className={button}>
          Explore the collection <ArrowRight size={18} />
        </Link>
      </div>
    );
  const subtotal = lines.reduce((n, l) => n + l.quantity * l.product.sellingPricePaise, 0);
  const items = lines.reduce((n, l) => n + l.quantity, 0);
  return (
    <>
      <header className="pt-4 pb-10 max-[760px]:pb-7">
        <span className={eyebrow}>Your bag · {items} {items === 1 ? "item" : "items"}</span>
        <h1 className={pageTitle}>
          In the <em className="text-blue">bag.</em>
        </h1>
      </header>
      {demo && <p className={notice}>This bag contains sample products. Checkout will open when the live store is connected.</p>}
      {storageError && <p className={errorNotice}>Your browser couldn’t save this bag. It may be lost when you leave this page.</p>}
      <div className={twoColumn}>
        <ul className="border-t border-line">
          {lines.map(({ product, quantity }) => (
            <li className="flex gap-5 border-b border-line py-6 max-[560px]:gap-3" key={product.id}>
              <Link
                className="relative h-36 w-28 flex-none overflow-hidden rounded-2xl bg-soft max-[560px]:h-28 max-[560px]:w-[88px]"
                href={`/products/${product.slug}`}
                aria-label={`View ${product.name}`}
              >
                <StoreImage className="object-cover" src={productImage(product)} alt="" sizes="120px" />
              </Link>
              <div className="flex min-w-0 flex-1 flex-col">
                <span className={category}>{product.category.name}</span>
                <h2 className="mt-1 text-base leading-snug font-semibold text-navy">
                  <Link href={`/products/${product.slug}`} className="hover:text-blue">{product.name}</Link>
                </h2>
                <p className="mt-1 text-sm text-muted">{money(product.sellingPricePaise)} each</p>
                <div className="mt-auto flex items-center justify-between gap-3 pt-4">
                  <div className={qtySmall}>
                    <button aria-label={`Decrease ${product.name} quantity`} disabled={quantity <= 1} onClick={() => update(product.id, quantity - 1)}>
                      <Minus size={15} />
                    </button>
                    <span aria-live="polite">{quantity}</span>
                    <button aria-label={`Increase ${product.name} quantity`} disabled={quantity >= Math.min(999, product.availableQuantity)} onClick={() => update(product.id, quantity + 1)}>
                      <Plus size={15} />
                    </button>
                  </div>
                  <strong className="text-base text-navy">{money(product.sellingPricePaise * quantity)}</strong>
                </div>
              </div>
              <button
                className="-mr-2 grid size-11 flex-none place-items-center self-start rounded-full text-muted hover:bg-mist hover:text-navy"
                aria-label={`Remove ${product.name}`}
                onClick={() => remove(product.id)}
              >
                <Trash2 size={18} />
              </button>
            </li>
          ))}
        </ul>
        <aside className={summaryBox} aria-label="Order summary">
          <h2 className={summaryTitle}>Order summary</h2>
          <div className={summaryRow}>
            <span>Subtotal</span>
            <strong>{money(subtotal)}</strong>
          </div>
          <div className={summaryRow}>
            <span>Delivery</span>
            <span>Calculated at checkout</span>
          </div>
          <div className={summaryTotal}>
            <span>Estimated total</span>
            <strong>{money(subtotal)}</strong>
          </div>
          <p className={`${summaryNote} mt-3`}>
            Final prices, stock, delivery charges and total are confirmed by the store when you place your order.
          </p>
          <Link className={`${button} w-full`} href="/checkout">
            Continue to checkout <ArrowRight size={18} />
          </Link>
          <Link className={`${buttonOutline} mt-3 w-full`} href="/shop">
            Continue shopping
          </Link>
          <p className="mt-5 text-center text-xs leading-[1.7] text-muted">Cash on Delivery. No online payment.</p>
        </aside>
      </div>
    </>
  );
}
