import type { Page } from "@playwright/test";
import { test, expect } from "./fixtures";

// Checkout as a signed-in customer, with made-up answers for every account call (given in the browser). The session
// cookie is not a real one and placing an order is blocked, so nothing reaches the shop.
async function signedInCheckout(page: Page, baseURL: string, coupons?: (total: number) => Promise<unknown>) {
  await page.context().addCookies([{ name: "dk_session", value: "e2e-not-a-real-session", url: baseURL }]);
  const products = (await (await page.request.get("/api/store/products?limit=20&sort=newest")).json()).items.filter((p: { inStock: boolean; availableQuantity: number }) => p.inStock && p.availableQuantity > 2);
  const items = products.slice(0, 2);
  const total = items.reduce((n: number, p: { sellingPricePaise: number }) => n + p.sellingPricePaise, 0);
  const address = (id: string, label: string, line: string) => ({ id, label, isDefault: id === "a1", fullName: "Test Customer", phone: "9800000000", addressLine1: line, addressLine2: "", landmark: "", city: "Test Town", pincode: "302019", deliveryAreaId: "area" });
  const answers: Record<string, unknown> = {
    "**/api/auth/me": { account: { id: "t", email: "test@example.com", fullName: "Test Customer", mobile: null } },
    "**/api/account/addresses": [address("a1", "Home", "1 First Street"), address("a2", "Work", "2 Second Street")],
    "**/api/account/notifications/unread-count": { unreadCount: 0 },
    "**/api/store/delivery-areas": [{ id: "area", name: "Test Area", pincode: "302001", pincodes: ["302001", "302019"], deliveryChargePaise: 0, minimumOrderPaise: null, freeDeliveryThresholdPaise: null }],
    "**/api/checkout/coupons": { enabled: false, coupons: [] },
    "**/api/checkout/quote": { items: [], subtotalPaise: total, deliveryChargePaise: 0, discountPaise: 0, grandTotalPaise: total, delivery: { amountToFreeDeliveryPaise: null, customItems: [] }, minimumOrderPaise: null, minimumOrderShortfallPaise: 0 },
  };
  for (const [url, json] of Object.entries(answers)) await page.route(url, (route) => route.fulfill({ json }));
  // Without an answer here the shop would refuse the made-up session, and the website would sign the customer out.
  await page.route("**/api/account/wishlist**", (route) => route.fulfill({ status: 404, json: { error: "Not found", code: "ROUTE_NOT_FOUND" } }));
  await page.route("**/api/checkout/order", (route) => route.abort());
  await page.addInitScript((lines) => localStorage.setItem("doorkart.web.cart.v1", JSON.stringify(lines)), items.map((product: { id: string }) => ({ key: product.id, product, variant: null, quantity: 1 })));
  if (coupons) await coupons(total);
  await page.goto("/checkout");
  return items as { name: string }[];
}

const offer = (code: string, minimumOrderPaise: number) => ({ code, type: "AMOUNT", amountPaise: 500, percent: null, maxDiscountPaise: null, minimumOrderPaise, firstOrderOnly: false, endsOn: "2027-01-31" });

/** A shop with coupons: SAVE5 works, SOON needs a bigger bag, anything else is refused. Returns the codes it was asked about. */
async function shopWithCoupons(page: Page, total: number) {
  const asked: (string | undefined)[] = [];
  await page.route("**/api/checkout/coupons", (route) => route.fulfill({ json: { enabled: true, coupons: [offer("SAVE5", 0), offer("SOON", total + 10000)] } }));
  await page.route("**/api/checkout/quote", (route) => {
    const code = route.request().postDataJSON().couponCode as string | undefined;
    asked.push(code);
    const applied = code === "SAVE5";
    const discountPaise = applied ? 500 : 0;
    const coupon = code ? { code, applied, discountPaise, problem: applied ? null : { reason: "UNKNOWN", message: "This coupon code is not valid." } } : null;
    return route.fulfill({ json: { items: [], subtotalPaise: total, deliveryChargePaise: 0, discountPaise, grandTotalPaise: total - discountPaise, delivery: { amountToFreeDeliveryPaise: null, customItems: [] }, minimumOrderPaise: null, minimumOrderShortfallPaise: 0, coupon } });
  });
  return asked;
}

