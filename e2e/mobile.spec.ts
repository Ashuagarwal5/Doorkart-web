import { test, expect, someProduct } from "./fixtures";

// Phone layout (Pixel 7): bottom navigation, menu drawer and the product page's sticky "Add to bag".
test("bottom navigation and menu work on a phone", async ({ page }) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Quick links" });
  await expect(nav).toBeVisible();
  await expect(nav.getByRole("link", { name: "Categories" })).toBeVisible();
  await page.getByRole("button", { name: "Open menu" }).click();
  await expect(page.getByRole("dialog").first()).toBeVisible();
});

test("the home page search field opens the search", async ({ page }) => {
  await page.goto("/");
  await expect(async () => {
    await page.getByRole("button", { name: /What are you looking for/ }).click({ timeout: 1000 });
    await expect(page.getByRole("dialog", { name: "Search DoorKart" })).toBeVisible({ timeout: 1000 });
  }).toPass();
  // Every suggestion's price fits on the screen, however long the product name is.
  await page.getByRole("searchbox", { name: "Search products" }).fill("pen");
  const prices = page.getByRole("dialog", { name: "Search DoorKart" }).locator("li [data-result] > span:last-child");
  await expect(prices.first()).toBeVisible();
  for (const price of await prices.all()) await expect(price).toBeInViewport({ ratio: 1 });
});

test("product page shows a sticky add-to-bag bar on a phone", async ({ page }) => {
  const item = await someProduct(page);
  test.skip(!item.inStock, "no product in stock");
  await page.goto(`/products/${item.slug}`);
  await page.mouse.wheel(0, 1500);
  await expect(page.getByRole("button", { name: "Add to bag" }).last()).toBeVisible();
});
