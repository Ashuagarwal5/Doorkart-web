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
