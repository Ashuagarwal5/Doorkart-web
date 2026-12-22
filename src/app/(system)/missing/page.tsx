import { notFound } from "next/navigation";

// What the Proxy shows for a product or category address that doesn't exist. notFound() runs before anything is
// streamed (and is prerendered), so the response is a real 404 with the site's not-found page.
// instant = false: dev-only navigation validation would otherwise report the intended notFound() as an error.
export const instant = false;

export default function Missing() {
  notFound();
}
