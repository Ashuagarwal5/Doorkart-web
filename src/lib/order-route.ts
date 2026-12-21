import "server-only";

/** Order numbers look like DK-20261221-1001 (older ones start with BN-). */
export const validOrderNumber = (value: string) => /^(DK|BN)-\d{8}-\d{4,}$/.test(value);
export const validId = (value: string) => /^[A-Za-z0-9_-]{1,100}$/.test(value);
export const validUuid = (value: unknown): value is string =>
  typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

/** Return items: order lines and whole-unit quantities only, never amounts (the server prices them). */
export function returnItems(value: unknown): { orderItemId: string; quantity: number }[] | null {
  if (!Array.isArray(value) || value.length < 1 || value.length > 100) return null;
  const items = value.map((raw) => {
    const item = (raw || {}) as Record<string, unknown>;
    return { orderItemId: typeof item.orderItemId === "string" ? item.orderItemId : "", quantity: typeof item.quantity === "number" ? Math.floor(item.quantity) : 0 };
  });
  return items.every((i) => validId(i.orderItemId) && i.quantity >= 1 && i.quantity <= 10000) ? items : null;
}
