import { test, expect } from "./fixtures";

// Every public page opens, has a main heading and no browser errors.
const pages = ["/shop", "/categories", "/about", "/faq", "/contact", "/wishlist", "/orders", "/cart", "/privacy-policy", "/terms-and-conditions"];

for (const path of pages) {
  test(`${path} opens`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator("main h1").first()).toBeVisible();
  });
}

test("robots.txt and the sitemap list the shop's pages", async ({ request }) => {
  const robots = await request.get("/robots.txt");
  expect(robots.status()).toBe(200);
  expect(await robots.text()).toContain("Sitemap:");
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  const xml = await sitemap.text();
  expect(xml).toContain("/products/");
  expect(xml).toContain("/categories/");
});

test("the home page says \"Most bought\" only when the shop has such a list", async ({ page }) => {
  const response = await page.request.get("/api/store/most-bought");
  // 404: a backend without this list.
  const items: { slug: string }[] = response.ok() ? (await response.json()).items : [];
  await page.goto("/");
  await expect(page.getByRole("tablist", { name: "Product lists" })).toBeVisible();
  const tab = page.getByRole("tab", { name: "Most bought" });
  if (!items.length) return expect(tab).toHaveCount(0);
  await expect(tab).toHaveAttribute("aria-selected", "true");
  await expect(page.getByText("Bought by the most customers in the last 90 days.")).toBeVisible();
  await expect(page.getByRole("tabpanel").locator(`a[href="/products/${items[0].slug}"]`).first()).toBeVisible();
});
