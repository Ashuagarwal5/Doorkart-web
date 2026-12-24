import {
  backend,
  normalizeProduct,
  StoreError,
} from "@/lib/store-api";
import { searchProducts } from "@/lib/search-server";
const result = (data, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
function fail(error) {
  return result(
    {
      error:
        error instanceof Error
          ? error.message
          : "The request could not be completed.",
    },
    error instanceof StoreError ? error.status : 502,
  );
}
export async function GET(request, context) {
  const { path } = await context.params;
  const route = path.join("/");
  if (
    !/^(products|most-bought|categories|delivery-areas|shop|orders\/(DK|BN)-\d{8}-\d{4,})$/.test(
      route,
    )
  )
    return result({ error: "Not found" }, 404);
  try {
    // "Best match" is the website's own order: the backend only sorts by date, price or name.
    if (route === "products" && request.nextUrl.searchParams.get("sort") === "relevance") {
      const found = await searchProducts(request.nextUrl.searchParams);
      if (found) return result(found);
      request.nextUrl.searchParams.set("sort", "newest");
    }
    const token = request.headers.get("x-tracking-token");
    const data = await backend(`/${route}${request.nextUrl.search}`, {
      headers: token ? { "x-tracking-token": token } : {},
    });
    if (route === "products" || route === "most-bought") {
      const page = data;
      return result({ ...page, items: page.items.map(normalizeProduct) });
    }
    return result(data);
  } catch (error) {
    return fail(error);
  }
}

// Orders are placed by signed-in customers through /api/checkout/order (the backend no longer accepts guest orders).
