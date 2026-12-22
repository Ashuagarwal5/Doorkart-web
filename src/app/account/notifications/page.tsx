import { Suspense } from "react";
import type { Metadata } from "next";
import { AccountNotifications } from "@/components/account-notifications";
import { RequireSession } from "@/components/require-session";
import { Breadcrumb } from "@/components/ui/breadcrumb";

export const metadata: Metadata = { title: "Notifications", robots: { index: false, follow: false } };

export default function NotificationsPage() {
  return (
    <div className="container max-w-3xl pt-5 pb-14">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Your account", href: "/account" }, { label: "Notifications" }]} />
      <h1 className="display mt-4 mb-6 text-[clamp(1.875rem,3.4vw,2.5rem)] font-extrabold text-navy">Notifications</h1>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-[14px] bg-surface-soft" aria-busy="true" />}>
        <RequireSession next="/account/notifications">
          <AccountNotifications />
        </RequireSession>
      </Suspense>
    </div>
  );
}
