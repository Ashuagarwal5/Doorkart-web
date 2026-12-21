import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OrderDetail } from "@/components/order-detail";
import { RequireSession } from "@/components/require-session";

export const metadata: Metadata = { title: "Order details", robots: { index: false, follow: false } };

type Props = { params: Promise<{ orderNumber: string }> };

async function Content({ params }: Props) {
  const { orderNumber } = await params;
  if (!/^(DK|BN)-\d{8}-\d{4,}$/.test(orderNumber)) notFound();
  return (
    <RequireSession next={`/account/orders/${orderNumber}`}>
      <OrderDetail orderNumber={orderNumber} />
    </RequireSession>
  );
}

export default function OrderPage({ params }: Props) {
  return (
    <div className="container max-w-5xl pt-5 pb-14">
      <Suspense fallback={<div className="h-80 animate-pulse rounded-[14px] bg-surface-soft" aria-busy="true" />}>
        <Content params={params} />
      </Suspense>
    </div>
  );
}
