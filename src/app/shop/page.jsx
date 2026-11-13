import { Suspense } from "react";
import { getCatalog } from "@/lib/store-api";
import { CatalogBrowser } from "@/components/catalog-browser";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { pageLead, pageSection, pageTitle, shimmer } from "@/lib/ui";

export const metadata = {
  title: "Shop all",
  description: "Browse stationery, gifts, toys and everyday favourites at Doorkart. Cash on Delivery available.",
  alternates: { canonical: "/shop" },
};

async function ShopCatalog() {
  return <CatalogBrowser catalog={await getCatalog()} />;
}

export default function Shop() {
  return (
    <div className={pageSection}>
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Shop" }]} />
      <header className="pt-4 pb-5">
        <h1 className={pageTitle}>Shop all products</h1>
        <p className={`${pageLead} mt-2`}>Stationery, gifts, toys and everyday favourites.</p>
      </header>
      <Suspense fallback={<div className={`h-96 rounded-2xl ${shimmer}`} aria-busy="true" />}>
        <ShopCatalog />
      </Suspense>
    </div>
  );
}
