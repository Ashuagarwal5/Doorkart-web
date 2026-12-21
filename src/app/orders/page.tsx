import type { Metadata } from "next";
import { Orders } from "@/components/orders";
import { OrdersIntro } from "@/components/orders-intro";

export const metadata: Metadata = { title: "Track your order", robots: { index: false, follow: false } };

// Signed-in customers see their orders in the account. The tracker below is kept for orders placed as a guest
// before sign-in was required (it uses the tracking token saved on this device at the time).
export default function OrdersPage() {
  return (
    <div className="container pt-6 pb-14">
      <OrdersIntro />
      <h2 className="font-heading text-xl font-bold text-navy">Track a guest order</h2>
      <p className="mt-1 mb-4 text-sm text-text-muted">For orders placed on this website without an account, before sign-in was required.</p>
      <Orders />
    </div>
  );
}
