import Legal from "../legal";
export const metadata = { title: "Terms & Conditions" };
export default function Terms() {
  return (
    <Legal title="Terms & Conditions">
      <p>Draft updated: 16 October 2026.</p>
      <h2>1. Scope and launch status</h2>
      <p>
        These draft terms cover the DoorKart storefront. When no live catalogue
        is connected, products and prices are labelled as samples and checkout
        is disabled. Sample items are not an offer to sell.
      </p>
      <h2>2. Product information</h2>
      <p>
        Review live descriptions, specifications, prices, and availability
        before ordering. Preview photography is illustrative. Delivery coverage
        and timing must be confirmed by the store; decorative website content is
        not a delivery commitment.
      </p>
      <h2>3. Orders and payment</h2>
      <p>
        Checkout requires contact and delivery details and supports Cash on
        Delivery only. Displayed subtotals and checkout totals are estimates.
        The existing store service validates stock, prices, delivery
        eligibility, charges, and final totals. A confirmation is shown only
        after it accepts an order.
      </p>
      <h2>4. Interrupted submissions</h2>
      <p>
        Retry an unresolved order from the same tab. The website resends its
        original request identifier to prevent duplicates. Do not place another
        order for the same purchase until the earlier submission is resolved.
      </p>
      <h2>5. Delivery and shopping policies</h2>
      <p>
        Delivery is available only to configured areas, subject to store
        validation.{" "}
        <a href="/returns-and-replacements">Returns and replacements</a> explains
        what happens when an item is faulty or you want to return it. The
        operator must complete its delivery, cancellation, refund, warranty,
        and support policies before public launch. This draft does not invent
        those rules.
      </p>
      <h2>6. Responsible use and order access</h2>
      <p>
        Keep order references and private tracking tokens secure. Do not disrupt
        the website, attempt unauthorised access, misuse customer information,
        or impersonate DoorKart.
      </p>
      <h2>7. Privacy</h2>
      <p>
        The <a href="/privacy-policy">Privacy Policy</a> describes local
        storage, checkout submission, and tracking. Please review it before
        ordering.
      </p>
      <h2>8. Business details</h2>
      <p>
        The business’s legal identity, registered address, support contact, and
        applicable dispute-resolution terms are pending business review.
        Complete these details and approve the policies before accepting public
        orders.
      </p>
    </Legal>
  );
}
