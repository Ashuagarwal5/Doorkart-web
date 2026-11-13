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
  category,
  emptyText,
  errorNotice,
  eyebrow,
  notice,
  pageHeading,
  pageLead,
  pageLoading,
  pageTitle,
  qtySmall,
  serif,
  summaryBox,
  summaryNote,
  summaryRow,
  summaryTitle,
  summaryTotal,
  twoColumn,
} from "@/lib/ui";

export function CartPage({ demo }) {
  const { lines, ready, storageError, update, remove } = useCart();
  if (!ready) return <p className={pageLoading}>Opening your bag…</p>;
  if (!lines.length)
    return (
      <div className={bigEmpty}>
        <ShoppingBag size={54} strokeWidth={1} />
        <span className={eyebrow}>A LITTLE ROOM FOR SOMETHING GOOD</span>
        <h1 className={bigEmptyTitle}>Your bag is waiting.</h1>
        <p className={emptyText}>Let’s find your next favourite.</p>
        <Link href="/shop" className={button}>
          Explore the collection <ArrowRight size={18} />
        </Link>
      </div>
    );
  const subtotal = lines.reduce((n, l) => n + l.quantity * l.product.sellingPricePaise, 0);
  return (
    <>
      <div className={pageHeading}>
        <span className={eyebrow}>YOUR GOOD FINDS, ALL TOGETHER</span>
        <h1 className={pageTitle}>
          In the <em className={serif}>bag.</em>
        </h1>
        <p className={pageLead}>A little closer to your next favourite.</p>
      </div>
      {demo && (
        <p className={notice}>
          This bag contains sample products. Checkout will open when the live store is connected.
        </p>
      )}
      {storageError && (
        <p className={errorNotice}>
          Your browser couldn’t save this bag. It may be lost when you leave this page.
        </p>
      )}
      <div className={twoColumn}>
        <div>
          {lines.map(({ product, quantity }) => (
            <article
              className="flex gap-[21px] border-b border-line py-6 first:pt-0 max-[760px]:gap-3 max-[400px]:gap-[9px]"
              key={product.id}
            >
              <Link
                className="relative h-[140px] w-[115px] flex-none overflow-hidden rounded-lg bg-[#eee] max-[1050px]:h-[120px] max-[1050px]:w-[90px] max-[760px]:h-[108px] max-[760px]:w-[82px] max-[400px]:h-[94px] max-[400px]:w-[65px]"
                href={`/products/${product.slug}`}
              >
                <StoreImage
                  className="object-cover"
                  src={productImage(product)}
                  alt={product.name}
                  sizes="120px"
                />
              </Link>
              <div className="min-w-0 flex-1">
                <span className={category}>{product.category.name}</span>
                <h2 className="my-[7px] text-base leading-normal font-[550] max-[760px]:text-sm">
                  <Link href={`/products/${product.slug}`}>{product.name}</Link>
                </h2>
                <p className="mb-3.5 text-sm text-muted">{money(product.sellingPricePaise)} each</p>
                <div className={qtySmall}>
                  <button
                    aria-label={`Decrease ${product.name} quantity`}
                    disabled={quantity <= 1}
                    onClick={() => update(product.id, quantity - 1)}
                  >
                    <Minus size={15} />
                  </button>
                  <span>{quantity}</span>
                  <button
                    aria-label={`Increase ${product.name} quantity`}
                    disabled={quantity >= Math.min(999, product.availableQuantity)}
                    onClick={() => update(product.id, quantity + 1)}
                  >
                    <Plus size={15} />
                  </button>
                </div>
              </div>
              <div className="flex flex-none flex-col items-end justify-between pt-[7px] pb-1 max-[400px]:max-w-[62px]">
                <strong>{money(product.sellingPricePaise * quantity)}</strong>
                <button
                  className="flex items-center gap-[5px] p-1.5 text-sm text-muted"
                  aria-label={`Remove ${product.name}`}
                  onClick={() => remove(product.id)}
                >
                  <Trash2 size={16} />
                  <span className="max-[760px]:hidden">Remove</span>
                </button>
              </div>
            </article>
          ))}
        </div>
        <aside className={summaryBox}>
          <h2 className={summaryTitle}>A little overview</h2>
          <div className={summaryRow}>
            <span>Items subtotal</span>
            <strong>{money(subtotal)}</strong>
          </div>
          <div className={summaryRow}>
            <span>Delivery</span>
            <span>Checked at checkout</span>
          </div>
          <div className={summaryTotal}>
            <span>Estimated subtotal</span>
            <strong>{money(subtotal)}</strong>
          </div>
          <p className={summaryNote}>
            Final prices, stock, delivery charges, and total are validated by the store when you
            place your order.
          </p>
          <Link className={`${button} w-full`} href="/checkout">
            Continue to checkout <ArrowRight size={18} />
          </Link>
          <Link className="mt-[19px] block text-center text-sm underline" href="/shop">
            A little more exploring?
          </Link>
          <p className="mt-[21px] flex items-start justify-center gap-[7px] text-center text-sm leading-[1.8] text-muted">
            Cash on Delivery only. No online payment.
          </p>
        </aside>
      </div>
    </>
  );
}
