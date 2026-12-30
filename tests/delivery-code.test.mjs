import test from "node:test";
import assert from "node:assert/strict";
import { codeCardView, codeTime, groupedCode, hasOpenBoxAtDoor, isUnderway, parseDeliveryCode, spokenCode } from "../src/lib/delivery-code.ts";

const ready = { state: "READY", code: "012345", expiresAt: "2026-12-30T12:45:00.000Z" };

test("the server's answer is read strictly, and a code is kept only when it is ready", () => {
  assert.deepEqual(parseDeliveryCode(ready), ready);
  assert.deepEqual(parseDeliveryCode({ state: "WAITING", code: null, expiresAt: null }), { state: "WAITING" });
  assert.deepEqual(parseDeliveryCode({ state: "VERIFIED", code: "012345", expiresAt: null }), { state: "VERIFIED" });
  for (const bad of [null, "READY", {}, { state: "OTHER" }, { ...ready, code: 12345 }, { ...ready, code: "12345" }, { ...ready, code: null }, { ...ready, expiresAt: null }, { ...ready, expiresAt: "soon" }])
    assert.equal(parseDeliveryCode(bad), null);
});

test("a failed refresh keeps what is on screen; a failed first load says so; an ended session shows no code", () => {
  assert.equal(codeCardView(null, "none"), "loading");
  assert.equal(codeCardView(null, "failed"), "failed");
  assert.equal(codeCardView(ready, "failed"), "ready");
  assert.equal(codeCardView({ state: "WAITING" }, "failed"), "waiting");
  assert.equal(codeCardView({ state: "VERIFIED" }, "none"), "verified");
  assert.equal(codeCardView({ state: "NOT_NEEDED" }, "none"), "hidden");
  assert.equal(codeCardView(ready, "signedOut"), "signedOut");
});

test("the code is easy to read out, and its time is in India", () => {
  assert.equal(groupedCode("012345"), "012 345");
  assert.equal(spokenCode("012345"), "0 1 2 3 4 5");
  assert.equal(codeTime(ready.expiresAt), "6:15 pm");
});

test("open-box reminder only while such an item is out for delivery; nothing on an older backend", () => {
  const order = (orderStatus, ...openBox) => ({ orderStatus, items: openBox.map((o) => ({ openBox: o })) });
  assert.equal(hasOpenBoxAtDoor(order("OUT_FOR_DELIVERY", false, true)), true);
  assert.equal(hasOpenBoxAtDoor(order("OUT_FOR_DELIVERY", false, undefined)), false);
  assert.equal(hasOpenBoxAtDoor(order("PACKED", true)), false);
  assert.equal(hasOpenBoxAtDoor(order("DELIVERED", true)), false);
});

test("an order is looked at again until it is delivered or cancelled", () => {
  assert.equal(isUnderway("PACKED"), true);
  assert.equal(isUnderway("DELIVERY_FAILED"), true);
  assert.equal(isUnderway("DELIVERED"), false);
  assert.equal(isUnderway("CANCELLED"), false);
});
