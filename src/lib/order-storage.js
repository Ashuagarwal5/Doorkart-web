export const PENDING_KEY = "doorkart.web.pending-order.v1";
const TRACKED_KEY = "doorkart.web.tracked-orders.v1";
export function readTracked() {
  try {
    const value = JSON.parse(localStorage.getItem(TRACKED_KEY) || "[]");
    return Array.isArray(value)
      ? value
          .filter(
            (v) =>
              !!v &&
              typeof v.orderNumber === "string" &&
              typeof v.trackingToken === "string",
          )
          .slice(0, 50)
      : [];
  } catch {
    return [];
  }
}
export function saveOrder(order) {
  // Session receipt remains available even if persistent storage is blocked.
  sessionStorage.setItem("doorkart.web.receipt", JSON.stringify(order));
  try {
    localStorage.setItem(
      TRACKED_KEY,
      JSON.stringify(
        [
          {
            orderNumber: order.orderNumber,
            trackingToken: order.trackingToken,
          },
          ...readTracked().filter((t) => t.orderNumber !== order.orderNumber),
        ].slice(0, 50),
      ),
    );
  } catch {
    /* Receipt still holds the token for this tab. */
  }
}
export function readPending() {
  try {
    const value = JSON.parse(sessionStorage.getItem(PENDING_KEY) || "null");
    return value &&
      typeof value.clientRequestId === "string" &&
      Array.isArray(value.items) &&
      value.customer &&
      value.address
      ? value
      : null;
  } catch {
    return null;
  }
}
