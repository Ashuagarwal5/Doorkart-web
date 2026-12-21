import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowDown } from "lucide-react";
import { getCatalog, getProductPage } from "@/lib/store-api";
import { productImage } from "@/lib/format";
import { CatalogBrowser } from "@/components/catalog-browser";
import { StoreImage } from "@/components/product-card";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { shimmer } from "@/lib/ui";

export async function generateStaticParams() {
  const catalog = await getCatalog();
  const params = catalog.categories.map((c) => ({ slug: c.slug }));
  return params.length ? params : [{ slug: "_" }];
}

const intro = (c) =>
  c.description || `Shop ${c.name.toLowerCase()} at Doorkart: a thoughtfully chosen range, delivered to your door with Cash on Delivery available.`;

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const catalog = await getCatalog();
  const category = catalog.categories.find((c) => c.slug === slug);
  if (!category) return { title: "Category" };
  return {
    title: category.name,
    description: intro(category),
    alternates: { canonical: `/categories/${slug}` },
    openGraph: { title: `${category.name} | Doorkart`, description: intro(category) },
  };
}

export default async function Category({ params }) {
  const { slug } = await params;
  const [catalog, initial] = await Promise.all([
    getCatalog(),
    getProductPage({ limit: "12", page: "1", sort: "newest", category: slug }),
  ]);
  const index = catalog.categories.findIndex((c) => c.slug === slug);
  const category = catalog.categories[index];
  if (!category && !catalog.error) notFound();
  const name = category?.name || "Your next find";
  const match = catalog.products.find((p) => p.category.slug === slug && p.images.length);
  const image = category?.imageUrl || (match ? productImage(match) : null);
  const crumbs = [{ label: "Home", href: "/" }, { label: "Categories", href: "/categories" }, { label: name }];
  const variant = Math.max(0, index) % 3;

  const text = (tone) => (
    <>
      <Breadcrumb items={crumbs} tone={tone} />
            <h1 className={`display mt-3 text-[clamp(1.875rem,3.6vw,2.75rem)] ${tone === "light" ? "text-white" : "text-navy"}`}>{name}</h1>
      <p className={`mt-2 max-w-lg text-[15px] leading-[1.65] ${tone === "light" ? "text-white/80" : "text-sub"}`}>{category ? intro(category) : "Find a little something that feels like you."}</p>
      <Link href="#products" className={`mt-4 inline-flex items-center gap-2 text-sm font-semibold ${tone === "light" ? "text-white" : "text-navy"}`}>
        Browse products <ArrowDown size={16} />
      </Link>
    </>
  );

  return (
    <>
      {/* Three banner treatments so category pages share a system but don't look identical. */}
      {variant === 1 && image ? (
        <section className="relative isolate overflow-hidden bg-navy" aria-label={`${name} banner`}>
          <StoreImage className="-z-10 object-cover object-center" src={image} alt="" sizes="100vw" preload />
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#031a40f0_0%,#031a40b3_45%,#031a4040_100%)]" />
          <div className="container py-10 max-[760px]:py-8">{text("light")}</div>
        </section>
      ) : (
        <section className={variant === 2 ? "bg-mist" : ""} aria-label={`${name} banner`}>
          <div className={`container grid items-center gap-8 py-8 max-[900px]:grid-cols-1 max-[900px]:gap-5 max-[900px]:py-6 ${image ? (variant === 2 ? "grid-cols-[1fr_1.1fr]" : "grid-cols-[1.1fr_1fr]") : ""}`}>
            <div className={variant === 2 ? "min-[901px]:order-2" : ""}>{text("dark")}</div>
            {image && (
              <div className={`relative aspect-[16/9] overflow-hidden bg-soft ${variant === 2 ? "rounded-2xl min-[901px]:order-1" : "rounded-2xl"}`}>
                <StoreImage className="object-cover" src={image} alt="" sizes="(max-width: 900px) 100vw, 600px" preload />
              </div>
            )}
          </div>
        </section>
      )}
      <div id="products" className="container pt-6 pb-14 max-[760px]:pb-10">
        <Suspense fallback={<div className={`h-96 rounded-2xl ${shimmer}`} aria-busy="true" />}>
          <CatalogBrowser catalog={catalog} category={slug} initial={initial} />
        </Suspense>
      </div>
    </>
  );
}
