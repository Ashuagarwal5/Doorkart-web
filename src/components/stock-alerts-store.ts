"use client";
// "Tell me when it's back": which sold-out products the signed-in customer waits for. Read once per account, the
// first time a sold-out product is on screen, and shared by every button on the page.
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { ApiError, api, useSession } from "./session";
import { useShopInfo } from "./shop-info";
import { useCart } from "./store-provider";
import { askedMessage, isPendingAsk, rememberAsk, type AccountStockAlerts } from "@/lib/stock-alerts";
import type { Product } from "@/lib/types";

const ASK_KEY = "doorkart.web.notify.v1";

type State = { owner: string | null; list: AccountStockAlerts | null };
const empty: State = { owner: null, list: null };
let state: State = empty;
const listeners = new Set<() => void>();
const set = (next: State) => {
  state = next;
  listeners.forEach((listener) => listener());
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** Reads the list for this account. A failure only means the buttons start as "not asked yet". */
async function load(owner: string) {
  if (state.owner === owner) return;
  set({ owner, list: null });
  try {
    const res = await fetch("/api/account/stock-alerts", { cache: "no-store" });
    // Not if the customer already changed something, or someone else signed in, meanwhile.
    if (res.ok && state.owner === owner && !state.list) set({ owner, list: await res.json() });
    else if (!res.ok && state.owner === owner && !state.list) state = empty;
  } catch {
    if (state.owner === owner && !state.list) state = empty;
  }
}

/** Asks (PUT) or stops waiting (DELETE) for one product, for every button on the page. */
export async function changeStockAlert(owner: string, productId: string, method: "PUT" | "DELETE") {
  const list = await api<AccountStockAlerts>(`/api/account/stock-alerts/${productId}`, method, method === "PUT" ? {} : undefined);
  set({ owner, list });
  return list;
}

/** One sold-out product's button. `available` is false when the shop can't send these messages (then WhatsApp is offered). */
export function useStockAlert(product: Product) {
  const router = useRouter();
  const shop = useShopInfo();
  const { say } = useCart();
  const { account, status } = useSession();
  const { owner, list } = useSyncExternalStore(subscribe, () => state, () => empty);
  const [busy, setBusy] = useState(false);
  const accountId = account?.id ?? null;
  const mine = accountId && owner === accountId ? list : null;
  const waiting = mine?.productIds.includes(product.id) ?? false;
  const { id, name } = product;

  const change = useCallback(
    async (method: "PUT" | "DELETE") => {
      if (!accountId) return;
      setBusy(true);
      try {
        const next = await changeStockAlert(accountId, id, method);
        say(method === "PUT" ? askedMessage(name, next.byEmail) : `You won’t get a message about ${name}.`);
      } catch (error) {
        say(error instanceof Error ? error.message : "Something went wrong. Please try again.");
        // Switched off since the page was made: offer WhatsApp instead.
        if (error instanceof ApiError && error.code === "STOCK_ALERTS_OFF" && state.list) set({ owner: accountId, list: { ...state.list, enabled: false } });
      } finally {
        setBusy(false);
      }
    },
    [accountId, id, name, say],
  );

  useEffect(() => {
    if (!accountId || !shop.stockAlerts) return;
    void load(accountId);
    // Back from signing in: finish what was asked before it.
    try {
      if (!isPendingAsk(sessionStorage.getItem(ASK_KEY), id)) return;
      sessionStorage.removeItem(ASK_KEY);
    } catch {
      return;
    }
    queueMicrotask(() => void change("PUT"));
  }, [accountId, shop.stockAlerts, id, change]);

  const toggle = () => {
    if (accountId) return void change(waiting ? "DELETE" : "PUT");
    try {
      sessionStorage.setItem(ASK_KEY, rememberAsk(id));
    } catch {
      // Without storage they tap once more after signing in.
    }
    router.push(`/signin?next=${encodeURIComponent(`/products/${product.slug}`)}`);
  };

  return { available: shop.stockAlerts && mine?.enabled !== false, waiting, busy: busy || status === "loading", list: mine, toggle };
}
