"use client";
import Link from "next/link";
import { ArrowRight, PackageSearch } from "lucide-react";
import { useSession } from "./session";

/** Points signed-in customers (and anyone who ordered with an account) to their account orders. */
export function OrdersIntro() {
  const { account, status } = useSession();
  return (
    <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-[14px] bg-blue-tint p-5">
      <span className="flex items-center gap-3">
        <PackageSearch size={24} className="flex-none text-blue" aria-hidden="true" />
        <span className="text-[15px] text-text">
          <strong className="block text-navy">{account ? "Your orders are in your account" : "Ordered with an account?"}</strong>
          Orders from the website and the DoorKart app, with their progress and returns.
        </span>
      </span>
      <Link
        href={account ? "/account/orders" : "/signin?next=/account/orders"}
        className="inline-flex h-11 items-center gap-2 rounded-full bg-blue px-5 text-sm font-semibold text-white hover:bg-blue-hover"
        aria-busy={status === "loading"}
      >
        {account ? "See your orders" : "Sign in to see your orders"} <ArrowRight size={16} />
      </Link>
    </div>
  );
}
