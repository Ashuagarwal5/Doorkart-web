import { Suspense } from "react";
import { getCatalog } from "@/lib/store-api";
import { CatalogBrowser } from "@/components/catalog-browser";
import { eyebrow, pageHeading, pageLead, pageLoading, pageSection, pageTitle, serif } from "@/lib/ui";

export const metadata = { title: "Shop all finds" };

async function ShopCatalog() {
  return <CatalogBrowser catalog={await getCatalog()} />;
}

export default function Shop() {
  return (
    <div className={pageSection}>
      <div className={pageHeading}>
        <span className={eyebrow}>A WORLD OF EVERYDAY POSSIBILITIES</span>
        <h1 className={pageTitle}>
          Find your next <em className={serif}>favourite.</em>
        </h1>
        <p className={pageLead}>
          A little inspiration for your desk, your home, and the people you love.
        </p>
      </div>
      <Suspense fallback={<p className={pageLoading}>Loading the collection…</p>}>
        <ShopCatalog />
      </Suspense>
    </div>
  );
}
