import { Suspense } from "react";
import type { Metadata } from "next";
import { AccountOrders } from "@/components/account-orders";
import { RequireSession } from "@/components/require-session";
import { Breadcrumb } from "@/components/ui/breadcrumb";

export const metadata: Metadata = { title: "Your orders", robots: { index: false, follow: false } };

export default function OrdersPage() {
  return (
    <div className="container max-w-4xl pt-5 pb-14">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Your account", href: "/account" }, { label: "Orders" }]} />
      <h1 className="display mt-4 mb-6 text-[clamp(1.875rem,3.4vw,2.5rem)] font-extrabold text-navy">Your orders</h1>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-[14px] bg-surface-soft" aria-busy="true" />}>
        <RequireSession next="/account/orders">
          <AccountOrders />
        </RequireSession>
      </Suspense>
    </div>
  );
}
