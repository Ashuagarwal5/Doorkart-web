import { Suspense } from "react";
import type { Metadata } from "next";
import { getCatalog } from "@/lib/store-api";
import { CartPage } from "@/components/cart-page";

export const metadata: Metadata = { title: "Your bag", robots: { index: false, follow: false } };

async function CartContent() {
  const { demo } = await getCatalog();
  return <CartPage demo={demo} />;
}

export default function Cart() {
  return (
    <div className="container pt-6 pb-14">
      <Suspense fallback={<div className="h-64 animate-pulse rounded-[14px] bg-surface-soft" aria-busy="true" />}>
        <CartContent />
      </Suspense>
    </div>
  );
}
