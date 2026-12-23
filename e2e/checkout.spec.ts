import type { Page } from "@playwright/test";
import { test, expect } from "./fixtures";

// Checkout as a signed-in customer, with made-up answers for every account call (given in the browser). The session
// cookie is not a real one and placing an order is blocked, so nothing reaches the shop.
async function signedInCheckout(page: Page, baseURL: string) {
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
    "**/api/checkout/quote": { items: [], subtotalPaise: total, deliveryChargePaise: 0, discountPaise: 0, grandTotalPaise: total, delivery: { amountToFreeDeliveryPaise: null, customItems: [] }, minimumOrderPaise: null, minimumOrderShortfallPaise: 0 },
  };
  for (const [url, json] of Object.entries(answers)) await page.route(url, (route) => route.fulfill({ json }));
  await page.route("**/api/checkout/order", (route) => route.abort());
  await page.addInitScript((lines) => localStorage.setItem("doorkart.web.cart.v1", JSON.stringify(lines)), items.map((product: { id: string }) => ({ key: product.id, product, variant: null, quantity: 1 })));
  await page.goto("/checkout");
  return items as { name: string }[];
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
