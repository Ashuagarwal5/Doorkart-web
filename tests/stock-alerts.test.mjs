import test from "node:test";
import assert from "node:assert/strict";
import { askedMessage, isPendingAsk, rememberAsk } from "../src/lib/stock-alerts.ts";
import { toShopInfo } from "../src/lib/shop.ts";

test("a 'Notify me' tapped before signing in is finished for that product only, and only soon after", () => {
  const now = 1_800_000_000_000;
  const raw = rememberAsk("p1", now);
  assert.equal(isPendingAsk(raw, "p1", now + 5 * 60000), true);
  assert.equal(isPendingAsk(raw, "p2", now + 5 * 60000), false);
  assert.equal(isPendingAsk(raw, "p1", now + 31 * 60000), false);
  // A clock that went backwards, or something else in storage.
  assert.equal(isPendingAsk(raw, "p1", now - 1), false);
  for (const bad of [null, "", "{", "null", "[]", '{"productId":"p1"}', '{"productId":"p1","at":"now"}']) assert.equal(isPendingAsk(bad, "p1", now), false);
});

test("the message promises an email only when one will be sent", () => {
  assert.match(askedMessage("Bangle", true), /email you when Bangle/);
  assert.doesNotMatch(askedMessage("Bangle", false), /email/);
});

test("a shop that says nothing about back-in-stock messages keeps the WhatsApp button", () => {
  assert.equal(toShopInfo(null).stockAlerts, false);
  assert.equal(toShopInfo({ name: "DoorKart" }).stockAlerts, false);
  assert.equal(toShopInfo({ stockAlerts: true }).stockAlerts, true);
});
