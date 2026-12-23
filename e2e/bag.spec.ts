import { test, expect, someProduct } from "./fixtures";

// Quick add from product cards, the PIN check and the delivery cost in the bag. The PIN answer is a fixed one given
// in the browser, so these tests don't depend on which areas the shop serves today.
const area = { id: "e2e", name: "Main Market", deliveryChargePaise: 2000, minimumOrderPaise: null, freeDeliveryThresholdPaise: 100_000_000 };

test("a product card adds to the bag and changes the quantity in place", async ({ page }) => {
  await page.goto("/shop");
  const card = page.locator("main article").filter({ has: page.getByRole("button", { name: /^Add .* to bag$/ }) }).first();
  const name = await card.getByRole("heading").innerText();
  const same = page.locator("main article").filter({ has: page.getByRole("heading", { name, exact: true }) }).first();
  // The first click can come before the page is interactive, so try until the bag answers. A slow answer is not
  // clicked again: the button is gone by then.
  await expect(async () => {
    const add = same.getByRole("button", { name: /^Add .* to bag$/ });
    if (await add.isVisible()) await add.click({ timeout: 1000 });
    await expect(same.getByRole("group")).toBeVisible({ timeout: 1000 });
  }).toPass();
  await expect(page.getByRole("dialog", { name: "Shopping bag" })).toHaveCount(0);
  await same.getByRole("button", { name: /^One more/ }).click();
  await expect(same.getByRole("group")).toContainText("2");
  await same.getByRole("button", { name: /^One less/ }).click();
  await same.getByRole("button", { name: /^Remove .* from bag$/ }).click();
  await expect(same.getByRole("button", { name: /^Add .* to bag$/ })).toBeFocused();
});

test("the PIN answer shows on the product page and prices delivery in the bag", async ({ page }) => {
  await page.route("**/api/delivery/check", (route) => route.fulfill({ json: { serviceable: true, reason: null, pinRequired: false, area } }));
  const item = await someProduct(page);
  test.skip(!item.inStock, "no product in stock to add");
  await page.goto(`/products/${item.slug}`);
  const main = page.locator("main");
  await expect(async () => {
    await main.getByRole("button", { name: "Enter PIN" }).click({ timeout: 1000 });
    await expect(page.getByLabel("PIN code", { exact: true })).toBeVisible({ timeout: 1000 });
  }).toPass();
  await page.getByLabel("PIN code", { exact: true }).fill("302019");
  await page.getByRole("button", { name: "Check", exact: true }).click();
  await expect(main.getByText("We deliver to Main Market (302019).").first()).toBeVisible();
  await page.keyboard.press("Escape");
  await main.getByRole("button", { name: "Add to bag", exact: true }).first().click();
  await expect(page.getByRole("dialog", { name: "Shopping bag" })).toContainText("Delivery to Main Market");

  await page.goto("/cart");
  const summary = page.getByRole("complementary", { name: "Order summary" });
  await expect(summary).toContainText("₹20");
  await expect(summary).toContainText("more for free delivery");
  await expect(summary).toContainText("Total");
});

test("the PIN check refuses anything that isn't a PIN code or comes from another site", async ({ request, baseURL }) => {
  const send = (origin: string, pincode: string) => request.post("/api/delivery/check", { headers: { origin }, data: { pincode } });
  expect((await send(baseURL!, "12")).status()).toBe(400);
  expect((await send("https://example.com", "302019")).status()).toBe(403);
});
