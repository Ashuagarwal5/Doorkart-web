import type { Metadata } from "next";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { WishlistPage } from "@/components/wishlist";
import { pageLead, pageSection, pageTitle } from "@/lib/ui";

export const metadata: Metadata = {
  title: "Your wishlist",
  robots: { index: false, follow: false },
};

export default function Wishlist() {
  return (
    <div className={pageSection}>
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Wishlist" }]} />
      <header className="pt-4 pb-6">
        <h1 className={pageTitle}>Your wishlist</h1>
        <p className={`${pageLead} mt-2`}>Saved on this device. Prices and stock can change, so check them before you order.</p>
      </header>
      <WishlistPage />
    </div>
  );
}
