import { notFound } from "next/navigation";
import Link from "next/link";
import { getCatalog, getProduct } from "@/lib/store-api";
import { ProductDetail } from "@/components/product-detail";
import { ProductCard } from "@/components/product-card";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { button, eyebrow, pageSection, productGrid } from "@/lib/ui";

export async function generateStaticParams() {
  const catalog = await getCatalog();
  const params = catalog.products.map((p) => ({ slug: p.slug }));
  return params.length ? params : [{ slug: "_" }];
}

const origin = () => (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
const absolute = (url) => (url.startsWith("http") ? url : `${origin()}${url}`);

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const { product } = await getProduct(slug);
  if (!product) return { title: "Product" };
  const description = (product.description || `${product.name} from Doorkart.`).slice(0, 160);
  const image = product.images.find((i) => i.mediaType !== "VIDEO")?.url;
  return {
    title: product.name,
    description,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: {
      title: `${product.name} | Doorkart`,
      description,
      type: "website",
      ...(image ? { images: [{ url: image, alt: product.name }] } : {}),
    },
  };
}

export default async function ProductPage({ params }) {
  const { slug } = await params;
  const { product, demo, error } = await getProduct(slug);
  if (error)
    return (
      <div className={`${pageSection} flex flex-col items-start gap-5`}>
        <span className={eyebrow}>Product unavailable</span>
        <h1 className="display text-5xl text-navy">We couldn’t open this find.</h1>
        <p role="alert" className="text-sub">{error}</p>
        <Link href="/shop" className={button}>Back to the shop</Link>
      </div>
    );
  if (!product) notFound();
  const catalog = await getCatalog();
  const related = catalog.products
    .filter((p) => p.category.slug === product.category.slug && p.id !== product.id)
    .slice(0, 4);
  const more = related.length
    ? related
    : catalog.products.filter((p) => p.id !== product.id).slice(0, 4);

  // Structured data uses only real catalogue values (no ratings or reviews).
  const schema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: product.sku,
    description: product.description || undefined,
    category: product.category.name,
    image: product.images.filter((i) => i.mediaType !== "VIDEO").map((i) => absolute(i.url)),
    brand: { "@type": "Brand", name: "Doorkart" },
    offers: {
      "@type": "Offer",
      url: `${origin()}/products/${product.slug}`,
      priceCurrency: "INR",
      price: (product.sellingPricePaise / 100).toFixed(2),
      availability: product.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
    },
  };

  return (
    <div className={pageSection}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
      <Breadcrumb
        className="mb-8"
        items={[
          { label: "Home", href: "/" },
          { label: "Shop", href: "/shop" },
          { label: product.category.name, href: `/categories/${product.category.slug}` },
          { label: product.name },
        ]}
      />
      <ProductDetail product={product} demo={demo} />
      {more.length > 0 && (
        <section className="pt-28 max-[760px]:pt-20" aria-labelledby="related-title">
          <div className="mb-10 flex items-end justify-between gap-6">
            <div>
              <span className={eyebrow}>Keep exploring</span>
              <h2 id="related-title" className="display mt-4 text-[clamp(2rem,3.6vw,3rem)] text-navy">You May Also Love</h2>
            </div>
          </div>
          <div className={productGrid}>
            {more.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
