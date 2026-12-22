import { getProduct } from "@/lib/store-api";

// /products/<id or address>/review → the product page at its reviews section. Order pages only know a product's id;
// a plain HTTP redirect keeps the #reviews part, which a redirect from the page itself would lose.
export async function GET(_request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const valid = /^[A-Za-z0-9_-]{1,200}$/.test(slug);
  const { product } = valid ? await getProduct(slug) : { product: null };
  const location = product ? `/products/${product.slug}#reviews` : "/shop";
  return new Response(null, { status: 307, headers: { Location: location, "Cache-Control": "no-store" } });
}
