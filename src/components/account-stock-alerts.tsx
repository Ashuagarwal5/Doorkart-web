"use client";
// Sold-out products the customer asked to be told about, each with a way to stop waiting.
import { useEffect, useState } from "react";
import Link from "next/link";
import { BellRing } from "lucide-react";
import { StoreImage } from "./product-card";
import { ApiError, api, useSession } from "./session";
import { changeStockAlert } from "./stock-alerts-store";
import { storeRequest } from "@/lib/client-api";
import { money, productImage } from "@/lib/format";
import { TINT_CLASS, productTint } from "@/lib/merch";
import { button, emptyState, emptyText, emptyTitle } from "@/lib/ui";
import type { AccountStockAlerts } from "@/lib/stock-alerts";
import type { Product } from "@/lib/types";

type Loaded = { list: AccountStockAlerts; products: Product[] };

async function read(): Promise<Loaded> {
  const list = await api<AccountStockAlerts>("/api/account/stock-alerts");
  if (!list.productIds.length) return { list, products: [] };
  const { items = [] }: { items?: Product[] } = await storeRequest(`/products?ids=${encodeURIComponent(list.productIds.join(","))}&limit=50`);
  const byId = new Map(items.map((p) => [p.id, p]));
  return { list, products: list.productIds.flatMap((id) => byId.get(id) ?? []) };
}

export function AccountStockAlertsList() {
  const { account } = useSession();
  const [data, setData] = useState<Loaded | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    read().then(
      (loaded) => live && setData(loaded),
      (e) => live && setError(e instanceof ApiError && e.status === 404 ? "This isn’t available right now." : "We couldn’t open your list. Check your connection and try again."),
    );
    return () => {
      live = false;
    };
  }, [attempt]);

  async function remove(product: Product) {
    if (!account) return;
    setBusy(product.id);
    setError("");
    try {
      const list = await changeStockAlert(account.id, product.id, "DELETE");
      setData((current) => current && { list, products: current.products.filter((p) => p.id !== product.id) });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  if (error && !data)
    return (
      <div role="alert" className="rounded-[14px] border border-border p-6">
        <p>{error}</p>
        <button type="button" className={`${button} mt-4`} onClick={() => { setError(""); setAttempt((n) => n + 1); }}>
          Try again
        </button>
      </div>
    );
  if (!data) return <div className="h-64 animate-pulse rounded-[14px] bg-surface-soft" aria-busy="true" />;
  if (!data.products.length)
    return (
      <div className={emptyState}>
        <BellRing size={40} />
        <h2 className={emptyTitle}>You’re not waiting for anything.</h2>
        <p className={emptyText}>Tap “Notify me” on a sold-out product and we’ll tell you when it’s back.</p>
        <Link href="/shop" className={button}>Start browsing</Link>
      </div>
    );
  return (
    <>
      <p className="mb-5 text-[15px] text-text-muted">
        {data.list.enabled
          ? `You get one ${data.list.byEmail ? "email and one message in your notifications" : "message in your notifications"} for each. We stop waiting after ${data.list.days} days.`
          : "The shop has paused these messages. Your requests are kept and answered when they start again."}
      </p>
      {error && <p role="alert" className="mb-4 text-sm font-semibold text-red">{error}</p>}
      <ul className="grid gap-3">
        {data.products.map((product) => (
          <li key={product.id} className="flex items-center gap-4 rounded-[14px] border border-border p-3">
            <Link href={`/products/${product.slug}`} tabIndex={-1} aria-hidden="true" className={`relative size-16 flex-none overflow-hidden rounded-[10px] ${TINT_CLASS[productTint(product.category)].bg}`}>
              <StoreImage src={productImage(product)} alt="" sizes="64px" className="object-contain p-1 mix-blend-multiply" />
            </Link>
            <div className="min-w-0 flex-1">
              <Link href={`/products/${product.slug}`} className="line-clamp-2 text-[15px] font-semibold text-navy hover:text-blue">
                {product.name}
              </Link>
              <p className="mt-0.5 text-sm text-text-muted">
                {money(product.sellingPricePaise)} · {product.inStock ? <strong className="font-semibold text-icon-mint">In stock now</strong> : "Sold out"}
              </p>
            </div>
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => remove(product)}
              aria-label={`Stop waiting for ${product.name}`}
              className="h-10 flex-none rounded-full border border-border px-4 text-[13px] font-semibold text-navy enabled:hover:border-navy"
            >
              Remove
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
