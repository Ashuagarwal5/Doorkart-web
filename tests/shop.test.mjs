import test from "node:test";
import assert from "node:assert/strict";
import { shopTown } from "../src/lib/shop.ts";

test("shopTown takes the town from the shop address", () => {
  assert.equal(shopTown("Main market, Sambhar Lake"), "Sambhar Lake");
  assert.equal(shopTown("Shop 4, Station Road, Jaipur "), "Jaipur");
  assert.equal(shopTown("Sambhar Lake"), "Sambhar Lake");
});

test("shopTown gives no town for missing or unusable addresses", () => {
  assert.equal(shopTown(null), null);
  assert.equal(shopTown(""), null);
  assert.equal(shopTown("Main market, 303604"), null);
  assert.equal(shopTown("Main market, ,"), null);
});
