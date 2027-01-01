import type { Page, Route } from "@playwright/test";
import { test, expect, someProduct } from "./fixtures";

// Replacements of faulty items. The customer, the orders and every answer are made up here (see delivery-code.spec.ts):
// nothing is signed in, asked for or sent to the shop.
const NUMBER = "DK-20270101-0001";
const REPLACEMENT = "DK-20270102-0002";
const PATH = `/api/account/orders/${NUMBER}`;

const line = (id: string, productName: string) => ({ id, productId: `p-${id}`, variantId: null, packLabel: null, productName, productImage: null, unitPricePaise: 19900, quantity: 2, lineTotalPaise: 39800, isReturnable: true, returnWindowDays: 7 });
const order = (extra: object = {}) => ({
  orderNumber: NUMBER, orderStatus: "DELIVERED", paymentMethod: "COD", paymentStatus: "COLLECTED", customerName: "Test Customer", customerPhone: "9000000000",
  deliveryAddress: { addressLine1: "1 Test Road", addressLine2: null, landmark: null, area: "Test Area", city: "Test City", pincode: "302019" },
  items: [line("i1", "Test Desk Lamp"), line("i2", "Test Pen Set")], statusHistory: [], subtotalPaise: 79600, deliveryChargePaise: 0, discountPaise: 0, grandTotalPaise: 79600,
  createdAt: "2027-01-01T06:00:00.000Z", replacementFor: null, ...extra,
});
const replacementOrder = (extra: object = {}) =>
  order({ orderNumber: REPLACEMENT, orderStatus: "OUT_FOR_DELIVERY", items: [{ ...line("r1", "Test Desk Lamp"), quantity: 1, unitPricePaise: 0, lineTotalPaise: 0, openBox: true }], subtotalPaise: 0, grandTotalPaise: 0, replacementFor: NUMBER, ...extra });

const returns = (eligibility: object = {}, cases: object[] = []) => ({ orderNumber: NUMBER, eligibility: { canRequest: false, blockedReason: "WINDOW_CLOSED", message: "The time to return this order has passed.", windowDays: 7, lastDay: null, closesAt: null, items: [], ...eligibility }, cases });
const open = { canRequest: true, blockedReason: null, message: null, lastDay: "2027-01-08" };
const item = (orderItemId: string, productName: string, extra: object = {}) => ({ orderItemId, productName, packLabel: null, productImage: null, purchasedQuantity: 2, replaceableQuantity: 2, blockedReason: null, lastDay: "2027-01-08", isReplacement: false, refundBy: "RETURN", ...extra });
const replacements = (eligibility: object = {}, cases: object[] = []) => ({ orderNumber: NUMBER, eligibility: { canRequest: false, blockedReason: "REPLACEMENTS_OFF", message: "Replacements cannot be requested in the app right now.", items: [], ...eligibility }, cases });
const canAsk = { canRequest: true, blockedReason: null, message: null, items: [item("i1", "Test Desk Lamp"), item("i2", "Test Pen Set", { refundBy: "CALL_SHOP" }), item("i3", "Test Mug", { replaceableQuantity: 0, blockedReason: "NOT_REPLACEABLE", refundBy: "CALL_SHOP" })] };
const replacement = (extra: object = {}) => ({
  id: "c1", reference: "R-1001", status: "REQUESTED", stage: "REQUESTED", requestedBy: "CUSTOMER", reason: "DEFECTIVE", details: null, mode: null, goodsStage: "WAITING", pickupDate: null, pickupSlot: null, order: null, refundOffer: null,
  rejectionReason: null, createdAt: "2027-01-02T06:00:00.000Z", items: [{ orderItemId: "i1", productName: "Test Desk Lamp", packLabel: null, productImage: null, quantity: 1 }], canWithdraw: true, ...extra,
});
const returnCase = (extra: object = {}) => ({
  id: "c1", reference: "R-1001", status: "APPROVED", requestedBy: "CUSTOMER", reason: "OTHER", details: null, requestedAmountPaise: 19900, approvedAmountPaise: 19900, refundTiming: "AFTER_INSPECTION", refundPaidPaise: null, refundPaidAt: null,
  goodsStage: "WAITING", pickupDate: null, pickupSlot: null, rejectionReason: null, createdAt: "2027-01-02T06:00:00.000Z", items: [{ orderItemId: "i1", productName: "Test Desk Lamp", packLabel: null, quantity: 1, receivedQuantity: null }], canWithdraw: false, ...extra,
});
const problem = (status: number, code: string, error = "Something went wrong.") => ({ status, json: { error, code, details: null } });
const routeMissing = problem(404, "ROUTE_NOT_FOUND", "Not found.");