test("checkout shows one address and a short item summary, and both open", async ({ page, baseURL }) => {
  const items = await signedInCheckout(page, baseURL!);
  // The address's PIN is the area's second one: every PIN of an area can order.
  await expect(page.getByText("Delivery area: Test Area")).toBeVisible();
  await expect(page.getByRole("radio")).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Place order" }).first()).toBeEnabled();
  await page.getByRole("button", { name: "Deliver to a different address" }).click();
  await page.getByRole("radio").filter({ hasText: "2 Second Street" }).click();
  await expect(page.getByRole("radio")).toHaveCount(1);
  await expect(page.getByRole("radio")).toContainText("2 Second Street");
  await page.getByRole("button", { name: /Show items/ }).click();
  await expect(page.getByRole("button", { name: `Increase ${items[1].name} quantity` })).toBeVisible();
});

test("without coupons in the shop's backend, checkout shows no coupon box", async ({ page, baseURL }) => {
  await signedInCheckout(page, baseURL!);
  await expect(page.getByRole("button", { name: "Place order" }).first()).toBeEnabled();
  await expect(page.getByLabel("Have a coupon?")).toHaveCount(0);
});

test("an offered coupon can be applied, stays after a reload, and can be removed", async ({ page, baseURL }) => {
  await signedInCheckout(page, baseURL!, (total) => shopWithCoupons(page, total));
  const summary = page.getByRole("complementary", { name: "Order summary" });
  // The bag is too small for this one, so it says how much is missing instead of offering a button.
  await expect(summary.getByText("Add ₹100 more to use this coupon.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Apply coupon SOON" })).toHaveCount(0);
  await page.getByRole("button", { name: "Apply coupon SAVE5" }).click();
  await expect(summary.getByText("You save ₹5", { exact: true })).toBeVisible();
  await expect(summary.getByText("−₹5")).toBeVisible();
  await page.reload();
  await expect(summary.getByText("−₹5")).toBeVisible();
  await page.getByRole("button", { name: "Remove coupon SAVE5" }).click();
  await expect(summary.getByText("−₹5")).toHaveCount(0);
  await expect(page.getByLabel("Have a coupon?")).toHaveValue("");
});

test("a wrong code says why, is asked about once, and the order can go on without it", async ({ page, baseURL }) => {
  let asked: (string | undefined)[] = [];
  await signedInCheckout(page, baseURL!, async (total) => {
    asked = await shopWithCoupons(page, total);
  });
  await page.getByLabel("Have a coupon?").fill("nope");
  await page.getByRole("button", { name: "Apply", exact: true }).click();
  await expect(page.getByText("This coupon code is not valid.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Place order" }).first()).toBeEnabled();
  await page.getByRole("button", { name: "Deliver to a different address" }).click();
  await page.getByRole("radio").filter({ hasText: "2 Second Street" }).click();
  await page.getByRole("button", { name: /Show items/ }).click();
  await page.getByRole("button", { name: /^Increase / }).first().click();
  // The bag changed, so the price is asked again, now without the code.
  await expect.poll(() => asked.at(-1)).toBeUndefined();
  expect(asked.filter((code) => code === "NOPE")).toHaveLength(1);
});

test("a coupon that ends while ordering stops the order and shows the new total", async ({ page, baseURL }) => {
  await signedInCheckout(page, baseURL!, async (total) => {
    await shopWithCoupons(page, total);
    await page.route("**/api/checkout/order", (route) => route.fulfill({ status: 409, json: { error: "This coupon has ended.", code: "COUPON_NOT_VALID", details: { reason: "ENDED" } } }));
  });
  await page.getByRole("button", { name: "Apply coupon SAVE5" }).click();
  const summary = page.getByRole("complementary", { name: "Order summary" });
  await expect(summary.getByText("−₹5")).toBeVisible();
  await summary.getByRole("button", { name: "Place order" }).click();
  await expect(summary.getByText("Your order was not placed.", { exact: false })).toBeVisible();
  await expect(summary.getByText("−₹5")).toHaveCount(0);
  await expect(page).toHaveURL(/\/checkout$/);
  await expect(summary.getByRole("button", { name: "Place order" })).toBeEnabled();
});
