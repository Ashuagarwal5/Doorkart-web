"use client";
// The shopper's PIN code and what the shop charges to deliver there, shared by the header, product page and bag.
// The PIN is remembered on this device only; the answer comes from the backend and is asked once per page load.
import { useEffect, useSyncExternalStore } from "react";
import { api } from "./session";
import type { DeliveryCheck } from "@/lib/account-types";

const KEY = "doorkart.web.pin";
export const validPin = (value: string) => /^[1-9]\d{5}$/.test(value);

type State = { pin: string; status: "idle" | "checking" | "done" | "error"; check: DeliveryCheck | null };
const initial: State = { pin: "", status: "idle", check: null };
let state: State = initial;
let loaded = false;
const listeners = new Set<() => void>();
const set = (next: State) => {
  state = next;
  listeners.forEach((listener) => listener());
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export async function checkPin(pin: string) {
  set({ pin, status: "checking", check: null });
  try {
    const check = await api<DeliveryCheck>("/api/delivery/check", "POST", { pincode: pin });
    if (state.pin === pin) set({ pin, status: "done", check });
  } catch {
    if (state.pin === pin) set({ pin, status: "error", check: null });
  }
}

export function choosePin(pin: string) {
  if (!validPin(pin)) return;
  try {
    localStorage.setItem(KEY, pin);
  } catch {}
  void checkPin(pin);
}

export function useDelivery() {
  const value = useSyncExternalStore(subscribe, () => state, () => initial);
  useEffect(() => {
    if (loaded) return;
    loaded = true;
    try {
      const pin = localStorage.getItem(KEY) || "";
      if (validPin(pin)) void checkPin(pin);
    } catch {}
  }, []);
  return value;
}
