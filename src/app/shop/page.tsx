import { Suspense } from "react";
import type { Metadata } from "next";
import { getBrands, getCatalog, getProductPage, listingCatalog } from "@/lib/store-api";
import { PAGE_SIZE, topLevel } from "@/lib/merch";
import { CatalogBrowser } from "@/components/catalog-browser";
import { CategoryChips, ListingSkeleton } from "@/components/listing";
import { ShopHeading } from "@/components/shop-heading";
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

async function ShopTitle() {
  const { categories } = await getCatalog();
  return <ShopHeading names={Object.fromEntries(categories.map((c) => [c.slug, c.name]))} />;
}

export default function Shop() {
  return (
    <div className="container pt-5 pb-14 max-[760px]:pb-10">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Shop" }]} />
      <ShopTitle />
      <Suspense fallback={<div className="mt-8"><ListingSkeleton /></div>}>
        <ShopCatalog />
      </Suspense>
    </div>
  );
}
