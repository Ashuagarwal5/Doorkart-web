"use client";
// The last searches made in this browser, newest first (this device only; "Clear" forgets them).
import { useSyncExternalStore } from "react";

const KEY = "doorkart.web.searches.v1";
const MAX = 6;
const none: string[] = [];
let cache: string[] | null = null;
const listeners = new Set<() => void>();

const read = () => {
  if (cache) return cache;
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || "[]");
    cache = Array.isArray(list) ? list.filter((s) => typeof s === "string" && s.trim()).slice(0, MAX) : none;
  } catch {
    cache = none;
  }
  return cache;
};
const write = (list: string[]) => {
  cache = list;
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {}
  listeners.forEach((listener) => listener());
};

export function rememberSearch(term: string) {
  const value = term.trim().replace(/\s+/g, " ").slice(0, 60);
  if (value.length < 2) return;
  write([value, ...read().filter((s) => s.toLowerCase() !== value.toLowerCase())].slice(0, MAX));
}
export const clearSearches = () => write([]);

export function useRecentSearches() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    read,
    () => none,
  );
}
