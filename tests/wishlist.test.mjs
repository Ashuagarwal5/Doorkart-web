import test from "node:test";
import assert from "node:assert/strict";
import { MAX_WISHLIST, wishlistIds, wishlistPlan, wishlistProducts } from "../src/lib/wishlist.ts";

test("only a list saved without signing in is added to the account", () => {
  assert.equal(wishlistPlan(""), "merge");
  // The device's list already belongs to an account: this one's, or somebody else's on a shared device.
  assert.equal(wishlistPlan("account-1"), "load");
});

test("the account's order is kept, and ids with no product are left out", () => {
  const p = (id, name = id) => ({ id, name });
  const list = wishlistProducts(["b", "gone", "a"], [p("a", "old")], [p("a", "today"), p("b")]);
  assert.deepEqual(list.map((x) => `${x.id}:${x.name}`), ["b:b", "a:today"]);
});

test("a request may only hold a short list of plain ids", () => {
  assert.deepEqual(wishlistIds(["cm1", "a-b_c"]), ["cm1", "a-b_c"]);
  assert.deepEqual(wishlistIds([]), []);
  assert.equal(wishlistIds("cm1"), null);
  assert.equal(wishlistIds(["../x"]), null);
  assert.equal(wishlistIds([1]), null);
  assert.equal(wishlistIds(Array(MAX_WISHLIST + 1).fill("a")), null);
});
