import type { Metadata } from "next";
import Link from "next/link";
import Legal from "../legal";
import { getAllProducts, getCatalog } from "@/lib/store-api";
import { toShopInfo, whatsappLink } from "@/lib/shop";

export const metadata: Metadata = {
  title: "Returns and replacements",
  description: "How to return an item, get a faulty one replaced or ask for your money back at DoorKart.",
  alternates: { canonical: "/returns-and-replacements" },
};

// Dev-only check off for this page, like the FAQ: the page is still prerendered.
export const instant = false;

export default async function ReturnsAndReplacements() {
  const [{ shop }, products] = await Promise.all([getCatalog(), getAllProducts()]);
  const { phone, whatsapp } = toShopInfo(shop);
  // The shop sends these days only while it takes replacement requests online. Until then the page says to call.
  const online = products.some((p) => p.policy?.replaceDays);
  const call = <a href={`tel:+91${phone}`}>call the shop on +91 {phone}</a>;
  return (
    <Legal title="Returns and replacements" draft={false}>
      <h2>1. Returning an item</h2>
      <p>
        The product page shows whether an item can be returned, and for how many days after delivery. Your order keeps
        the terms it was bought with, even if the product page changes later.
      </p>
      <p>
        To ask for a return, sign in and open the order in <Link href="/account/orders">Your orders</Link> once it is
        delivered and paid, then choose <strong>Request a return</strong>. If you ordered without an account, or a
        return is not offered there, {call}.
      </p>
      <h2>2. Replacing a faulty item</h2>
      <p>
        If an item is damaged, not working, not the one you ordered, or has parts missing, the shop can send you a good
        one. There is nothing to pay.
      </p>
      {online ? (
        <p>
          The product page shows for how many days after delivery you can ask. Sign in and open the order in{" "}
          <Link href="/account/orders">Your orders</Link> once it is delivered and paid, then choose{" "}
          <strong>Replace a faulty item</strong>. If you ordered without an account, or a replacement is not offered
          there, {call}.
        </p>
      ) : (
        <p>To ask for a replacement, {call} as soon as you notice that something is wrong. Please have your order number ready.</p>
      )}
      <h2>3. How a replacement works</h2>
      <p>
        The shop reviews every request and may call you. It then brings a good one to the address of your order and
        takes the faulty one back. Sometimes it collects the faulty one and checks it first. Until then, please keep the
        item with everything that came with it.
      </p>
      <p>
        If the good one is out of stock, you can wait for it. The shop may also offer you a refund instead. You are free
        to say no and wait.
      </p>
      <p>
        A replacement has its own days, counted from the day it reaches you. If the same item has already been replaced
        twice, please call the shop, so they can put it right.
      </p>
      <h2>4. How the days are counted</h2>
      <p>
        Days are counted from the day of delivery, in India time. With 7 days, for example, an item delivered on the 1st
        can be reported until the end of the 8th.
      </p>
      <h2>5. Want your money back instead?</h2>
      <p>
        For a faulty item you can always ask for a refund instead of a replacement, also when the item is marked as
        non-returnable. Ask for it with a return where your order offers one, otherwise {call}.
      </p>
      <h2>6. Refunds</h2>
      <p>
        The shop reviews every request and works out the refund from what you paid for the items you give back, after any
        coupon discount. The delivery charge is refunded when everything in the order comes back.
      </p>
      <p>
        Refunds are paid in cash, when the item is picked up or after the shop has checked it. Your order page shows the
        amount the shop has approved.
      </p>
      <h2>7. Questions?</h2>
      <p>
        Please {call}, or{" "}
        <a href={whatsappLink(whatsapp, "Hi DoorKart, I have a question about a return or replacement.")} target="_blank" rel="noopener noreferrer">
          write on WhatsApp
        </a>
        .
      </p>
    </Legal>
  );
}
