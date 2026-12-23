import type { Page } from "@playwright/test";
import { test, expect, someProduct } from "./fixtures";

// The wishlist while signed in. The account's answers are given in the browser by a tiny stand-in that remembers
// what was saved, so nothing reaches the shop and no real account is used.
async function account(page: Page, baseURL: string, start: string[] = []) {
  const state = { ids: [...start], calls: [] as string[], full: false, signedIn: true };
  await page.context().addCookies([{ name: "dk_session", value: "e2e-not-a-real-session", url: baseURL }]);
  await page.route("**/api/auth/me", (r) => r.fulfill({ json: { account: state.signedIn ? { id: "e2e", email: "test@example.com", fullName: "Test Customer", mobile: null } : null } }));
  await page.route("**/api/account/notifications/unread-count", (r) => r.fulfill({ json: { unreadCount: 0 } }));
  // The product page also asks whether this customer may review; the backend would refuse the made-up session.
  await page.route("**/api/account/reviews/**", (r) => r.fulfill({ status: 404, json: { error: "Not found", code: "PRODUCT_NOT_FOUND" } }));
  await page.route("**/api/account/wishlist**", async (r) => {
    const url = r.request().url();
    const method = r.request().method();
    const id = url.split("/").pop()!;
    state.calls.push(`${method} ${id}`);
    if (id === "merge") state.ids = [...new Set([...(r.request().postDataJSON().productIds as string[]), ...state.ids])];
    else if (method === "PUT" && state.full) return r.fulfill({ status: 409, json: { error: "Your wishlist can hold 100 products.", code: "WISHLIST_FULL" } });
    else if (method === "PUT") state.ids = [id, ...state.ids.filter((x) => x !== id)];
    else if (method === "DELETE") state.ids = state.ids.filter((x) => x !== id);
    return r.fulfill({ json: { productIds: state.ids, limit: 100 } });
  });
  return state;
}
const products = async (page: Page) => (await (await page.request.get("/api/store/products?limit=20&sort=newest")).json()).items as { id: string; name: string; slug: string }[];
const owner = (page: Page) => page.evaluate(() => localStorage.getItem("doorkart.web.wishlist.owner.v1"));

test("products saved on the device are added to the account after signing in", async ({ page, baseURL }) => {
  const [mine, older] = await products(page);
  await page.goto(`/products/${mine.slug}`);
  await expect(async () => {
    await page.locator("main").getByRole("button", { name: "Save to wishlist", exact: true }).first().click({ timeout: 1000 });
    await expect(page.locator("main").getByRole("button", { name: "Remove from wishlist", exact: true }).first()).toBeVisible({ timeout: 1000 });
  }).toPass();
  const state = await account(page, baseURL!, [older.id]);
  await page.goto("/wishlist");
  await expect(page.getByText("Saved to your account")).toBeVisible();
  await expect(page.locator("main article")).toHaveCount(2);
  expect(state.calls).toEqual(["POST merge"]);

  // The heart updates the account too.
  await page.getByRole("button", { name: `Remove ${older.name} from wishlist` }).click();
  await expect(page.locator("main article")).toHaveCount(1);
  await expect.poll(() => state.ids).toEqual([mine.id]);

  // Signing out takes the account's list off the device, but not out of the account.
  state.signedIn = false;
  await page.reload();
  await expect(page.getByText("Nothing saved yet.")).toBeVisible();
  expect(await owner(page)).toBeNull();
  expect(state.ids).toEqual([mine.id]);
});

test("another customer's list on a shared device is replaced, not mixed in", async ({ page, baseURL }) => {
  const [theirs, mine] = await products(page);
  const state = await account(page, baseURL!, [mine.id]);
  await page.addInitScript((product) => {
    if (localStorage.getItem("doorkart.web.wishlist.owner.v1")) return;
    localStorage.setItem("doorkart.web.wishlist.owner.v1", "somebody-else");
    localStorage.setItem("doorkart.web.wishlist.v1", JSON.stringify([product]));
  }, theirs);
  await page.goto("/wishlist");
  await expect(page.getByText("Saved to your account")).toBeVisible();
  await expect(page.locator("main article h3")).toHaveText([mine.name]);
  expect(state.calls).toEqual(["GET wishlist"]);
});

test("a heart the account refuses is undone, with the reason", async ({ page, baseURL }) => {
  const item = await someProduct(page);
  const state = await account(page, baseURL!);
  state.full = true;
  await page.goto(`/products/${item.slug}`);
  await expect.poll(() => owner(page)).toBe("e2e");
  const heart = page.locator("main").getByRole("button", { name: "Save to wishlist", exact: true }).first();
  await heart.click();
  await expect(page.getByText("Your wishlist can hold 100 products.")).toBeVisible();
  await expect(heart).toHaveAttribute("aria-pressed", "false");
});

test("with a backend that has no account wishlist yet, the list stays on the device", async ({ page, baseURL }) => {
  const [mine] = await products(page);
  await account(page, baseURL!);
  await page.unroute("**/api/account/wishlist**");
  await page.route("**/api/account/wishlist**", (r) => r.fulfill({ status: 404, json: { error: "Not found", code: "ROUTE_NOT_FOUND" } }));
  await page.addInitScript((product) => localStorage.setItem("doorkart.web.wishlist.v1", JSON.stringify([product])), mine);
  await page.goto("/wishlist");
  await expect(page.getByText("Saved on this device.")).toBeVisible();
  await expect(page.locator("main article h3")).toHaveText([mine.name]);
  await expect(page.locator("main article")).toHaveCount(1);
});
