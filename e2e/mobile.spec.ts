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
  // On the first screen, before any scrolling, and again far down the page.
  const inView = () => expect(page.getByRole("button", { name: "Add to bag", exact: true }).last()).toBeInViewport({ ratio: 1 });
  await inView();
  await page.mouse.wheel(0, 1500);
  await inView();
  // The breadcrumb is one line.
  expect((await page.getByRole("navigation", { name: "Breadcrumb" }).boundingBox())!.height).toBeLessThan(40);
});

test("sign-in has a short footer on a phone", async ({ page }) => {
  await page.goto("/signin");
  const footer = page.getByRole("contentinfo");
  await expect(footer.getByRole("link", { name: "Privacy policy" })).toBeVisible();
  expect((await footer.boundingBox())!.height).toBeLessThan(200);
});

test("the footer opens section by section on a phone", async ({ page }) => {
  await page.goto("/contact");
  const footer = page.getByRole("contentinfo");
  const link = footer.getByRole("link", { name: "Privacy policy" }).first();
  await expect(link).toBeHidden();
  await expect(async () => {
    const toggle = footer.getByRole("button", { name: "Policies" });
    if ((await toggle.getAttribute("aria-expanded")) === "false") await toggle.click();
    await expect(link).toBeVisible({ timeout: 1000 });
  }).toPass();
});

test("a wrong tracking code says so where the customer can see it", async ({ page }) => {
  await page.route("**/api/store/orders/**", (route) => route.fulfill({ status: 403, json: { error: "No" } }));
  await page.goto("/orders");
  await page.getByLabel("Order number").fill("DK-20261016-0001");
  await page.getByLabel("Tracking code").fill("wrong");
  await page.getByRole("button", { name: "Track order" }).click();
  const alert = page.locator("main").getByRole("alert");
  await expect(alert).toContainText("Please check both");
  const menu = await page.getByRole("navigation", { name: "Quick links" }).boundingBox();
  await expect.poll(async () => { const box = await alert.boundingBox(); return box!.y > 0 && box!.y + box!.height <= menu!.y; }).toBe(true);
});
