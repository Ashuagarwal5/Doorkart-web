"use client";
// Who is signed in, for the browser. The token itself stays in the httpOnly cookie; this only knows the profile,
// read from /api/auth/me once per page load and refreshed after sign-in, sign-out or a profile change.
import { useEffect, useSyncExternalStore } from "react";
import type { AccountProfile, ApiFailure } from "@/lib/account-types";

/** `offline`: we couldn't ask who is signed in, so "no account" is not certain. */
type State = { status: "loading" | "ready"; account: AccountProfile | null; offline?: boolean };
// The page's HTML is always rendered in this state, so hydration must start from it too (see useSession).
const serverState: State = { status: "loading", account: null };
let state: State = serverState;
let started = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((fn) => fn());

export async function refreshSession() {
  try {
    const res = await fetch("/api/auth/me", { cache: "no-store" });
    const data = await res.json();
    state = { status: "ready", account: data?.account ?? null };
  } catch {
    state = { status: "ready", account: null, offline: true };
  }
  emit();
  return state.account;
}

export function setSignedIn(account: AccountProfile | null) {
  state = { status: "ready", account };
  emit();
}

export function useSession() {
  const value = useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => state,
    // A part of the page that hydrates late (streamed content) must still match its HTML, even when the
    // session was already read for the parts that hydrated earlier; React then re-renders it with `state`.
    () => serverState,
  );
  useEffect(() => {
    if (!started) {
      started = true;
      void refreshSession();
    }
  }, []);
  return value;
}

export class ApiError extends Error {
  status: number;
  code: string | null;
  details: unknown;
  constructor(message: string, status: number, code: string | null, details: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

/** JSON request to the website's own API routes. Throws ApiError with the backend's code on failure. */
export async function api<T>(path: string, method = "GET", body?: unknown, signal?: AbortSignal): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method,
      cache: "no-store",
      headers: body === undefined ? {} : { "Content-Type": "application/json" },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      signal: signal || AbortSignal.timeout(30000),
    });
  } catch {
    throw new ApiError("We couldn’t reach DoorKart. Check your connection and try again.", 0, "NETWORK", null);
  }
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {}
  if (!res.ok) {
    const failure = (data || {}) as Partial<ApiFailure>;
    if (res.status === 401) setSignedIn(null);
    throw new ApiError(failure.error || "Something went wrong. Please try again.", res.status, failure.code ?? null, failure.details ?? null);
  }
  return data as T;
}
