import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { getAllProducts, getCatalog, getProduct, getProductPage, getReviews } from "@/lib/store-api";
import type { Product } from "@/lib/types";
import { button } from "@/lib/ui";
import { ProductDetail } from "@/components/product-detail";
import { ProductCard } from "@/components/product-card";
import { Row } from "@/components/home/product-tabs";
import { RecentlyViewed } from "@/components/recently-viewed";
import { Reviews } from "@/components/reviews";
import { WriteReview } from "@/components/write-review";
import { Breadcrumb } from "@/components/ui/breadcrumb";

type Props = { params: Promise<{ slug: string }> };

// Prebuild every product, not only the newest: shoppers arrive on any product from search or a shared link, and a
// prebuilt page is served at once with its description in the <head>. New products still work: they get the App
// Shell first and are cached after their first visit.
export async function generateStaticParams() {
  const products = await getAllProducts();
  const list = products.length ? products : (await getCatalog()).products;
  return list.length ? list.map((p) => ({ slug: p.slug })) : [{ slug: "_" }];
}

const origin = () => (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
const absolute = (url: string) => (url.startsWith("http") ? url : `${origin()}${url}`);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { product } = await getProduct(slug);
  if (!product) return { title: "Product" };
  const description = (product.description || `${product.name} from DoorKart. Cash on Delivery available.`).slice(0, 160);
  const image = product.images.find((i) => i.mediaType !== "VIDEO")?.url;
  return {
    title: product.name,
    description,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: {
      title: `${product.name} | DoorKart`,
      description,
      type: "website",
      ...(image ? { images: [{ url: image, alt: product.name }] } : {}),
    },
  };
}

// The slug is URL data, so it is read inside Suspense; the header and footer stay in the shared App Shell.
export default function ProductPage({ params }: Props) {
  return (
    <div className="container pt-5 pb-14 max-[760px]:pb-24">
      <Suspense fallback={<ProductSkeleton />}>
        <ProductContent params={params} />
      </Suspense>
    </div>
  );
}

function ProductSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading product">
      <div className="h-4 w-64 animate-pulse rounded bg-surface-soft" />
      <div className="mt-5 grid grid-cols-[1.05fr_1fr] gap-12 max-[900px]:grid-cols-1 max-[900px]:gap-6">
        <div className="aspect-square animate-pulse rounded-[14px] bg-surface-soft" />
        <div className="grid content-start gap-4">
          <div className="h-9 w-4/5 animate-pulse rounded bg-surface-soft" />
          <div className="h-8 w-1/3 animate-pulse rounded bg-surface-soft" />
          <div className="mt-4 h-12 animate-pulse rounded-full bg-surface-soft" />
          <div className="h-12 animate-pulse rounded-full bg-surface-soft" />
          <div className="mt-2 h-32 animate-pulse rounded-[14px] bg-surface-soft" />
        </div>
      </div>
    </div>
  );
}

async function ProductContent({ params }: Props) {
  const { slug } = await params;
  const { product, demo, error } = await getProduct(slug);
  if (error)
    return (
      <div className="flex min-h-[40vh] flex-col items-start justify-center gap-4">
        <h1 className="display text-3xl font-extrabold text-navy">We couldn’t open this product.</h1>
        <p role="alert" className="text-text-muted">
          {error}
        </p>
        <Link href="/shop" className={button}>
          Back to the shop
        </Link>
      </div>
    );
  if (!product) notFound();
  // The backend also finds a product by its id (notifications and reviews link that way): use the real address.
  if (product.slug !== slug) permanentRedirect(`/products/${product.slug}`);

  const parent = product.category.parent;
  const [related, reviews] = await Promise.all([
    getProductPage({ category: product.category.slug, limit: "11", sort: "newest" }),
    getReviews(product.id),
  ]);
  let more: Product[] = (related?.items || []).filter((p) => p.id !== product.id).slice(0, 10);
  // A small category: fill up from the parent category.
  if (more.length < 4 && parent) {
    const wider = await getProductPage({ category: parent.slug, limit: "11", sort: "newest" });
    const seen = new Set([product.id, ...more.map((p) => p.id)]);
    more = [...more, ...(wider?.items || []).filter((p) => !seen.has(p.id))].slice(0, 10);
  }
  const categoryPath = [parent?.name, product.category.name].filter(Boolean).join(" › ");

  // Structured data uses only real catalogue values; ratings only when real reviews exist.
  const images = product.images.filter((i) => i.mediaType !== "VIDEO").map((i) => absolute(i.url));
  const schema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    ...(product.sku ? { sku: product.sku } : {}),
    ...(product.description ? { description: product.description } : {}),
    category: categoryPath,
    ...(images.length ? { image: images } : {}),
    ...(product.brand ? { brand: { "@type": "Brand", name: product.brand } } : {}),
    offers: {
      "@type": "Offer",
      url: `${origin()}/products/${product.slug}`,
      priceCurrency: "INR",
      price: (product.sellingPricePaise / 100).toFixed(2),
      availability: product.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: { "@type": "Organization", name: "DoorKart" },
    },
    ...(reviews && reviews.summary.count > 0
      ? { aggregateRating: { "@type": "AggregateRating", ratingValue: reviews.summary.average.toFixed(1), reviewCount: reviews.summary.count } }
      : {}),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
      <Breadcrumb
        className="mb-5 max-[760px]:mb-3"
        items={[
          { label: "Home", href: "/" },
          { label: "Shop", href: "/shop" },
          ...(parent ? [{ label: parent.name, href: `/categories/${parent.slug}` }] : []),
          { label: product.category.name, href: `/categories/${product.category.slug}` },
          { label: product.name },
        ]}
      />
      <ProductDetail product={product} demo={demo} categoryPath={categoryPath} />

      {reviews && <Reviews page={reviews} action={<WriteReview productId={product.id} productSlug={product.slug} />} />}

      {more.length > 0 && (
        <section className="mt-14" aria-labelledby="related-title">
          <div className="mb-5 flex items-end justify-between gap-4">
            <h2 id="related-title" className="display text-[clamp(1.375rem,2.2vw,1.75rem)] font-extrabold text-navy">
              More from {product.category.name}
            </h2>
            <Link href={`/categories/${product.category.slug}`} className="flex-none text-sm font-semibold text-blue hover:underline">
              View all
            </Link>
          </div>
          <Row label={`More from ${product.category.name}`}>
            {more.map((p) => (
              <ProductCard key={p.id} product={p} sizes="(max-width: 760px) 46vw, (max-width: 1050px) 31vw, 240px" />
            ))}
          </Row>
        </section>
      )}

      <RecentlyViewed product={product} />
    </>
  );
}
