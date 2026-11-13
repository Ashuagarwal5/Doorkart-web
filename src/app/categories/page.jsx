import Link from "next/link";
import { ArrowUpRight, Shapes } from "lucide-react";
import { getCatalog } from "@/lib/store-api";
import { productImage } from "@/lib/format";
import { StoreImage } from "@/components/product-card";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { errorNotice, eyebrow, pageLead, pageSection, pageTitle } from "@/lib/ui";

export const metadata = {
  title: "Categories",
  description: "Explore Doorkart by category: stationery, gifts, toys and more.",
  alternates: { canonical: "/categories" },
};

export default async function Categories() {
  const { categories, products, error } = await getCatalog();
  const imageFor = (c) => {
    if (c.imageUrl) return c.imageUrl;
    const match = products.find((p) => p.category.slug === c.slug && p.images.length);
    return match ? productImage(match) : null;
  };
  return (
    <div className={pageSection}>
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Categories" }]} />
      <header className="pt-8 pb-10">
        <span className={eyebrow}>Browse</span>
        <h1 className={pageTitle}>Explore the <em className="text-blue">Little Joys</em></h1>
        <p className={`${pageLead} mt-5`}>Pick a category and follow your curiosity.</p>
      </header>
      {error && <p role="alert" className={errorNotice}>{error}</p>}
      <div className="grid grid-cols-3 gap-6 max-[900px]:grid-cols-2 max-[560px]:grid-cols-1">
        {categories.map((c) => {
          const image = imageFor(c);
          return (
            <Link className="group block min-w-0" href={`/categories/${c.slug}`} key={c.id}>
              <div className="relative grid aspect-[4/5] place-items-center overflow-hidden rounded-3xl bg-soft">
                {image ? (
                  <StoreImage className="object-cover transition-transform duration-[1200ms] ease-soft group-hover:scale-[1.05]" src={image} alt="" sizes="(max-width: 560px) 100vw, 33vw" />
                ) : (
                  <Shapes size={48} strokeWidth={1} className="text-blue/50" />
                )}
              </div>
              <div className="mt-4 flex items-center justify-between gap-3">
                <h2 className="display text-3xl text-navy">{c.name}</h2>
                <ArrowUpRight size={20} className="text-orange transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
              <p className="mt-1 text-sm leading-[1.7] text-sub">{c.description || `Shop ${c.name.toLowerCase()} at Doorkart.`}</p>
            </Link>
          );
        })}
      </div>
      {!categories.length && !error && <p className="py-8 text-[15px] text-muted">Categories will appear as the collection grows.</p>}
    </div>
  );
}