type Answer = { status: number; json: object } | object | "offline";
type Shop = { orders: object[]; returns: Answer; replacements: Answer; post: (path: string, body: Record<string, unknown>) => Answer; posts: { path: string; body: Record<string, unknown> }[] };

async function signedIn(page: Page, baseURL: string, given: Partial<Shop> = {}): Promise<Shop> {
  const shop: Shop = { orders: [order()], returns: returns(), replacements: replacements(), post: () => problem(500, "NOT_EXPECTED"), posts: [], ...given };
  await page.context().addCookies([{ name: "dk_session", value: "made-up-session-for-this-test", url: baseURL }]);
  const answer = (route: Route, value: Answer) => (value === "offline" ? route.abort() : "json" in (value as object) ? route.fulfill(value as { status: number; json: object }) : route.fulfill({ json: value as object }));
  await page.route("**/api/auth/me", (route) => answer(route, { account: { id: "a1", email: "test@example.test", fullName: "Test Customer" } }));
  await page.route("**/api/account/**", (route) => {
    const request = route.request();
    const { pathname } = new URL(request.url());
    if (request.method() === "POST") {
      const sent = { path: pathname, body: request.postDataJSON() as Record<string, unknown> };
      shop.posts.push(sent);
      return answer(route, shop.post(sent.path, sent.body));
    }
    if (pathname === `${PATH}/returns`) return answer(route, shop.returns);
    if (pathname === `${PATH}/replacements`) return answer(route, shop.replacements);
    if (pathname === "/api/account/orders") return answer(route, { items: shop.orders, pagination: { page: 1, limit: 10, total: shop.orders.length, totalPages: 1 } });
    const one = shop.orders.find((o) => pathname === `/api/account/orders/${(o as { orderNumber: string }).orderNumber}`);
    return answer(route, one ?? problem(404, "NOT_PART_OF_THIS_TEST"));
  });
  return shop;
}

const section = (page: Page) => page.getByRole("region", { name: /^Returns/ });
const noSidewaysScroll = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);

test("nothing new on a backend from before replacements", async ({ page, baseURL }) => {
  const old = order();
  delete (old as { replacementFor?: unknown }).replacementFor;
  await signedIn(page, baseURL!, { orders: [old], returns: returns(open), replacements: routeMissing });
  await page.goto(`/account/orders/${NUMBER}`);
  await expect(section(page).getByRole("heading", { name: "Returns", exact: true })).toBeVisible();
  await expect(section(page).getByRole("link", { name: "Request a return" })).toBeVisible();
  await expect(section(page)).not.toContainText(/replace|couldn’t/i);
  await expect(page.getByText("₹796").first()).toBeVisible();
});

test("while the shop does not take requests, a replacement the shop opened is still shown", async ({ page, baseURL }) => {
  const shop = await signedIn(page, baseURL!, { returns: returns({ blockedReason: "RETURN_OPEN", message: "A return for this order is already in progress." }), replacements: replacements({}, [replacement({ requestedBy: "SHOP", canWithdraw: false })]) });
  await page.goto(`/account/orders/${NUMBER}`);
  await expect(section(page).getByRole("heading", { name: "Returns and replacements" })).toBeVisible();
  await expect(section(page)).toContainText("Opened by the shop · Not working");
  await expect(section(page)).toContainText("The shop is reviewing this replacement.");
  await expect(section(page)).not.toContainText("already in progress");
  await expect(section(page)).not.toContainText("cannot be requested");
  await expect(section(page).getByRole("button")).toHaveCount(0);
  await expect(section(page).getByRole("link")).toHaveCount(0);

  // The shop moves it on while the customer is in another tab.
  shop.replacements = replacements({}, [replacement({ stage: "ON_THE_WAY", mode: "SWAP", canWithdraw: false, order: { orderNumber: REPLACEMENT, orderStatus: "OUT_FOR_DELIVERY" } })]);
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect(section(page)).toContainText("It is swapped at your door: keep the faulty item ready, with everything that came with it.");
  await expect(section(page).getByRole("link", { name: "Track your replacement" })).toHaveAttribute("href", `/account/orders/${REPLACEMENT}`);
});

test("a part that could not be loaded says so, and the rest stays", async ({ page, baseURL }) => {
  const shop = await signedIn(page, baseURL!, { returns: returns(open), replacements: problem(502, "UPSTREAM") });
  await page.goto(`/account/orders/${NUMBER}`);
  await expect(section(page).getByRole("alert")).toContainText("We couldn’t check replacements for this order.");
  await expect(section(page).getByRole("link", { name: "Request a return" })).toBeVisible();
  shop.replacements = replacements(canAsk);
  await section(page).getByRole("button", { name: "Try again" }).click();
  await expect(section(page).getByRole("link", { name: "Replace a faulty item" })).toBeVisible();
  await expect(section(page).getByRole("alert")).toHaveCount(0);
});

