import { test as base, expect, type Page } from "@playwright/test";

// Every test fails on an uncaught page error or a React hydration error, so a page that "looks fine" but
// broke in the browser still fails.
export const test = base.extend<{ errors: string[] }>({
  errors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
      page.on("console", (message) => {
        if (message.type() === "error" && /hydrat|uncaught/i.test(message.text())) errors.push(`console: ${message.text().slice(0, 300)}`);
      });
      await use(errors);
      expect(errors, "errors in the browser").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

type Item = { id: string; slug: string; name: string; inStock: boolean };

/** A real product from the catalogue (in stock when possible), through the website's own store API. */
export async function someProduct(page: Page): Promise<Item> {
  const response = await page.request.get("/api/store/products?limit=20&sort=newest");
  expect(response.ok()).toBeTruthy();
  const { items } = (await response.json()) as { items: Item[] };
  expect(items.length).toBeGreaterThan(0);
  return items.find((p) => p.inStock) || items[0];
}
