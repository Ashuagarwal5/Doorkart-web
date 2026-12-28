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

test("search results are named after the search", async ({ page }) => {
  await page.goto("/shop?search=pen");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Results for “pen”");
});

test("a guest order can be tracked with its number and code", async ({ page }) => {
  const order = {
    orderNumber: "DK-20261016-0001", orderStatus: "CANCELLED", paymentMethod: "COD", paymentStatus: "PENDING", customerName: "Test Customer", customerPhone: "9800000000",
    deliveryAddress: { addressLine1: "1 First Street", addressLine2: null, landmark: null, area: "Test Area", city: "Test Town", pincode: "302019" },
    items: [{ id: "i1", productId: "p1", productName: "Test Pen", quantity: 2, unitPricePaise: 1000, lineTotalPaise: 2000 }],
    statusHistory: [{ status: "PLACED", note: null, createdAt: "2026-10-16T06:00:00.000Z" }], subtotalPaise: 2000, deliveryChargePaise: 0, discountPaise: 0, grandTotalPaise: 2000, createdAt: "2026-10-16T06:00:00.000Z",
  };
  let code: string | undefined;
  await page.route("**/api/store/orders/**", (route) => {
    code = route.request().headers()["x-tracking-token"];
    if (code !== "test-code") return route.fulfill({ status: 403, json: { error: "The tracking token is not valid for this order." } });
    return route.fulfill({ json: order });
  });
  await page.goto("/orders");
  await page.getByLabel("Order number").fill("dk-20261016-0001");
  await page.getByLabel("Tracking code").fill("wrong");
  await page.getByRole("button", { name: "Track order" }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText("Please check both");
  await page.getByLabel("Tracking code").fill("test-code");
  await page.getByRole("button", { name: "Track order" }).click();
  await expect(page.getByRole("heading", { name: "Order DK-20261016-0001" })).toBeFocused();
  await expect(page.getByText("Nothing to pay")).toBeVisible();
  expect(code).toBe("test-code");
  expect(page.url()).not.toContain("test-code");
});
