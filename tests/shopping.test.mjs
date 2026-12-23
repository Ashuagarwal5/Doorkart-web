import test from "node:test";
import assert from "node:assert/strict";
import { buyAgain, estimate, hasOwnDeliveryCharge, mergeFresh } from "../src/lib/cart.ts";
import { descriptionBlocks } from "../src/lib/description.ts";

const product = (id, extra = {}) => ({ id, name: id, slug: id, mrpPaise: 20000, sellingPricePaise: 10000, inStock: true, availableQuantity: 10, isFeatured: false, isNew: false, category: { name: "c", slug: "c" }, images: [], ...extra });
const line = (p, quantity = 1) => ({ key: p.id, product: p, variant: null, quantity });

test("free delivery: how much more is needed, and nothing once reached", () => {
  const rule = { deliveryChargePaise: 3000, freeDeliveryThresholdPaise: 50000, minimumOrderPaise: null };
  assert.equal(estimate([line(product("a"), 2)], rule).toFreeDeliveryPaise, 30000);
  const reached = estimate([line(product("a"), 5)], rule);
  assert.equal(reached.toFreeDeliveryPaise, 0);
  assert.equal(reached.deliveryChargePaise, 0);
  assert.equal(estimate([line(product("a"))], { ...rule, freeDeliveryThresholdPaise: null }).toFreeDeliveryPaise, 0);
});

test("a product with its own delivery setting is left to checkout", () => {
  const policy = (mode) => ({ policy: { delivery: { mode, chargePaise: null }, returnable: true, returnDays: 7 } });
  assert.equal(hasOwnDeliveryCharge([line(product("a", policy("DEFAULT"))), line(product("old"))]), false);
  assert.equal(hasOwnDeliveryCharge([line(product("a", policy("DEFAULT"))), line(product("b", policy("FREE")))]), true);
});

test("buy again uses today's stock, minimum and packs, and names what is gone", () => {
  const pack = { id: "v1", label: "Pack of 5", unitsPerPack: 5, mrpPaise: 9, sellingPricePaise: 8, availableQuantity: 2 };
  const fresh = [product("a"), product("few", { availableQuantity: 2 }), product("min", { minOrderQuantity: 3 }), product("packed", { variants: [pack] }), product("sold", { inStock: false, availableQuantity: 0 })];
  const item = (productId, quantity, variantId = null) => ({ productId, variantId, productName: `Old ${productId}`, quantity });
  const { lines, missing } = buyAgain([item("a", 4), item("few", 6), item("min", 1), item("packed", 1, "v1"), item("packed", 1, "gone"), item("sold", 1), item("deleted", 1)], fresh);
  assert.deepEqual(lines.map((l) => [l.key, l.quantity]), [["a", 4], ["few", 2], ["min", 3], ["packed:v1", 1]]);
  assert.deepEqual(missing, ["Old packed", "Old sold", "Old deleted"]);
});

test("remembered products take today's data; ones no longer listed show as sold out", () => {
  const list = [product("a"), product("gone"), product("unasked")];
  const merged = mergeFresh(list, [product("a", { sellingPricePaise: 5000 })], ["a", "gone"]);
  assert.equal(merged[0].sellingPricePaise, 5000);
  assert.equal(merged[1].inStock, false);
  assert.equal(merged[2].inStock, true);
});

test("descriptions become paragraphs and bullet lists with bold lead-ins", () => {
  assert.deepEqual(descriptionBlocks("Handy holder.\n\n• Easy to clean: wipe with a cloth\n• Sturdy\nOpens 10:30 daily"), [
    { type: "text", text: "Handy holder." },
    { type: "list", items: [{ label: "Easy to clean", text: "wipe with a cloth" }, { label: "", text: "Sturdy" }] },
    { type: "text", text: "Opens 10:30 daily" },
  ]);
});
