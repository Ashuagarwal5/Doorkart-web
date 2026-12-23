import Legal from "../legal";
export const metadata = { title: "Privacy Policy", alternates: { canonical: "/privacy-policy" } };
export default function Privacy() {
  return (
    <Legal title="Privacy Policy">
      <p>Draft updated: 21 December 2026.</p>
      <h2>1. About this policy</h2>
      <p>
        This draft describes the DoorKart website implementation. The operator
        must review it against the final business practices and complete contact
        and retention details before public launch.
      </p>
      <h2>2. What is saved on your device</h2>
      <p>
        Your shopping bag, wishlist, recently viewed products, recent searches and the PIN code you enter are
        saved in your browser’s local storage, so they are there when you come back. The website asks the
        DoorKart store service for the current price and stock of those products, and whether we deliver to
        that PIN code. Clearing this site’s data in your browser removes them.
      </p>
      <h2>3. Signing in</h2>
      <p>
        To place an order you sign in with your email address: we email you a 6-digit code, or you can
        continue with Google. Your sign-in is kept in a secure cookie that only this website’s server can
        read, for up to 30 days. Signing out removes it. The same account works in the DoorKart app.
      </p>
      <h2>4. Orders, addresses and returns</h2>
      <p>
        When you place an order, your name, mobile number, delivery address, delivery area and the products
        you chose are sent to the DoorKart store service. Addresses you save, your orders and any return
        requests are kept in your account so you can see them on the website and in the app. While you are
        signed in, your wishlist is also kept in your account; signing out removes it from the device. Payment is Cash
        on Delivery; this website does not collect bank or card details.
      </p>
      <h2>5. Technical information and analytics</h2>
      <p>
        The website counts visits with Umami, an analytics service that does not use cookies or collect
        personal details. The sign-in page loads Google’s sign-in button when Google sign-in is offered.
        Hosting providers may process technical request data, such as IP addresses and access times. Their
        identities and retention practices must be confirmed before launch.
      </p>
      <h2>6. Use, retention, and your requests</h2>
      <p>
        The store uses order information to process and fulfil orders. Before
        accepting public orders, the operator must publish its actual service
        providers, retention schedule, applicable privacy rights, and process
        for privacy requests.
      </p>
      <h2 id="deleteAccount">7. Delete your account</h2>
      <p>
        You can delete your DoorKart account yourself under Your account on this website, or ask us
        through the <a href="/contact">contact page</a>. Deleting it removes your account, saved addresses
        and sign-ins. We may need to verify a request sent to us before acting on it.
      </p>
      <p>
        Once verified, we will delete or anonymise your account data. We may
        keep limited records of past orders where needed for legal, tax,
        accounting, fraud-prevention, or dispute-resolution purposes, and only
        for as long as required. The exact timeline for deletion must be
        confirmed by the operator before launch.
      </p>
      <p>
        Data stored only on your device, such as your shopping bag and a wishlist you made without signing
        in, is not held by us and can be removed by clearing site data in your browser.
      </p>
      <h2>8. Operator and contact</h2>
      <p>
        The legal business name, address, and privacy contact are pending
        confirmation and must be supplied before launch. No contact details have
        been invented for this draft.
      </p>
    </Legal>
  );
}
