import { test, expect, someProduct } from "./fixtures";

// Real HTTP status codes (the Proxy answers unknown addresses with a 404 before the page streams).
test("unknown product and category addresses return 404 with the not-found page", async ({ page }) => {
  for (const path of ["/products/no-such-product-e2e", "/categories/no-such-category-e2e"]) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(404);
    await expect(page.getByRole("heading", { name: /isn.t here/ })).toBeVisible();
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
  }
});

test("real product and category addresses return 200", async ({ page, request }) => {
  const item = await someProduct(page);
  expect((await request.get(`/products/${item.slug}`)).status()).toBe(200);
  expect((await request.get("/categories")).status()).toBe(200);
  const sitemap = await (await request.get("/sitemap.xml")).text();
  const category = /\/categories\/([a-z0-9-]+)</.exec(sitemap)?.[1];
  expect(category).toBeTruthy();
  expect((await request.get(`/categories/${category}`)).status()).toBe(200);
});

test("a product id leads to the product's reviews", async ({ page, request }) => {
  const item = await someProduct(page);
  const response = await request.get(`/products/${item.id}/review`, { maxRedirects: 0 });
  expect(response.status()).toBe(307);
  expect(response.headers()["location"]).toBe(`/products/${item.slug}#reviews`);
});
