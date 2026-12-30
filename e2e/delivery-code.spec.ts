import type { Page, Route } from "@playwright/test";
import { test, expect, someProduct } from "./fixtures";

// The delivery code on the order page. The customer, the order and the code are made up here: every account request
// is answered by the test, so nothing is signed in, ordered or sent to the shop.
const NUMBER = "DK-20261230-0001";
const CODE = "482913";
const waiting = { state: "WAITING", code: null, expiresAt: null };
const ready = { state: "READY", code: CODE, expiresAt: "2026-12-30T12:45:00.000Z" };
const verified = { state: "VERIFIED", code: null, expiresAt: null };
const notNeeded = { state: "NOT_NEEDED", code: null, expiresAt: null };

const orderWith = (extra: object = {}, item: object = {}) => ({
  orderNumber: NUMBER, orderStatus: "OUT_FOR_DELIVERY", paymentMethod: "COD", paymentStatus: "PENDING",
  customerName: "Test Customer", customerPhone: "9000000000",
  deliveryAddress: { addressLine1: "1 Test Road", addressLine2: null, landmark: null, area: "Test Area", city: "Test City", pincode: "302019" },
  items: [{ id: "i1", productId: "p1", variantId: null, packLabel: null, productName: "Test Desk Lamp", productImage: null, unitPricePaise: 19900, quantity: 1, lineTotalPaise: 19900, isReturnable: true, returnWindowDays: 7, ...item }],
  statusHistory: [], subtotalPaise: 19900, deliveryChargePaise: 0, discountPaise: 0, grandTotalPaise: 19900, createdAt: "2026-12-30T06:00:00.000Z",
  ...extra,
});

type Shop = { order: object; code: object | "offline" | "ended"; codeCalls: number; orderCalls: number };

async function signedIn(page: Page, baseURL: string, shop: Shop) {
  await page.context().addCookies([{ name: "dk_session", value: "made-up-session-for-this-test", url: baseURL }]);
  const answer = (route: Route, body: object, status = 200) => route.fulfill({ status, json: body });
  await page.route("**/api/auth/me", (route) => answer(route, { account: { id: "a1", email: "test@example.test", fullName: "Test Customer" } }));
  await page.route("**/api/account/**", (route) => {
    const { pathname } = new URL(route.request().url());
    if (pathname.endsWith("/delivery-code")) {
      shop.codeCalls++;
      if (shop.code === "offline") return route.abort();
      if (shop.code === "ended") return answer(route, { error: "Your session has ended. Please sign in again.", code: "UNAUTHENTICATED", details: null }, 401);
      return answer(route, shop.code as object);
    }
    if (pathname === `/api/account/orders/${NUMBER}`) {
      shop.orderCalls++;
      return answer(route, shop.order);
    }
    if (pathname === "/api/account/orders") return answer(route, { items: [shop.order], pagination: { page: 1, limit: 10, total: 1, totalPages: 1 } });
    if (pathname.endsWith("/unread-count")) return answer(route, { unreadCount: 0 });
    return answer(route, { error: "Not part of this test.", code: null, details: null }, 404);
  });
}

const setTab = (page: Page, state: "hidden" | "visible") =>
  page.evaluate((value) => {
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => value });
    document.dispatchEvent(new Event("visibilitychange"));
  }, state);

const card = (page: Page) => page.getByRole("region", { name: "Your delivery code" });

test("the code appears by itself, survives a lost signal, and goes once the order is delivered", async ({ page, baseURL }) => {
  await page.clock.install();
  const shop: Shop = { order: orderWith({ usesDeliveryCode: true }), code: waiting, codeCalls: 0, orderCalls: 0 };
  await signedIn(page, baseURL!, shop);
  await page.goto(`/account/orders/${NUMBER}`);
  await expect(card(page)).toContainText("Your 6-digit code appears here when the delivery person is at your door.");

  shop.code = ready;
  await page.clock.runFor(15_000);
  await expect(card(page).getByText("482 913")).toBeVisible();
  await expect(card(page)).toContainText("Your delivery code is 4 8 2 9 1 3");
  await expect(card(page)).toContainText("Works until 6:15 pm.");
  await expect(card(page)).toContainText("Read it to the delivery person only when your order is in front of you.");
  // In the open page's memory only.
  const kept = await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, document.cookie, location.href, document.title, history.state]));
  expect(kept).not.toContain(CODE);

  shop.code = "offline";
  await page.clock.runFor(15_000);
  await expect(card(page)).toContainText("Could not refresh.");
  await expect(card(page).getByText("482 913")).toBeVisible();

  shop.code = verified;
  await card(page).getByRole("button", { name: "Try again" }).click();
  await expect(card(page)).toContainText("Delivery confirmed. You do not need a code any more.");
  await expect(page.getByText("482 913")).toHaveCount(0);

  shop.code = notNeeded;
  shop.order = orderWith({ orderStatus: "DELIVERED", paymentStatus: "COLLECTED", usesDeliveryCode: false });
  await page.clock.runFor(15_000);
  await expect(card(page)).toHaveCount(0);
  await expect(page.getByText("Delivered", { exact: true }).first()).toBeVisible();
  const asked = shop.codeCalls;
  await page.clock.runFor(60_000);
  expect(shop.codeCalls).toBe(asked);
});

