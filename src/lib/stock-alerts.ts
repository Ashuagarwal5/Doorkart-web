/** GET /account/stock-alerts: sold-out products the customer waits for (ids only, newest first). */
export interface AccountStockAlerts {
  /** False while the shop has back-in-stock messages switched off. */
  enabled: boolean;
  /** Whether an email comes too, besides the message in the account's notifications. */
  byEmail: boolean;
  /** A request ends after this many days. */
  days: number;
  limit: number;
  productIds: string[];
}

/** Signing in should not take longer; after this a remembered "Notify me" is forgotten. */
const ASK_MINUTES = 30;

/** What is remembered while the customer signs in: the product they wanted to be told about. */
export const rememberAsk = (productId: string, now = Date.now()) => JSON.stringify({ productId, at: now });

/** Whether `raw` is a fresh "Notify me" for this product, tapped before signing in. */
export function isPendingAsk(raw: string | null, productId: string, now = Date.now()): boolean {
  try {
    const ask = JSON.parse(raw || "null") as { productId?: unknown; at?: unknown } | null;
    return ask?.productId === productId && typeof ask.at === "number" && ask.at <= now && now - ask.at < ASK_MINUTES * 60000;
  } catch {
    return false;
  }
}

/** Said after asking. Names only the ways the customer will really be told. */
export const askedMessage = (name: string, byEmail: boolean) =>
  byEmail ? `We’ll email you when ${name} is back.` : `We’ll leave a message in your notifications when ${name} is back.`;
