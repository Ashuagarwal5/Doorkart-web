// Guest orders placed before sign-in was required, kept on this device for the tracking page.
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
