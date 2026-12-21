import { Suspense } from "react";
import type { Metadata } from "next";
import { OrderConfirmed } from "@/components/order-confirmed";

export const metadata: Metadata = { title: "Order placed", robots: { index: false, follow: false } };

export default function OrderSuccess() {
  return (
    <div className="container pt-8 pb-14">
      <Suspense fallback={<div className="h-72 animate-pulse rounded-[14px] bg-surface-soft" aria-busy="true" />}>
        <OrderConfirmed />
      </Suspense>
    </div>
  );
}
