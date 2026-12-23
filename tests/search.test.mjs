import test from "node:test";
import assert from "node:assert/strict";
import { closestProducts, correctSpelling, distance, rankProducts, searchWords } from "../src/lib/search.ts";

const p = (name, category = "Gifts", extra = {}) => ({ id: name, slug: name, name, inStock: true, category: { name: category, slug: "c" }, images: [], ...extra });
const names = (list) => list.map((x) => x.name);

test("searchWords drops filler words but keeps a search made only of them", () => {
  assert.deepEqual(searchWords("Gift for the Girl"), ["gift", "girl"]);
  assert.deepEqual(searchWords("for"), ["for"]);
});

test("a whole word in the name comes before part of a word or the description only", () => {
  const list = [p("Perfume Duo"), p("Carrom Board"), p("Police Car Toy"), p("Hot Wheels", "Cars & Vehicles")];
  assert.deepEqual(names(rankProducts(list, "car")), ["Police Car Toy", "Hot Wheels", "Carrom Board", "Perfume Duo"]);
});

test("equal matches keep their order, with sold-out products after the others", () => {
  const list = [p("Red Pen", "Pens", { inStock: false }), p("Blue Pen", "Pens"), p("Gel Pens", "Pens")];
  assert.deepEqual(names(rankProducts(list, "pen")), ["Blue Pen", "Gel Pens", "Red Pen"]);
});

test("all words of the search beat one strong word", () => {
  const list = [p("Cricket Gloves", "Cricket"), p("Kashmir Cricket Bat", "Cricket"), p("Bat Grip", "Sports")];
  assert.equal(rankProducts(list, "cricket bat")[0].name, "Kashmir Cricket Bat");
});

test("closest products: most matching words first, and nothing unrelated", () => {
  const list = [p("Hair Set for Girls", "Gift Items"), p("Photo Mug", "Gift Items"), p("Glue Stick", "Stationery")];
  assert.deepEqual(names(closestProducts(list, "gift for girl")), ["Hair Set for Girls", "Photo Mug"]);
  assert.deepEqual(closestProducts(list, "xyz"), []);
});

test("spelling help uses only the shop's own words, and leaves good or unknown words alone", () => {
  const list = [p("Spiral Notebook A4"), p("Cricket Bat"), p("Perfume Spray")];
  assert.equal(correctSpelling("notbook", list, []), "notebook");
  assert.equal(correctSpelling("criket bat", list, []), "cricket bat");
  assert.equal(correctSpelling("notebooks", list, []), null);
  assert.equal(correctSpelling("perfum", list, []), null); // already finds "perfume"
  assert.equal(correctSpelling("xyzzyq", list, []), null);
  assert.equal(correctSpelling("bta", list, []), null); // too short to guess safely
  assert.equal(correctSpelling("decoraton", list, [{ name: "Decoration Items" }]), "decoration");
});

test("distance counts a swapped pair of letters once", () => {
  assert.equal(distance("pnecil", "pencil"), 1);
  assert.equal(distance("abc", "abcdef"), 3);
});