test("nothing is asked while the tab is hidden, and at once when it is back", async ({ page, baseURL }) => {
  await page.clock.install();
  const shop: Shop = { order: orderWith({ usesDeliveryCode: true }), code: waiting, codeCalls: 0, orderCalls: 0 };
  await signedIn(page, baseURL!, shop);
  await page.goto(`/account/orders/${NUMBER}`);
  await expect(card(page)).toContainText("Your 6-digit code appears here");
  await setTab(page, "hidden");
  const asked = shop.codeCalls;
  await page.clock.runFor(60_000);
  expect(shop.codeCalls).toBe(asked);
  shop.code = ready;
  await setTab(page, "visible");
  await expect(card(page).getByText("482 913")).toBeVisible();
});

test("an open page that said Packed starts showing the card when the customer comes back to it", async ({ page, baseURL }) => {
  const shop: Shop = { order: orderWith({ orderStatus: "PACKED", usesDeliveryCode: false }), code: waiting, codeCalls: 0, orderCalls: 0 };
  await signedIn(page, baseURL!, shop);
  await page.goto(`/account/orders/${NUMBER}`);
  await expect(page.getByRole("heading", { name: `Order ${NUMBER}` })).toBeVisible();
  await expect(card(page)).toHaveCount(0);
  await setTab(page, "hidden");
  shop.order = orderWith({ usesDeliveryCode: true });
  await setTab(page, "visible");
  await expect(card(page)).toBeVisible();
});

test("a first load that fails can be tried again, and an ended session takes the code away", async ({ page, baseURL }) => {
  await page.clock.install();
  const shop: Shop = { order: orderWith({ usesDeliveryCode: true }), code: "offline", codeCalls: 0, orderCalls: 0 };
  await signedIn(page, baseURL!, shop);
  await page.goto(`/account/orders/${NUMBER}`);
  await expect(card(page)).toContainText("Could not load your code.");
  shop.code = ready;
  await card(page).getByRole("button", { name: "Try again" }).click();
  await expect(card(page).getByText("482 913")).toBeVisible();
  shop.code = "ended";
  await page.clock.runFor(15_000);
  await expect(card(page)).toContainText("Your session has ended.");
  await expect(page.getByText("482 913")).toHaveCount(0);
  await expect(card(page).getByRole("link", { name: "Sign in" })).toHaveAttribute("href", `/signin?next=${encodeURIComponent(`/account/orders/${NUMBER}`)}`);
  const asked = shop.codeCalls;
  await page.clock.runFor(60_000);
  expect(shop.codeCalls).toBe(asked);
});

test("open-box items are marked, and the order list points to the code", async ({ page, baseURL }) => {
  const shop: Shop = { order: orderWith({ usesDeliveryCode: true }, { openBox: true }), code: waiting, codeCalls: 0, orderCalls: 0 };
  await signedIn(page, baseURL!, shop);
  await page.goto("/account/orders");
  await page.getByRole("link", { name: /Open to see your delivery code/ }).click();
  await expect(card(page)).toBeVisible();
  await expect(page.getByText("Open-box delivery", { exact: true })).toBeVisible();
  await expect(page.getByText("Look at the items marked open-box at the door, before you accept them and pay.")).toBeVisible();
});

test("an older backend shows nothing new", async ({ page, baseURL }) => {
  const shop: Shop = { order: orderWith(), code: ready, codeCalls: 0, orderCalls: 0 };
  await signedIn(page, baseURL!, shop);
  await page.goto(`/account/orders/${NUMBER}`);
  await expect(page.getByRole("heading", { name: `Order ${NUMBER}` })).toBeVisible();
  await expect(card(page)).toHaveCount(0);
  await expect(page.getByText(/open-box/i)).toHaveCount(0);
  expect(shop.codeCalls).toBe(0);
});

test("the tracking page never shows a code, only where to find it", async ({ page }) => {
  await page.route(`**/api/store/orders/${NUMBER}`, (route) => route.fulfill({ json: orderWith({ usesDeliveryCode: true }, { openBox: true }) }));
  const asked: string[] = [];
  page.on("request", (request) => request.url().includes("delivery-code") && asked.push(request.url()));
  await page.goto("/orders");
  await page.getByLabel("Order number").fill(NUMBER);
  await page.getByLabel("Tracking code").fill("made-up-tracking-code");
  await page.getByRole("button", { name: "Track order" }).click();
  const order = page.getByRole("article");
  await expect(order).toContainText("Sign in to the account used for this order to see its code. The code is also emailed to you.");
  await expect(order.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", `/signin?next=${encodeURIComponent(`/account/orders/${NUMBER}`)}`);
  await expect(order.getByText("Open-box delivery", { exact: true })).toBeVisible();
  expect(asked).toEqual([]);
});

test("the code is refused to visitors, and a normal product says nothing about open-box", async ({ page }) => {
  const response = await page.request.get(`/api/account/orders/${NUMBER}/delivery-code`);
  expect(response.status()).toBe(401);
  expect(response.headers()["cache-control"]).toContain("no-store");
  const item = await someProduct(page);
  test.skip((item as { policy?: { openBox?: boolean } }).policy?.openBox === true, "this product is open-box");
  await page.goto(`/products/${item.slug}`);
  await expect(page.getByText("Sold and delivered by our own shop.")).toBeVisible();
  await expect(page.getByText(/open-box/i)).toHaveCount(0);
});
