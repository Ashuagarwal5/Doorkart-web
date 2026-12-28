import type { Metadata } from "next";
import { GuestOrders } from "@/components/guest-orders";
import { OrdersIntro } from "@/components/orders-intro";

export const metadata: Metadata = { title: "Track your order", robots: { index: false, follow: false } };

// Signed-in customers see their orders in the account. The form is kept for orders placed as a guest, before sign-in
// was required.
export default function OrdersPage() {
  return (
    <div className="container pt-6 pb-14">
      <h1 className="display mb-6 text-[clamp(1.875rem,3.4vw,2.5rem)] font-extrabold text-navy">Track your order</h1>
      <OrdersIntro />
      <GuestOrders />
    </div>
  );
}
