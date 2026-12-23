import type { Page } from "@playwright/test";
import { test, expect } from "./fixtures";

// "Notify me when it's back". A real product is shown as sold out, and the account's answers are given in the browser
// by a tiny stand-in that remembers what was asked, so nothing reaches the shop and no real account is used.
type Item = { id: string; name: string; slug: string; inStock: boolean; availableQuantity: number };

async function waitingList(page: Page, baseURL: string, { signedIn = true, byEmail = true, start = [] as string[] } = {}) {
  const state = { ids: [...start], calls: [] as string[], signedIn, enabled: true, error: null as null | { error: string; code: string } };
  const list = () => ({ enabled: state.enabled, byEmail, days: 90, limit: 50, productIds: state.ids });
  if (signedIn) await page.context().addCookies([{ name: "dk_session", value: "e2e-not-a-real-session", url: baseURL }]);
  await page.route("**/api/auth/me", (r) => r.fulfill({ json: { account: state.signedIn ? { id: "e2e", email: "test@example.com", fullName: "Test Customer", mobile: null } : null } }));
  await page.route("**/api/account/notifications/unread-count", (r) => r.fulfill({ json: { unreadCount: 0 } }));
  await page.route("**/api/account/reviews/**", (r) => r.fulfill({ status: 404, json: { error: "Not found", code: "PRODUCT_NOT_FOUND" } }));
  await page.route("**/api/account/wishlist**", (r) => r.fulfill({ status: 404, json: { error: "Not found", code: "ROUTE_NOT_FOUND" } }));
  await page.route("**/api/account/stock-alerts**", (r) => {
    const id = r.request().url().split("/").pop()!;
    const method = r.request().method();
    state.calls.push(`${method} ${id}`);
    if (state.error && method === "PUT") return r.fulfill({ status: 409, json: state.error });
    if (method === "PUT") state.ids = [id, ...state.ids.filter((x) => x !== id)];
    if (method === "DELETE") state.ids = state.ids.filter((x) => x !== id);
    return r.fulfill({ json: list() });
  });
  return state;
}

/** Saves products on this device as sold out, and has the shop agree, so the wishlist shows sold-out cards. */
async function soldOutWishlist(page: Page) {
  const { items } = (await (await page.request.get("/api/store/products?limit=20&sort=newest")).json()) as { items: Item[] };
  const soldOut = items.slice(0, 2).map((p) => ({ ...p, inStock: false, availableQuantity: 0 }));
  await page.route("**/api/store/products?ids=**", (r) => r.fulfill({ json: { items: soldOut, pagination: { page: 1, limit: 50, total: 2, totalPages: 1 } } }));
  await page.addInitScript((list) => localStorage.setItem("doorkart.web.wishlist.v1", JSON.stringify(list)), soldOut);
  return soldOut;
}

/** The website decides on the server whether the shop can send these messages. */
async function needsStockAlerts(page: Page) {
  const button = page.getByRole("button", { name: /^Tell me when .* is back$/ }).first();
  const whatsapp = page.getByRole("link", { name: /^Sold out\. Ask on WhatsApp/ }).first();
  await expect(button.or(whatsapp)).toBeVisible();
  test.skip(await whatsapp.isVisible(), "this shop's backend has no back-in-stock messages yet");
}

test("one tap asks, another tap stops, and the message says how the customer is told", async ({ page, baseURL }) => {
  const [product] = await soldOutWishlist(page);
  const state = await waitingList(page, baseURL!);
  await page.goto("/wishlist");
  await needsStockAlerts(page);
  const button = page.getByRole("button", { name: `Tell me when ${product.name} is back` });
  await button.click();
  await expect(page.getByRole("status").filter({ hasText: `We’ll email you when ${product.name} is back.` })).toBeVisible();
  await expect(button).toHaveAttribute("aria-pressed", "true");
  await expect(button).toHaveText("We’ll tell you");
  expect(state.ids).toEqual([product.id]);

  // Still waiting after a reload; a second tap stops it.
  await page.reload();
  await expect(button).toHaveAttribute("aria-pressed", "true");
  await button.click();
  await expect(button).toHaveAttribute("aria-pressed", "false");
  expect(state.ids).toEqual([]);
});

test("without an email server only the message in notifications is promised", async ({ page, baseURL }) => {
  const [product] = await soldOutWishlist(page);
  await waitingList(page, baseURL!, { byEmail: false });
  await page.goto("/wishlist");
  await needsStockAlerts(page);
  await page.getByRole("button", { name: `Tell me when ${product.name} is back` }).click();
  await expect(page.getByRole("status").filter({ hasText: "in your notifications" })).toBeVisible();
});

test("signed out: signing in comes first, and the request is finished on the way back", async ({ page, baseURL }) => {
  const [product] = await soldOutWishlist(page);
  const state = await waitingList(page, baseURL!, { signedIn: false });
  await page.goto("/wishlist");
  await needsStockAlerts(page);
  await page.getByRole("button", { name: `Tell me when ${product.name} is back` }).click();
  await expect(page).toHaveURL(new RegExp(`/signin\\?next=.*${product.slug}`));
  expect(state.calls).toEqual([]);

  // Signed in now (the wishlist stands in for the product page, which is not sold out in the real catalogue).
  state.signedIn = true;
  await page.goto("/wishlist");
  await expect(page.getByRole("button", { name: `Tell me when ${product.name} is back` })).toHaveAttribute("aria-pressed", "true");
  expect(state.ids).toEqual([product.id]);
  expect(state.calls.filter((call) => call.startsWith("PUT"))).toHaveLength(1);
});

test("a refusal is shown in the shop's words, and nothing looks asked for", async ({ page, baseURL }) => {
  const [product] = await soldOutWishlist(page);
  const state = await waitingList(page, baseURL!);
  state.error = { error: "This product is in stock now. You can order it.", code: "PRODUCT_IN_STOCK" };
  await page.goto("/wishlist");
  await needsStockAlerts(page);
  const button = page.getByRole("button", { name: `Tell me when ${product.name} is back` });
  await button.click();
  await expect(page.getByRole("status").filter({ hasText: "in stock now" })).toBeVisible();
  await expect(button).toHaveAttribute("aria-pressed", "false");
});

test("a shop that paused these messages offers WhatsApp instead", async ({ page, baseURL }) => {
  await soldOutWishlist(page);
  const state = await waitingList(page, baseURL!);
  state.enabled = false;
  await page.goto("/wishlist");
  await expect(page.getByRole("link", { name: /^Sold out\. Ask on WhatsApp/ })).toHaveCount(2);
});

test("the account lists what the customer waits for, and can remove it", async ({ page, baseURL }) => {
  const [first, second] = await soldOutWishlist(page);
  const state = await waitingList(page, baseURL!, { start: [first.id, second.id] });
  await page.goto("/account/stock-alerts");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Stock alerts");
  await expect(page.locator("main").getByRole("listitem").filter({ hasText: "Sold out" })).toHaveCount(2);
  await page.getByRole("button", { name: `Stop waiting for ${first.name}` }).click();
  await expect(page.getByRole("button", { name: `Stop waiting for ${first.name}` })).toHaveCount(0);
  await page.getByRole("button", { name: `Stop waiting for ${second.name}` }).click();
  await expect(page.getByText("You’re not waiting for anything.")).toBeVisible();
  expect(state.ids).toEqual([]);
});
