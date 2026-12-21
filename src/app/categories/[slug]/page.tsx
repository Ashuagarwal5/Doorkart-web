import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getBrands, getCatalog, getProductPage, listingCatalog } from "@/lib/store-api";
import { PAGE_SIZE, TINT_CLASS, categoryTint } from "@/lib/merch";
import type { Category } from "@/lib/types";
import { CatalogBrowser } from "@/components/catalog-browser";
import { CategoryChips, ListingSkeleton } from "@/components/listing";
import { CategoryIcon } from "@/components/category-icon";
import { StoreImage } from "@/components/product-card";
import { Breadcrumb } from "@/components/ui/breadcrumb";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const catalog = await getCatalog();
  const params = catalog.categories.map((c) => ({ slug: c.slug }));
  return params.length ? params : [{ slug: "_" }];
}

const intro = (c: Category) =>
  c.description || `Shop ${c.name.toLowerCase()} at DoorKart, your local shop. Cash on Delivery available.`;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const catalog = await getCatalog();
  const category = catalog.categories.find((c) => c.slug === slug);
  if (!category) return { title: "Category" };
  return {
    title: category.name,
    description: intro(category),
    alternates: { canonical: `/categories/${slug}` },
    openGraph: { title: `${category.name} | DoorKart`, description: intro(category) },
  };
}

// The slug is URL data, so it is read inside Suspense: the rest of the page (header, footer) stays in the
// shared App Shell and the category streams in.
export default function CategoryPage({ params }: Props) {
  return (
    <div className="container pt-5 pb-14 max-[760px]:pb-10">
      <Suspense
        fallback={
          <>
            <div className="h-4 w-48 animate-pulse rounded bg-surface-soft" />
            <div className="mt-4 h-[148px] animate-pulse rounded-[14px] bg-surface-soft" />
            <div className="mt-8">
              <ListingSkeleton />
            </div>
          </>
        }
      >
        <CategoryContent params={params} />
      </Suspense>
    </div>
  );
}

async function CategoryContent({ params }: Props) {
  const { slug } = await params;
  const [catalog, initial, brands] = await Promise.all([
    getCatalog(),
    getProductPage({ limit: String(PAGE_SIZE), page: "1", sort: "newest", category: slug }),
    getBrands(),
  ]);
  const { categories } = catalog;
  const category = categories.find((c) => c.slug === slug);
  if (!category && !catalog.error) notFound();
  const name = category?.name || "Category";
  const parent = category?.parentId ? categories.find((c) => c.id === category.parentId) : null;
  const children = category ? categories.filter((c) => c.parentId === category.id) : [];
  const siblings = parent ? categories.filter((c) => c.parentId === parent.id) : [];
  const tint = TINT_CLASS[category ? categoryTint(category, categories) : "sky"];
  const total = initial?.pagination.total;
  const image = category?.imageUrl || null;

  const crumbs = [
    { label: "Home", href: "/" },
    { label: "Shop", href: "/shop" },
    ...(parent ? [{ label: parent.name, href: `/categories/${parent.slug}` }] : []),
    { label: name },
  ];

  return (
    <>
      <Breadcrumb items={crumbs} />
      <header className={`relative mt-4 flex items-center gap-6 overflow-hidden rounded-[14px] p-7 ${tint.bg} max-[760px]:gap-4 max-[760px]:p-5`}>
        <span className={`relative grid size-24 flex-none place-items-center overflow-hidden rounded-full bg-white ${tint.icon} max-[760px]:size-16`}>
          {image ? (
            <StoreImage src={image} alt="" sizes="96px" className="object-contain p-3" />
          ) : (
            <CategoryIcon slug={slug} size={40} />
          )}
        </span>
        <div className="min-w-0">
          <h1 className="display text-[clamp(1.75rem,3.2vw,2.5rem)] font-extrabold text-navy">{name}</h1>
          <p className="mt-1 max-w-2xl text-[15px] leading-[1.6] text-text-muted">{category ? intro(category) : ""}</p>
          {typeof total === "number" && (
            <p className="mt-2 text-sm font-semibold text-navy">
              {total} {total === 1 ? "product" : "products"}
              {children.length > 0 && ` in ${children.length} ${children.length === 1 ? "sub-category" : "sub-categories"}`}
            </p>
          )}
        </div>
      </header>

      {(children.length > 0 || siblings.length > 0) && (
        <div className="mt-5">
          <CategoryChips items={children.length ? children : siblings} all={categories} current={slug} />
        </div>
      )}

      <div id="products" className="mt-8">
        <CatalogBrowser catalog={listingCatalog(catalog)} category={slug} initial={initial} brands={brands} />
      </div>
    </>
  );
}
