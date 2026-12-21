import { Suspense } from "react";
import type { Metadata } from "next";
import { getBrands, getCatalog, getProductPage, listingCatalog } from "@/lib/store-api";
import { PAGE_SIZE, topLevel } from "@/lib/merch";
import { CatalogBrowser } from "@/components/catalog-browser";
import { CategoryChips, ListingSkeleton } from "@/components/listing";
import { Breadcrumb } from "@/components/ui/breadcrumb";

export const metadata: Metadata = {
  title: "Shop all products",
  description: "Browse stationery, gifts, toys, sports, decoration and fragrances at DoorKart. Cash on Delivery available.",
  alternates: { canonical: "/shop" },
};

// Everything here is cached and URL-independent; the filters are read in the browser (CatalogBrowser).
async function ShopCatalog() {
  const [catalog, initial, brands] = await Promise.all([
    getCatalog(),
    getProductPage({ limit: String(PAGE_SIZE), page: "1", sort: "newest" }),
    getBrands(),
  ]);
  return (
    <>
      <div className="mt-5">
        <CategoryChips items={topLevel(catalog.categories)} all={catalog.categories} />
      </div>
      <div className="mt-8">
        <CatalogBrowser catalog={listingCatalog(catalog)} initial={initial} brands={brands} />
      </div>
    </>
  );
}

export default function Shop() {
  return (
    <div className="container pt-5 pb-14 max-[760px]:pb-10">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Shop" }]} />
      <header className="mt-4">
        <h1 className="display text-[clamp(1.875rem,3.4vw,2.75rem)] font-extrabold text-navy">Shop all products</h1>
        <p className="mt-1.5 max-w-xl text-[15px] text-text-muted">Stationery, gifts, toys, sports, decoration and fragrances from the DoorKart shop.</p>
      </header>
      <Suspense fallback={<div className="mt-8"><ListingSkeleton /></div>}>
        <ShopCatalog />
      </Suspense>
    </div>
  );
}
