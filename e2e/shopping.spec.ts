import { test, expect, someProduct } from "./fixtures";

test("home page loads with the shop's heading and title", async ({ page }) => {
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle(/DoorKart/);
  await expect(page.locator("h1").first()).toBeVisible();
  await expect(page.getByRole("link", { name: "DoorKart home" }).first()).toBeVisible();
});

test("category page lists products and opens one", async ({ page }) => {
  await page.goto("/categories");
  await expect(page.getByRole("heading", { level: 1, name: "All categories" })).toBeVisible();
  // Open the first category tile, then the first product in it.
  const category = page.locator('main a[href^="/categories/"]').first();
  await category.click();
  await expect(page).toHaveURL(/\/categories\/[^/]+$/);
  const product = page.locator('main article a[href^="/products/"]').first();
  await expect(product).toBeVisible();
  const href = await product.getAttribute("href");
  await product.click();
  await expect(page).toHaveURL(new RegExp(`${href}$`));
  // Role queries skip hidden elements: Next.js keeps recently visited pages in the document, hidden.
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Ratings & reviews" })).toBeVisible();
});

test("a product goes into the bag, and checkout asks to sign in", async ({ page }) => {
  const item = await someProduct(page);
  test.skip(!item.inStock, "no product in stock to add");
  await page.goto(`/products/${item.slug}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(item.name);
  await page.getByRole("button", { name: "Add to bag", exact: true }).first().click();

  await page.goto("/cart");
  await expect(page.locator("main")).toContainText(item.name);
  await page.locator('main a[href="/checkout"]').first().click();
  // Checkout is for signed-in customers: a visitor is sent to sign in and brought back afterwards.
  await expect(page).toHaveURL(/\/signin\?next=%2Fcheckout/);
  await expect(page.getByRole("textbox", { name: /email/i })).toBeVisible();
});

test("search finds products", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /^Search/ }).first().click();
  const dialog = page.getByRole("dialog", { name: "Search DoorKart" });
  const box = dialog.getByRole("searchbox", { name: "Search products" });
  await box.fill("pen");
  await expect(dialog.locator("[data-result]").first()).toBeVisible();
  await box.press("Enter");
  await expect(page).toHaveURL(/\/shop\?search=pen/);
  // Best match first: the first product has the word in its name.
  await expect(page.locator("main article h3").first()).toContainText(/pen/i);
  await expect(page.locator('main article a[href^="/products/"]').first()).toBeVisible();
});

test("a misspelt search is corrected, and the search is remembered", async ({ page }) => {
  const words = (await (await page.request.get("/api/store/products?limit=50&sort=newest")).json()).items.flatMap((p: { name: string }) => p.name.toLowerCase().match(/[a-z]{7,}/g) || []) as string[];
  const word = words[0];
  test.skip(!word, "no long word in the newest product names");
  const typo = `${word.slice(0, 3)}${word.slice(4)}q`; // one letter missing, one extra
  await page.goto(`/shop?search=${typo}`);
  await expect(page.getByText(`Nothing found for “${typo}”.`)).toBeVisible();
  await expect(page.locator("main article").first()).toBeVisible();

  await page.getByRole("button", { name: /^Search/ }).first().click();
  const dialog = page.getByRole("dialog", { name: "Search DoorKart" });
  await dialog.getByRole("searchbox").fill("gift");
  await dialog.getByRole("searchbox").press("Enter");
  await expect(page).toHaveURL(/search=gift/);
  await page.getByRole("button", { name: /^Search/ }).first().click();
  await expect(dialog.getByRole("button", { name: "gift", exact: true })).toBeVisible();
  await dialog.getByRole("button", { name: "Clear recent searches" }).click();
  await expect(dialog.getByText("Recent searches")).toHaveCount(0);
});

test("a search with no match offers to ask the shop", async ({ page }) => {
  await page.goto("/shop?search=zzqxxvv");
  await expect(page.getByRole("heading", { name: /Nothing found/ })).toBeVisible();
  await expect(page.locator("main").getByRole("link", { name: "Ask on WhatsApp" })).toBeVisible();
});
