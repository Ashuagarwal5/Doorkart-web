import test from "node:test";
import assert from "node:assert/strict";
import { reviewBody, validId } from "../src/lib/review-body.ts";
import { notificationHref } from "../src/lib/notification-link.ts";

test("reviewBody accepts a complete review and trims it", () => {
  assert.deepEqual(reviewBody({ rating: 4, title: "  Nice pen ", content: " Writes well. " }), { rating: 4, title: "Nice pen", content: "Writes well." });
});

test("reviewBody refuses missing or out-of-range values", () => {
  assert.equal(reviewBody(null), null);
  assert.equal(reviewBody({ rating: 0, title: "a", content: "b" }), null);
  assert.equal(reviewBody({ rating: 6, title: "a", content: "b" }), null);
  assert.equal(reviewBody({ rating: 3.5, title: "a", content: "b" }), null);
  assert.equal(reviewBody({ rating: "5", title: "a", content: "b" }), null);
  assert.equal(reviewBody({ rating: 5, title: "   ", content: "b" }), null);
  assert.equal(reviewBody({ rating: 5, title: "a", content: "" }), null);
  assert.equal(reviewBody({ rating: 5, title: "x".repeat(121), content: "b" }), null);
  assert.equal(reviewBody({ rating: 5, title: "a", content: "x".repeat(10001) }), null);
});

test("validId allows only plain ids", () => {
  assert.equal(validId("cmabc_123-x"), true);
  assert.equal(validId("../admin"), false);
  assert.equal(validId(""), false);
});

test("notificationHref maps each backend screen to a website page", () => {
  assert.equal(notificationHref("ORDER_DETAIL", { orderNumber: "DK-20261126-1001" }), "/account/orders/DK-20261126-1001");
  assert.equal(notificationHref("PRODUCT", { productId: "abc123" }), "/products/abc123");
  assert.equal(notificationHref("MY_REVIEWS", null), "/account/reviews");
  assert.equal(notificationHref("ORDERS", {}), "/account/orders");
  assert.equal(notificationHref("HOME", null), "/");
  assert.equal(notificationHref("NOTIFICATIONS", null), "/account/notifications");
});

test("notificationHref never builds a link from unsafe or missing values", () => {
  assert.equal(notificationHref("ORDER_DETAIL", { orderNumber: "../../evil" }), "/account/orders");
  assert.equal(notificationHref("PRODUCT", { productId: "https://evil.example" }), "/shop");
  assert.equal(notificationHref("SOMETHING_NEW", null), "/account/notifications");
  assert.equal(notificationHref(null, null), "/account/notifications");
});
