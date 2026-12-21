import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { getCatalog } from "@/lib/store-api";
import { TINT_CLASS, categoryTint, topLevel } from "@/lib/merch";
import { CategoryIcon } from "@/components/category-icon";
import { StoreImage } from "@/components/product-card";
import { Breadcrumb } from "@/components/ui/breadcrumb";

export const metadata: Metadata = {
  title: "All categories",
  description: "Explore DoorKart by category: stationery, gifts, toys, sports, decoration and fragrances.",
  alternates: { canonical: "/categories" },
};

// Dev-only check off for this page, like the home page (see app/page.tsx): the page is still prerendered.
export const instant = false;

export default async function Categories() {
  const { categories, error } = await getCatalog();
  const tops = topLevel(categories);
  return (
    <div className="container pt-5 pb-14 max-[760px]:pb-10">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Categories" }]} />
      <header className="mt-4">
        <h1 className="display text-[clamp(1.875rem,3.4vw,2.75rem)] font-extrabold text-navy">All categories</h1>
        <p className="mt-1.5 text-[15px] text-text-muted">
          {categories.length} categories in {tops.length} departments.
        </p>
      </header>
      {error && (
        <p role="alert" className="mt-6 rounded-[12px] border border-[#efc6bb] bg-[#fff3ef] px-4 py-3 text-sm text-[#8f2f21]">
          {error}
        </p>
      )}
      <div className="mt-8 grid gap-6">
        {tops.map((top) => {
          const tint = TINT_CLASS[categoryTint(top, categories)];
          const kids = categories.filter((c) => c.parentId === top.id);
          return (
            <section key={top.id} className={`grid grid-cols-[280px_1fr] gap-6 rounded-[14px] p-6 ${tint.bg} max-[900px]:grid-cols-1 max-[760px]:p-4`} aria-labelledby={`dept-${top.slug}`}>
              <Link href={`/categories/${top.slug}`} className="group flex items-center gap-4 self-start">
                <span className={`relative grid size-20 flex-none place-items-center overflow-hidden rounded-full bg-white ${tint.icon}`}>
                  {top.imageUrl ? <StoreImage src={top.imageUrl} alt="" sizes="80px" className="object-contain p-2" /> : <CategoryIcon slug={top.slug} size={34} />}
                </span>
                <span>
                  <h2 id={`dept-${top.slug}`} className="font-heading text-xl font-extrabold text-navy group-hover:text-blue">
                    {top.name}
                  </h2>
                  <span className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-blue">
                    Shop all <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
                  </span>
                </span>
              </Link>
              {kids.length > 0 ? (
                <ul className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-2.5 max-[560px]:grid-cols-2">
                  {kids.map((c) => (
                    <li key={c.id}>
                      <Link href={`/categories/${c.slug}`} className="flex h-full items-center gap-3 rounded-[12px] bg-white p-3 text-sm font-medium text-navy transition-colors hover:text-blue">
                        <span className={`grid size-9 flex-none place-items-center rounded-full ${tint.bg} ${tint.icon}`}>
                          <CategoryIcon slug={c.slug} size={17} />
                        </span>
                        <span className="leading-tight">{c.name}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                top.description && <p className="self-center text-[15px] text-text-muted">{top.description}</p>
              )}
            </section>
          );
        })}
      </div>
      {!categories.length && !error && <p className="py-8 text-[15px] text-text-muted">Categories will appear as the collection grows.</p>}
    </div>
  );
}
