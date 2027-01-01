import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ReplacementRequest } from "@/components/replacement-request";
import { RequireSession } from "@/components/require-session";

export const metadata: Metadata = { title: "Replace a faulty item", robots: { index: false, follow: false } };

type Props = { params: Promise<{ orderNumber: string }> };

async function Content({ params }: Props) {
  const { orderNumber } = await params;
  if (!/^(DK|BN)-\d{8}-\d{4,}$/.test(orderNumber)) notFound();
  return (
    <RequireSession next={`/account/orders/${orderNumber}/replace`}>
      <ReplacementRequest orderNumber={orderNumber} />
    </RequireSession>
  );
}

export default function ReplacePage({ params }: Props) {
  return (
    <div className="container max-w-3xl pt-5 pb-14">
      <Suspense fallback={<div className="h-72 animate-pulse rounded-[14px] bg-surface-soft" aria-busy="true" />}>
        <Content params={params} />
      </Suspense>
    </div>
  );
}
