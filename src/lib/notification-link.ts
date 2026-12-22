/** Where a notification leads on this website. Unknown screens fall back to the notifications page. */
export function notificationHref(screen: string | null, params: Record<string, unknown> | null): string {
  const value = (key: string) => {
    const v = params?.[key];
    return typeof v === "string" && /^[A-Za-z0-9_-]{1,100}$/.test(v) ? v : null;
  };
  switch (screen) {
    case "ORDER_DETAIL": {
      const order = value("orderNumber");
      return order ? `/account/orders/${order}` : "/account/orders";
    }
    case "PRODUCT": {
      const product = value("productId");
      return product ? `/products/${product}` : "/shop";
    }
    case "MY_REVIEWS":
      return "/account/reviews";
    case "ORDERS":
      return "/account/orders";
    case "HOME":
      return "/";
    default:
      return "/account/notifications";
  }
}
