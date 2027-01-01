import test from "node:test";
import assert from "node:assert/strict";
import { describeReplacement, faultLabel, isOpenReplacement, onlineWords, refundInstead, replaceableNote, returnBlockedMessage } from "../src/lib/order-status.ts";

const row = (extra) => ({ stage: "REQUESTED", mode: null, goodsStage: "WAITING", pickupDate: null, pickupSlot: null, rejectionReason: null, canWithdraw: false, ...extra });
const SWAP = "It is swapped at your door: keep the faulty item ready, with everything that came with it.";

test("every stage has its words", () => {
  const said = (extra) => {
    const { label, text } = describeReplacement(row(extra));
    return [label, text];
  };
  assert.deepEqual(said({ canWithdraw: true }), ["Waiting for the shop", "The shop will review your request and may call you. You can withdraw it until the shop decides."]);
  assert.deepEqual(said({}), ["Waiting for the shop", "The shop is reviewing this replacement."]);
  assert.deepEqual(said({ stage: "WITHDRAWN" }), ["Withdrawn", "You withdrew this request."]);
  assert.deepEqual(said({ stage: "REJECTED", rejectionReason: "The item works." }), ["Not accepted", "The shop could not replace this: The item works."]);
  assert.match(said({ stage: "REJECTED" })[1], /call the shop/);
  assert.deepEqual(said({ stage: "WAITING_FOR_STOCK" }), ["Waiting for stock", "The shop will send you a good one as soon as it is back in stock."]);
  assert.deepEqual(said({ stage: "COLLECTING", pickupDate: "2027-01-05", pickupSlot: "10 am to 1 pm" }), [
    "Pickup planned",
    "The faulty item will be picked up on 5 Jan 2027, 10 am to 1 pm. Once the shop has checked it, a good one is sent to you.",
  ]);
  assert.deepEqual(said({ stage: "COLLECTING" }), ["Approved", "The shop will contact you to pick up the faulty item. Once the shop has checked it, a good one is sent to you."]);
  assert.equal(said({ stage: "CHECKING" })[0], "Being checked");
  assert.deepEqual(said({ stage: "PREPARING", mode: "PICKUP_FIRST" }), ["Being prepared", "The shop is getting a good one ready for you."]);
  assert.deepEqual(said({ stage: "ON_THE_WAY", mode: "PICKUP_FIRST", goodsStage: "RECEIVED" }), ["On the way", "A good one is on its way. There is nothing to pay."]);
  assert.equal(said({ stage: "NOT_DELIVERED" })[0], "Not delivered");
  assert.deepEqual(said({ stage: "REPLACED" }), ["Replaced", "You have the replacement. There was nothing to pay."]);
  assert.equal(said({ stage: "A_NEWER_ONE" })[0], "In progress");
});

test("the swap at the door is said only while the faulty item is still with the customer", () => {
  for (const stage of ["PREPARING", "ON_THE_WAY"]) {
    assert.ok(describeReplacement(row({ stage, mode: "SWAP" })).text.endsWith(SWAP));
    assert.ok(describeReplacement(row({ stage, mode: "SWAP", goodsStage: "PICKUP_SCHEDULED" })).text.endsWith(SWAP));
    assert.ok(!describeReplacement(row({ stage, mode: "SWAP", goodsStage: "PICKED_UP" })).text.includes(SWAP));
    assert.ok(!describeReplacement(row({ stage, mode: "PICKUP_FIRST" })).text.includes(SWAP));
  }
  assert.ok(!describeReplacement(row({ stage: "REPLACED", mode: "SWAP" })).text.includes(SWAP));
});

test("an order is looked at again while a replacement is open", () => {
  for (const stage of ["REQUESTED", "WAITING_FOR_STOCK", "ON_THE_WAY", "A_NEWER_ONE"]) assert.equal(isOpenReplacement({ stage }), true);
  for (const stage of ["WITHDRAWN", "REJECTED", "REPLACED"]) assert.equal(isOpenReplacement({ stage }), false);
});

test("money back: a return online only when every chosen item allows it", () => {
  const items = [{ orderItemId: "a", refundBy: "RETURN" }, { orderItemId: "b", refundBy: "CALL_SHOP" }];
  assert.equal(refundInstead(items, []), "RETURN");
  assert.equal(refundInstead(items, ["a"]), "RETURN");
  assert.equal(refundInstead(items, ["a", "b"]), "CALL_SHOP");
  assert.equal(refundInstead(items.slice(1), []), "CALL_SHOP");
  assert.equal(refundInstead([], []), "CALL_SHOP");
});

test("each line says how many can be replaced, or why none", () => {
  const item = { purchasedQuantity: 3, replaceableQuantity: 3, blockedReason: null, lastDay: "2027-01-08", isReplacement: false };
  assert.equal(replaceableNote(item), "You bought 3 · ask by 8 Jan 2027");
  assert.equal(replaceableNote({ ...item, replaceableQuantity: 1 }), "You bought 3, 1 left to replace · ask by 8 Jan 2027");
  assert.equal(replaceableNote({ ...item, purchasedQuantity: 1, replaceableQuantity: 1, isReplacement: true, lastDay: null }), "A replacement you received (1)");
  const blocked = (blockedReason) => replaceableNote({ ...item, replaceableQuantity: 0, blockedReason });
  assert.equal(blocked("NONE_LEFT"), "Already returned or replaced.");
  assert.match(blocked("LIMIT_REACHED"), /^Already replaced twice\./);
  assert.match(blocked("WINDOW_CLOSED"), /ended on 8 Jan 2027/);
  assert.match(blocked("NOT_REPLACEABLE"), /cannot be replaced online/);
  assert.match(blocked("A_NEWER_ONE"), /cannot be replaced online/);
});

test("the backend's app wording is put in the website's words", () => {
  assert.equal(onlineWords("Replacements cannot be requested in the app right now."), "Replacements cannot be requested online right now.");
  assert.equal(onlineWords("The refund amount has changed. Pull down to refresh, or call the shop."), "The refund amount has changed. Load the page again, or call the shop.");
  assert.equal(faultLabel("DEFECTIVE"), "Not working");
  assert.equal(faultLabel(null), null);
});

test("the order page does not call an open replacement a return", () => {
  const returns = (blockedReason, cases = []) => ({ eligibility: { canRequest: !blockedReason, blockedReason, message: blockedReason ? "A reason." : null }, cases });
  assert.equal(returnBlockedMessage(returns("RETURN_OPEN"), false), null);
  assert.equal(returnBlockedMessage(returns("RETURN_OPEN", [{ status: "COMPLETED" }]), false), null);
  assert.equal(returnBlockedMessage(returns("RETURN_OPEN", [{ status: "APPROVED" }]), false), "A reason.");
  assert.equal(returnBlockedMessage(returns("WINDOW_CLOSED"), false), "A reason.");
  assert.equal(returnBlockedMessage(returns("WINDOW_CLOSED"), true), null);
  assert.equal(returnBlockedMessage(returns(null), false), null);
});
