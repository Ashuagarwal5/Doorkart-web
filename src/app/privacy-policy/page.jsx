import Legal from "../legal";
export const metadata = { title: "Privacy Policy" };
export default function Privacy() {
  return (
    <Legal title="Privacy Policy">
      <p>Draft updated: 16 October 2026.</p>
      <h2>1. About this policy</h2>
      <p>
        This draft describes the DoorKart website implementation. The operator
        must review it against the final business practices and complete contact
        and retention details before public launch.
      </p>
      <h2>2. Your shopping bag</h2>
      <p>
        Product details and quantities are saved in local storage on your device
        so your bag persists between visits. Clearing site data removes the bag.
      </p>
      <h2>3. Checkout information</h2>
      <p>
        When you place an order, your name, mobile number, address, delivery
        area, product IDs, and quantities are sent through the website to the
        existing DoorKart service. Payment is Cash on Delivery; this website
        does not collect bank or card details. The service also receives
        requests for catalogue and delivery-area information.
      </p>
      <h2>4. Pending orders and tracking</h2>
      <p>
        The exact order request, including contact and delivery information, is
        saved in this tab’s session storage before submission. This supports
        safe retries after interruptions. A successful receipt is stored for the
        tab, and the order reference and private tracking token are saved in
        local storage where available. The token is sent in request headers, not
        URLs. Protect your device and keep the token private.
      </p>
      <h2>5. Technical information</h2>
      <p>
        No advertising or analytics integrations have been added. Hosting
        providers may process technical request data, such as IP addresses and
        access times. Their identities and retention practices must be confirmed
        before launch. Local and session storage can be cleared through browser
        settings; this does not delete orders already received by the store.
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
        You can ask us to delete your DoorKart account and the personal data
        linked to it, such as your name, mobile number, and saved addresses. To
        make a request, use the <a href="/contact">contact page</a> and tell us
        the mobile number or sign-in details used on your account. We may need
        to verify that the request comes from you before acting on it.
      </p>
      <p>
        Once verified, we will delete or anonymise your account data. We may
        keep limited records of past orders where needed for legal, tax,
        accounting, fraud-prevention, or dispute-resolution purposes, and only
        for as long as required. The exact timeline for deletion must be
        confirmed by the operator before launch.
      </p>
      <p>
        Data stored only on your device, such as your shopping bag and order
        tracking details, is not held by us and can be removed by clearing site
        data in your browser.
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
