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