test("ask for a replacement: a lost answer is sent again as the same request", async ({ page, baseURL }) => {
  const shop = await signedIn(page, baseURL!, { returns: returns(open), replacements: replacements(canAsk), post: () => "offline" });
  await page.goto(`/account/orders/${NUMBER}`);
  await section(page).getByRole("link", { name: "Replace a faulty item" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Replace a faulty item" })).toBeVisible();

  // Nothing is chosen at the start; a line that cannot be chosen says why.
  await expect(page.getByRole("checkbox", { checked: true })).toHaveCount(0);
  await expect(page.getByRole("checkbox", { name: "Replace Test Mug" })).toBeDisabled();
  await expect(page.getByText("This item cannot be replaced online.")).toBeVisible();
  const send = page.getByRole("button", { name: "Send replacement request" });
  await expect(send).toBeDisabled();

  // Money back instead: a return when every chosen item allows it, otherwise a call.
  const money = page.getByRole("region", { name: "Want your money back instead?" });
  await expect(money.getByRole("link", { name: "Return for a refund" })).toHaveAttribute("href", `/account/orders/${NUMBER}/return`);
  await page.getByRole("checkbox", { name: "Replace Test Pen Set" }).check();
  await expect(money).toContainText("For a faulty item you can always ask the shop for a refund. Please call them.");
  await expect(money.getByRole("link", { name: /^Call/ })).toHaveAttribute("href", /^tel:\+91\d{10}$/);
  await page.getByRole("checkbox", { name: "Replace Test Pen Set" }).uncheck();

  await page.getByRole("checkbox", { name: "Replace Test Desk Lamp" }).check();
  await page.getByRole("button", { name: "More Test Desk Lamp" }).click();
  await page.getByRole("radio", { name: "Something else is wrong" }).click();
  await expect(send).toBeDisabled();
  await page.getByRole("textbox", { name: /Tell the shop more/ }).fill("The switch is stuck.");
  await send.click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("We couldn’t reach DoorKart.");

  shop.post = () => ({ status: 201, json: replacement({ reason: "OTHER" }) });
  await send.click();
  await expect(page.getByRole("heading", { name: "Replacement requested" })).toBeFocused();
  await expect(page.getByText("Your request R-1001 was sent.")).toBeVisible();
  expect(shop.posts).toHaveLength(2);
  expect(shop.posts[1]).toEqual(shop.posts[0]);
  expect(shop.posts[0].path).toBe(`${PATH}/replacements`);
  expect(shop.posts[0].body).toEqual({ items: [{ orderItemId: "i1", quantity: 2 }], reason: "OTHER", details: "The switch is stuck.", clientRequestId: expect.stringMatching(/^[0-9a-f-]{36}$/) });

  shop.replacements = replacements({ blockedReason: "CASE_OPEN", message: "In progress." }, [replacement()]);
  await page.getByRole("link", { name: "Back to the order" }).click();
  await expect(section(page)).toContainText("Waiting for the shop");
});

test("withdraw: asks first, and a retry sends the same request id", async ({ page, baseURL }) => {
  const shop = await signedIn(page, baseURL!, { replacements: replacements({ blockedReason: "CASE_OPEN", message: "In progress." }, [replacement()]), post: () => "offline" });
  await page.goto(`/account/orders/${NUMBER}`);
  await section(page).getByRole("button", { name: "Withdraw request" }).click();
  await section(page).getByRole("button", { name: "Keep it" }).click();
  expect(shop.posts).toHaveLength(0);
  await section(page).getByRole("button", { name: "Withdraw request" }).click();
  const yes = section(page).getByRole("button", { name: "Yes, withdraw" });
  await yes.click();
  await expect(section(page).getByRole("alert")).toContainText("We couldn’t reach DoorKart.");
  shop.post = () => {
    shop.replacements = replacements({}, [replacement({ stage: "WITHDRAWN", canWithdraw: false })]);
    return replacement({ stage: "WITHDRAWN", canWithdraw: false });
  };
  await yes.click();
  await expect(section(page)).toContainText("You withdrew this request.");
  expect(shop.posts.map((p) => p.path)).toEqual([`${PATH}/replacements/c1/withdraw`, `${PATH}/replacements/c1/withdraw`]);
  expect(shop.posts[1].body).toEqual(shop.posts[0].body);
});

test("a refund offer: one that ended says so, an accepted one goes on as a return", async ({ page, baseURL }) => {
  const offered = replacement({ stage: "WAITING_FOR_STOCK", mode: "SWAP", canWithdraw: false, order: { orderNumber: REPLACEMENT, orderStatus: "CONFIRMED" }, refundOffer: { amountPaise: 19900, offeredAt: "2027-01-03T06:00:00.000Z" } });
  const shop = await signedIn(page, baseURL!, {
    returns: returns({ blockedReason: "RETURN_OPEN", message: "A return for this order is already in progress." }),
    replacements: replacements({ blockedReason: "CASE_OPEN", message: "In progress." }, [offered]),
    post: () => problem(409, "REFUND_OFFER_ENDED", "The refund amount has changed. Pull down to refresh, or call the shop."),
  });
  await page.goto(`/account/orders/${NUMBER}`);
  await expect(section(page)).toContainText("The shop offers you a refund of ₹199 instead. You do not have to take it.");
  await section(page).getByRole("button", { name: "Accept refund of ₹199" }).click();
  await expect(section(page)).toContainText("Take ₹199 back instead of a replacement? The replacement is then cancelled.");
  await section(page).getByRole("button", { name: "Yes, refund" }).click();
  await expect(section(page).getByRole("alert")).toHaveText("The refund amount has changed. Load the page again, or call the shop.");

  shop.post = () => {
    shop.replacements = replacements({ blockedReason: "CASE_OPEN", message: "In progress." });
    shop.returns = returns({ blockedReason: "RETURN_OPEN", message: "A return for this order is already in progress." }, [returnCase()]);
    return returnCase();
  };
  await section(page).getByRole("button", { name: "Yes, refund" }).click();
  await expect(section(page)).toContainText("Refund approved: ₹199");
  await expect(section(page).getByText(/offers you a refund/)).toHaveCount(0);
  expect(shop.posts[1].path).toBe(`${PATH}/replacements/c1/accept-refund`);
  expect(shop.posts[1].body).toEqual({ requestId: expect.any(String), amountPaise: 19900 });
});

test("the Rs 0 replacement order: nothing to pay, no prices, and the way back", async ({ page, baseURL }) => {
  const shop = await signedIn(page, baseURL!, { orders: [replacementOrder(), order()] });
  await page.goto("/account/orders");
  const row = page.getByRole("link", { name: new RegExp(REPLACEMENT) });
  await expect(row).toContainText("Replacement");
  await expect(row).not.toContainText(/₹|Paid|pay/);
  await row.click();

  const main = page.getByRole("main");
  await expect(main).toContainText(/Replacement made on/);
  await expect(main).toContainText(`This replaces a faulty item from order ${NUMBER}. There is nothing to pay.`);
  await expect(main).toContainText("before you accept them.");
  await expect(main).not.toContainText(/₹|Subtotal|Returnable|Cash on Delivery|do not pay|Buy again/, { useInnerText: true }); // not the page before this one, which stays hidden in the document
  await expect(page.getByRole("region", { name: "Progress" }).getByRole("listitem")).toHaveCount(4);
  await expect(page.getByRole("region", { name: "Progress" }).getByRole("listitem").first()).toContainText("Confirmed");
  await expect(section(page)).toHaveCount(0);

  shop.orders[0] = replacementOrder({ orderStatus: "CANCELLED" });
  await page.reload();
  await expect(main).toContainText(`This was meant to replace a faulty item from order ${NUMBER}.`);
  await page.getByRole("link", { name: "Open the original order" }).click();
  await expect(page.getByRole("heading", { level: 1, name: `Order ${NUMBER}` })).toBeVisible();
});

test("phone width: the form, the cases and the page fit", async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  const shop = await signedIn(page, baseURL!, { returns: returns(open), replacements: replacements(canAsk, [replacement({ stage: "WITHDRAWN", canWithdraw: false })]) });
  await page.goto(`/account/orders/${NUMBER}/replace`);
  await page.getByRole("checkbox", { name: "Replace Test Desk Lamp" }).check();
  await noSidewaysScroll(page);
  shop.replacements = replacements({}, [replacement({ refundOffer: { amountPaise: 1234500, offeredAt: "2027-01-03T06:00:00.000Z" } })]);
  await page.goto(`/account/orders/${NUMBER}`);
  await section(page).getByRole("button", { name: /^Accept refund/ }).click();
  await noSidewaysScroll(page);
  await page.goto("/returns-and-replacements");
  await expect(page.getByRole("heading", { level: 1, name: "Returns and replacements" })).toBeVisible();
  await noSidewaysScroll(page);
});

test("the policy page is linked from where it matters", async ({ page }) => {
  for (const path of ["/", "/faq", "/terms-and-conditions", `/products/${(await someProduct(page)).slug}`]) {
    await page.goto(path);
    await expect(page.locator('a[href="/returns-and-replacements"]').first()).toBeAttached();
  }
  await page.goto("/returns-and-replacements");
  await expect(page.getByRole("main")).toContainText("For a faulty item you can always ask for a refund instead of a replacement");
});
