import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowDown } from "lucide-react";
import { getCatalog } from "@/lib/store-api";
import { productImage } from "@/lib/format";
import { CatalogBrowser } from "@/components/catalog-browser";
import { StoreImage } from "@/components/product-card";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { eyebrow, shimmer } from "@/lib/ui";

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
  const catalog = await getCatalog();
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
      <span className={`${eyebrow} mt-8 ${tone === "light" ? "text-[#ffc480]" : ""}`}>Collection</span>
      <h1 className={`display mt-4 text-[clamp(3rem,6.5vw,5.5rem)] ${tone === "light" ? "text-white" : "text-navy"}`}>{name}</h1>
      <p className={`mt-5 max-w-lg text-base leading-[1.8] ${tone === "light" ? "text-white/80" : "text-sub"}`}>{category ? intro(category) : "Find a little something that feels like you."}</p>
      <Link href="#products" className={`mt-7 inline-flex items-center gap-2 text-sm font-semibold ${tone === "light" ? "text-white" : "text-navy"}`}>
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
          <div className="container py-24 max-[760px]:py-16">{text("light")}</div>
        </section>
      ) : (
        <section className={variant === 2 ? "bg-mist" : ""} aria-label={`${name} banner`}>
          <div className={`container grid items-center gap-12 py-14 max-[900px]:grid-cols-1 max-[900px]:gap-8 max-[900px]:py-10 ${image ? (variant === 2 ? "grid-cols-[1fr_1.1fr]" : "grid-cols-[1.1fr_1fr]") : ""}`}>
            <div className={variant === 2 ? "min-[901px]:order-2" : ""}>{text("dark")}</div>
            {image && (
              <div className={`relative aspect-[5/4] overflow-hidden bg-soft ${variant === 2 ? "rounded-t-[999px] rounded-b-3xl min-[901px]:order-1" : "rounded-[2rem]"}`}>
                <StoreImage className="object-cover" src={image} alt="" sizes="(max-width: 900px) 100vw, 600px" preload />
              </div>
            )}
          </div>
        </section>
      )}
      <div id="products" className="container pt-10 pb-24 max-[760px]:pb-16">
        <Suspense fallback={<div className={`h-96 rounded-2xl ${shimmer}`} aria-busy="true" />}>
          <CatalogBrowser catalog={catalog} category={slug} />
        </Suspense>
      </div>
    </>
  );
}
