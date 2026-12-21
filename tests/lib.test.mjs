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
