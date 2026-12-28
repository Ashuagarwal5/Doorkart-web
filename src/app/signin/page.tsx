import { Suspense } from "react";
import type { Metadata } from "next";
import { PackageSearch, ShieldCheck, Wallet } from "lucide-react";
import { getAuthConfig } from "@/lib/store-api";
import { SignInForm } from "@/components/sign-in-form";

export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: false } };

async function Form() {
  const config = await getAuthConfig();
  return (
    <SignInForm
      emailEnabled={config?.emailEnabled ?? false}
      googleClientId={config?.google.enabled ? config.google.webClientId : null}
      resendSeconds={config?.otp.resendInSeconds ?? 60}
      unavailable={!config}
    />
  );
}

export default function SignIn() {
  return (
    // data-slim-footer: a one-line footer on phones (globals.css).
    <div className="container pt-8 pb-14" data-slim-footer>
      <div className="grid grid-cols-[1fr_1.1fr] overflow-hidden rounded-[14px] border border-border max-[860px]:grid-cols-1">
        <aside className="flex flex-col justify-center gap-6 bg-blue px-12 py-14 text-white max-[860px]:px-6 max-[860px]:py-8">
          <h1 className="editorial text-[clamp(1.875rem,3.2vw,2.5rem)]">Sign in to DoorKart</h1>
          <p className="max-w-sm text-[15px] leading-[1.7] text-white/85">
            One account for the website and the DoorKart app. No password: we email you a 6-digit code.
          </p>
          <ul className="grid gap-3.5 text-[15px] text-white/90 max-[860px]:hidden [&_li]:flex [&_li]:items-center [&_li]:gap-3">
            <li>
              <Wallet size={19} className="text-orange" aria-hidden="true" /> Place Cash on Delivery orders
            </li>
            <li>
              <PackageSearch size={19} className="text-orange" aria-hidden="true" /> Follow your orders
            </li>
            <li>
              <ShieldCheck size={19} className="text-orange" aria-hidden="true" /> Save your delivery addresses
            </li>
          </ul>
        </aside>
        <section className="self-center px-12 py-14 max-[860px]:px-6 max-[860px]:py-9">
          <Suspense fallback={<div className="h-64 animate-pulse rounded-[14px] bg-surface-soft" aria-busy="true" />}>
            <Form />
          </Suspense>
        </section>
      </div>
    </div>
  );
}
