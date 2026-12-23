import test from "node:test";
import assert from "node:assert/strict";
import { cleanCode, offerTerms, offerTitle, sortOffers } from "../src/lib/coupons.ts";

const offer = (overrides = {}) => ({ code: "WELCOME50", type: "AMOUNT", amountPaise: 5000, percent: null, maxDiscountPaise: null, minimumOrderPaise: 49900, firstOrderOnly: false, endsOn: "2027-01-31", ...overrides });

test("a typed code is tidied, and anything else becomes no code", () => {
  assert.equal(cleanCode("  welcome50 "), "WELCOME50");
  assert.equal(cleanCode("x".repeat(100)).length, 40);
  assert.equal(cleanCode(undefined), "");
  assert.equal(cleanCode({ code: "A" }), "");
});

test("an offer says what it saves, on what, and its real last day", () => {
  assert.equal(offerTitle(offer()), "₹50 off");
  assert.equal(offerTitle(offer({ type: "PERCENT", amountPaise: null, percent: 10, maxDiscountPaise: 10000 })), "10% off, up to ₹100");
  assert.equal(offerTerms(offer()), "On items worth ₹499 or more · Until 31 Jan 2027");
  assert.equal(offerTerms(offer({ minimumOrderPaise: 0, firstOrderOnly: true })), "First order only · Until 31 Jan 2027");
});

test("coupons the bag qualifies for come first, the rest keep the shop's order", () => {
  const list = [offer({ code: "BIG", minimumOrderPaise: 100000 }), offer({ code: "MID" }), offer({ code: "ANY", minimumOrderPaise: 0 })];
  assert.deepEqual(sortOffers(list, 50000).map((c) => c.code), ["MID", "ANY", "BIG"]);
  assert.equal(list[0].code, "BIG");
});
