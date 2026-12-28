import { Suspense } from "react";
import type { Metadata } from "next";
import { getCatalog } from "@/lib/store-api";
import { Checkout } from "@/components/checkout";
import { RequireSession } from "@/components/require-session";

export const metadata: Metadata = { title: "Checkout", robots: { index: false, follow: false } };

async function CheckoutContent() {
  const { demo } = await getCatalog();
  return <Checkout demo={demo} />;
}

// Signed-in only: without a session the customer signs in and comes straight back here.
export default function CheckoutPage() {
  return (
    // data-checkout, data-slim-footer: no tab bar and a one-line footer on phones (globals.css).
    <div className="container pt-6 pb-14" data-checkout data-slim-footer>
      <h1 className="display mb-6 text-[clamp(1.875rem,3.4vw,2.5rem)] font-extrabold text-navy">Checkout</h1>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-[14px] bg-surface-soft" aria-busy="true" />}>
        <RequireSession next="/checkout">
          <CheckoutContent />
        </RequireSession>
      </Suspense>
    </div>
  );
}
