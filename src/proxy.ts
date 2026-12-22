import { NextResponse, type NextRequest } from "next/server";
import { createKnownPaths, type Verdict } from "@/lib/known-paths";
import { isHiddenCategory } from "@/lib/labels";

// Real 404s for product and category addresses that don't exist. The pages stream, and a streamed page can only
// show "not found" with a 200 status (a "soft 404"), so the check runs here, before rendering (Next.js docs:
// loading.js › Status codes). Known addresses pass straight through; see src/lib/known-paths.ts.

const api = process.env.DOORKART_API_URL?.replace(/\/$/, "") || "";

const known = api
  ? createKnownPaths(
      (path) =>
        fetch(`${api}${path}`, {
          cache: "no-store",
          headers: { Accept: "application/json" },
          redirect: "error",
          signal: AbortSignal.timeout(4000),
        }),
      { hidden: isHiddenCategory },
    )
  : null; // demo mode (no backend): the sample pages decide for themselves

// Development-only fake categories (MOCK_CATEGORIES) aren't in the backend's list.
const mockCategory = (slug: string) =>
  process.env.NODE_ENV !== "production" && Number(process.env.MOCK_CATEGORIES) > 0 && slug.startsWith("mock-category-");

export async function proxy(request: NextRequest) {
  if (!known) return NextResponse.next();
  const [, section, raw] = request.nextUrl.pathname.split("/");
  let verdict: Verdict = "unknown";
  try {
    const slug = decodeURIComponent(raw);
    if (section === "products") verdict = await known.product(slug);
    else if (section === "categories" && !mockCategory(slug)) verdict = await known.category(slug);
  } catch {
    // Never turn a lookup problem into a 404.
  }
  return verdict === "missing" ? NextResponse.rewrite(new URL("/missing", request.url)) : NextResponse.next();
}

export const config = {
  matcher: ["/products/:slug", "/categories/:slug"],
};
