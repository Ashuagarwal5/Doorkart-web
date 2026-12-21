import test from "node:test";
import assert from "node:assert/strict";
import { money, discountPercent, secondImage, productImage } from "../src/lib/format.js";
import { categoryLabel } from "../src/lib/labels.js";

test("money formats paise as INR without trailing .00", () => {
  assert.equal(money(24900).replace(/\s/g, ""), "₹249");
  assert.equal(money(24950).replace(/\s/g, ""), "₹249.50");
});

test("discountPercent is genuine and never negative", () => {
  assert.equal(discountPercent({ mrpPaise: 49900, sellingPricePaise: 24900 }), 50);
  assert.equal(discountPercent({ mrpPaise: 100, sellingPricePaise: 100 }), 0);
  assert.equal(discountPercent({ mrpPaise: 50, sellingPricePaise: 100 }), 0);
});

test("image helpers skip videos and fall back to the placeholder", () => {
  const p = { images: [{ url: "a.mp4", mediaType: "VIDEO" }, { url: "b.webp", mediaType: "IMAGE" }, { url: "c.webp", mediaType: "IMAGE" }] };
  assert.equal(productImage(p), "b.webp");
  assert.equal(secondImage(p), "c.webp");
  assert.equal(productImage({ images: [] }), "/assets/product-placeholder.svg");
  assert.equal(secondImage({ images: [] }), null);
});

test("categoryLabel corrects only the known typo and never touches other names", () => {
  assert.equal(categoryLabel("statinoery", "Statinoery"), "Stationery");
  assert.equal(categoryLabel("toys", "Toys"), "Toys");
});

// ---- Vibrant Blue redesign helpers (TypeScript modules, loaded through Node's type stripping) ----
const { isHiddenCategory } = await import("../src/lib/labels.js");
const { tintFor, productTint, topLevel, bestOffers, BUDGETS } = await import("../src/lib/merch.ts");
const { toShopInfo, whatsappLink } = await import("../src/lib/shop.ts");

test("the placeholder 'test' category is hidden, real ones are not", () => {
  assert.equal(isHiddenCategory("test"), true);
  assert.equal(isHiddenCategory("TEST"), true);
  assert.equal(isHiddenCategory("toys"), false);
});

test("category tints: top-level fixed, subcategories inherit, unknown slugs are stable", () => {
  assert.equal(tintFor("stationery"), "sky");
  assert.equal(tintFor("pens-pencils", "stationery"), "sky");
  assert.equal(productTint({ slug: "attar-roll-on", name: "Attar", parent: { id: "p", slug: "perfumes", name: "P" } }), "peach");
  assert.equal(tintFor("something-new"), tintFor("something-new"));
});

test("topLevel keeps categories without a (visible) parent", () => {
  const cats = [
    { id: "a", slug: "a", parentId: null },
    { id: "b", slug: "b", parentId: "a" },
    { id: "c", slug: "c", parentId: "hidden-parent" },
  ];
  assert.deepEqual(topLevel(cats).map((c) => c.id), ["a", "c"]);
});

test("bestOffers ranks only real, in-stock savings", () => {
  const p = (id, mrp, price, inStock = true) => ({ id, mrpPaise: mrp, sellingPricePaise: price, inStock });
  const result = bestOffers([p("none", 100, 100), p("small", 100, 90), p("big", 100, 50), p("gone", 100, 10, false), p("bad", 50, 100)]);
  assert.deepEqual(result.map((x) => x.id), ["big", "small"]);
});

test("budget tiles are whole-rupee limits", () => {
  for (const b of BUDGETS) assert.ok(Number.isInteger(b.maxPrice) && b.maxPrice > 0);
});

test("shop info falls back to the documented contact and builds WhatsApp links", () => {
  assert.equal(toShopInfo(null).phone.length, 10);
  assert.equal(toShopInfo({ phone: "9000000000", whatsapp: null }).whatsapp, "9000000000");
  assert.equal(whatsappLink("95216 80015", "Hi & bye"), "https://wa.me/919521680015?text=Hi%20%26%20bye");
});

test("listing page size stays within the API limit of 50", async () => {
  const { PAGE_SIZE } = await import("../src/lib/merch.ts");
  assert.ok(Number.isInteger(PAGE_SIZE) && PAGE_SIZE > 0 && PAGE_SIZE <= 50);
});

// ---- Step 3: cart rules and sign-in redirect guard ----
const cart = await import("../src/lib/cart.ts");
const { safeNext } = await import("../src/lib/next-path.ts");

