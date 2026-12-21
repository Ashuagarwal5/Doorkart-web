import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { readSessionToken } from "@/lib/session";

/**
 * Server-side gate for signed-in pages: without a session cookie the visitor goes to sign-in and comes back.
 * Reads cookies, so it must sit inside <Suspense>. The backend still checks the token on every call.
 */
export async function RequireSession({ next, children }: { next: string; children: ReactNode }) {
  if (!(await readSessionToken())) redirect(`/signin?next=${encodeURIComponent(next)}`);
  return <>{children}</>;
}
