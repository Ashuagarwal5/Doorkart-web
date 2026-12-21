import { Suspense } from "react";
import type { Metadata } from "next";
import { AccountPage } from "@/components/account-page";
import { RequireSession } from "@/components/require-session";
import { Breadcrumb } from "@/components/ui/breadcrumb";

export const metadata: Metadata = { title: "Your account", robots: { index: false, follow: false } };

export default function Account() {
  return (
    <div className="container pt-5 pb-14">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Your account" }]} />
      <h1 className="display mt-4 mb-6 text-[clamp(1.875rem,3.4vw,2.5rem)] font-extrabold text-navy">Your account</h1>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-[14px] bg-surface-soft" aria-busy="true" />}>
        <RequireSession next="/account">
          <AccountPage />
        </RequireSession>
      </Suspense>
    </div>
  );
}
