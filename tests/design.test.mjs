import test from "node:test";
import assert from "node:assert/strict";

const { shopTitle } = await import("../src/lib/shop-title.ts");
const { paymentLabel } = await import("../src/lib/order-status.ts");
const title = (qs, names) => shopTitle(new URLSearchParams(qs), names).title;

test("the shop page is named after the search or its only filter", () => {
  assert.equal(title(""), "Shop all products");
  assert.equal(title("search=perfume&maxPrice=99"), "Results for “perfume”");
  assert.equal(title("search=%20%20"), "Shop all products");
  assert.equal(title("new=true"), "New arrivals");
  assert.equal(title("featured=true"), "Featured products");
  assert.equal(title("maxPrice=99"), "Products under ₹99");
  assert.equal(title("minPrice=100&maxPrice=199"), "Products from ₹100 to ₹199");
  assert.equal(title("category=toys", { toys: "Toys" }), "Toys");
});

test("unknown, broken or several filters keep the general name", () => {
  assert.equal(title("category=nope"), "Shop all products");
  assert.equal(title("maxPrice=abc"), "Shop all products");
  assert.equal(title("new=true&maxPrice=99"), "Shop all products");
  assert.equal(title("search=" + "a".repeat(300)).length, "Results for “”".length + 100);
});

test("a cancelled order is not shown as still to pay", () => {
  assert.equal(paymentLabel("PENDING", "CANCELLED"), "Nothing to pay");
  assert.equal(paymentLabel("PENDING", "PACKED"), "To pay on delivery");
  assert.equal(paymentLabel("REFUNDED", "CANCELLED"), "Refunded");
  assert.equal(paymentLabel("PENDING"), "To pay on delivery");
});
