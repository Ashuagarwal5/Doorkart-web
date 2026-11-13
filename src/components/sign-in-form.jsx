"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Eye, EyeOff, Lock, UserRound } from "lucide-react";
import { signIn } from "@/lib/auth-client";
import { pillPrimary } from "@/lib/ui";

const field = "mb-2 block text-sm font-semibold text-navy";
const fieldBox =
  "flex items-center gap-2.5 rounded-xl border border-navy/20 bg-white px-4 transition duration-200 focus-within:border-blue focus-within:outline-2 focus-within:outline-blue/30 [&>svg]:flex-none [&>svg]:text-muted";
const fieldInput = "h-12 min-w-0 flex-1 bg-transparent text-base outline-none";

export function SignInForm() {
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      await signIn({
        identifier: String(data.get("identifier") || "").trim(),
        password: String(data.get("password") || ""),
        remember: data.get("remember") === "on",
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "We couldn’t sign you in. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="grid gap-[18px]" onSubmit={submit} noValidate>
      <label>
        <span className={field}>Email or mobile number</span>
        <div className={fieldBox}>
          <UserRound size={18} aria-hidden="true" />
          <input
            className={fieldInput}
            name="identifier"
            autoComplete="username"
            required
            maxLength={120}
            placeholder="you@example.com"
          />
        </div>
      </label>
      <label>
        <span className={field}>Password</span>
        <div className={fieldBox}>
          <Lock size={18} aria-hidden="true" />
          <input
            className={fieldInput}
            name="password"
            type={show ? "text" : "password"}
            autoComplete="current-password"
            required
            maxLength={128}
            placeholder="Enter your password"
          />
          <button
            className="grid size-9 place-items-center rounded-full hover:bg-soft"
            type="button"
            onClick={() => setShow(!show)}
            aria-label={show ? "Hide password" : "Show password"}
          >
            {show ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
      </label>
      <label className="flex items-center gap-2.5 text-[15px] text-sub">
        <input className="size-[18px] accent-navy" type="checkbox" name="remember" /> Keep me
        signed in on this device
      </label>
      {error && (
        <p className="rounded-xl bg-[#fff3ef] px-4 py-3 text-[15px] text-[#8f2f21]" role="alert">
          {error}
        </p>
      )}
      <button className={`${pillPrimary} w-full disabled:opacity-60`} type="submit" disabled={busy}>
        {busy ? "Signing in…" : "Sign in"} <ArrowRight size={18} />
      </button>
      <p className="text-center text-[15px] text-sub [&_a]:font-bold [&_a]:text-blue">
        Just browsing? <Link href="/shop" className="underline underline-offset-4">Continue shopping</Link> or{" "}
        <Link href="/checkout" className="underline underline-offset-4">check out as a guest</Link>.
      </p>
    </form>
  );
}