const P = (over = {}) => ({ id: "p1", name: "Pens", slug: "pens", sellingPricePaise: 1000, mrpPaise: 1200, availableQuantity: 5, inStock: true, minOrderQuantity: 1, category: { slug: "x", name: "X" }, images: [], ...over });
const pack = { id: "v1", label: "Pack of 5", unitsPerPack: 5, sellingPricePaise: 4000, mrpPaise: 5000, availableQuantity: 3 };
const L = (over = {}) => ({ key: "p1", product: P(), variant: null, quantity: 1, ...over });

test("line price, limits and minimums follow the product or its pack", () => {
  assert.equal(cart.unitPrice(L()), 1000);
  assert.equal(cart.unitPrice(L({ variant: pack })), 4000);
  assert.equal(cart.maxQuantity(L({ product: P({ availableQuantity: 500 }) })), 100);
  assert.equal(cart.maxQuantity(L({ variant: pack })), 3);
  assert.equal(cart.minQuantity(L({ product: P({ minOrderQuantity: 12 }) })), 12);
  assert.equal(cart.minQuantity(L({ product: P({ minOrderQuantity: 12 }), variant: pack })), 3);
  assert.equal(cart.lineKey("p1", "v1"), "p1:v1");
});

test("packs with no real price are never offered", () => {
  const product = P({ variants: [pack, { ...pack, id: "v0", sellingPricePaise: 0 }, { ...pack, id: "v2", isActive: false }] });
  assert.deepEqual(cart.buyableVariants(product).map((v) => v.id), ["v1"]);
});

test("minimum order quantity counts pieces across single and pack lines", () => {
  const product = P({ minOrderQuantity: 6 });
  assert.equal(cart.minimumShortfalls([L({ product, quantity: 1 })]).length, 1);
  assert.equal(cart.minimumShortfalls([L({ product, quantity: 1 }), L({ key: "p1:v1", product, variant: pack, quantity: 1 })]).length, 0);
});

test("estimate uses the backend delivery rule", () => {
  const rule = { deliveryChargePaise: 2000, freeDeliveryThresholdPaise: 40000, minimumOrderPaise: 19900 };
  const small = cart.estimate([L({ quantity: 2 })], rule);
  assert.deepEqual([small.subtotalPaise, small.deliveryChargePaise, small.totalPaise, small.minimumShortPaise], [2000, 2000, 4000, 17900]);
  const big = cart.estimate([L({ product: P({ sellingPricePaise: 40000 }) })], rule);
  assert.equal(big.deliveryChargePaise, 0);
  assert.equal(cart.estimate([L()], null).totalPaise, null);
});

test("revalidation flags price changes, caps stock and marks missing items", () => {
  const lines = [L({ quantity: 4 }), L({ key: "p2", product: P({ id: "p2" }) })];
  const { lines: next, changes } = cart.revalidateLines(lines, [P({ sellingPricePaise: 1100, availableQuantity: 2 })]);
  assert.equal(changes.p1, "price");
  assert.equal(next[0].quantity, 2);
  assert.equal(changes.p2, "gone");
});

test("sign-in redirects only to same-site paths", () => {
  assert.equal(safeNext("/checkout"), "/checkout");
  assert.equal(safeNext("https://evil.example"), "/account");
  assert.equal(safeNext("//evil.example"), "/account");
  assert.equal(safeNext("/\\evil.example"), "/account");
  assert.equal(safeNext("/api/auth/logout"), "/account");
  assert.equal(safeNext(null), "/account");
});

// ---- Step 4: order and return wording ----
const os = await import("../src/lib/order-status.ts");

test("orders can be cancelled only while placed and unpaid", () => {
  assert.equal(os.canCancel("PLACED", "PENDING"), true);
  assert.equal(os.canCancel("CONFIRMED", "PENDING"), false);
  assert.equal(os.canCancel("PLACED", "COLLECTED"), false);
});

test("order progress steps and labels", () => {
  assert.equal(os.stepIndex("PLACED"), 0);
  assert.equal(os.stepIndex("DELIVERED"), 4);
  assert.equal(os.stepIndex("CANCELLED"), -1);
  assert.equal(os.orderLabel("OUT_FOR_DELIVERY"), "Out for delivery");
  assert.equal(os.orderLabel("SOMETHING_NEW"), "something new");
  assert.equal(os.paymentLabel("PENDING"), "To pay on delivery");
});

test("return wording covers every backend reason and state", () => {
  assert.deepEqual(os.RETURN_REASONS.map((r) => r.value), ["DAMAGED", "WRONG_ITEM", "NOT_AS_DESCRIBED", "NO_LONGER_NEEDED", "OTHER"]);
  for (const s of ["REQUESTED", "APPROVED", "REJECTED", "COMPLETED", "WITHDRAWN"]) assert.notEqual(os.returnLabel(s), s.toLowerCase());
  assert.equal(os.formatDay("2026-12-24"), "24 Dec 2026");
  assert.equal(os.formatDay("bad"), "");
});
