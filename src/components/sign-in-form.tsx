"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, Mail } from "lucide-react";
import { ApiError, api, setSignedIn } from "./session";
import { safeNext } from "@/lib/next-path";
import type { AccountProfile } from "@/lib/account-types";

type GoogleId = {
  initialize: (options: { client_id: string; callback: (response: { credential?: string }) => void; ux_mode?: string }) => void;
  renderButton: (element: HTMLElement, options: Record<string, unknown>) => void;
};
declare global {
  interface Window {
    google?: { accounts?: { id?: GoogleId } };
  }
}

const input =
  "h-12 w-full rounded-full border border-border bg-surface-soft px-5 text-base text-text outline-none placeholder:text-text-muted focus:border-blue focus:bg-white";

export function SignInForm({
  emailEnabled,
  googleClientId,
  resendSeconds,
  unavailable,
}: {
  emailEnabled: boolean;
  googleClientId: string | null;
  resendSeconds: number;
  unavailable: boolean;
}) {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [wait, setWait] = useState(0);
  const googleBox = useRef<HTMLDivElement>(null);

  // Resend countdown.
  useEffect(() => {
    if (wait <= 0) return;
    const timer = window.setTimeout(() => setWait((n) => n - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [wait]);

  const done = (account: AccountProfile) => {
    setSignedIn(account);
    router.replace(next);
    router.refresh();
  };

  // Google Identity Services button (only when the shop has Google sign-in switched on).
  useEffect(() => {
    if (!googleClientId || step !== "email") return;
    const render = () => {
      const id = window.google?.accounts?.id;
      if (!id || !googleBox.current) return;
      id.initialize({
        client_id: googleClientId,
        callback: async ({ credential }) => {
          if (!credential) return;
          setBusy(true);
          setError("");
          try {
            const { account } = await api<{ account: AccountProfile }>("/api/auth/google", "POST", { idToken: credential });
            done(account);
          } catch (e) {
            setError(e instanceof Error ? e.message : "Google sign-in did not complete.");
            setBusy(false);
          }
        },
      });
      id.renderButton(googleBox.current, { theme: "outline", size: "large", shape: "pill", text: "continue_with", width: 320 });
    };
    if (window.google?.accounts?.id) return render();
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onload = render;
    document.head.appendChild(script);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [googleClientId, step]);

  async function requestCode(e?: FormEvent) {
    e?.preventDefault();
    const value = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      setError("Enter a valid email address.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const result = await api<{ resendInSeconds?: number }>("/api/auth/otp/request", "POST", { email: value });
      setStep("code");
      setCode("");
      setWait(result.resendInSeconds ?? resendSeconds);
    } catch (err) {
      setError(err instanceof Error ? err.message : "We couldn’t send the code.");
      if (err instanceof ApiError && err.details && typeof err.details === "object" && "retryAfterSeconds" in err.details) {
        setWait(Number((err.details as { retryAfterSeconds: number }).retryAfterSeconds) || 0);
      }
    } finally {
      setBusy(false);
    }
  }

  async function verify(e: FormEvent) {
    e.preventDefault();
    if (!/^\d{6}$/.test(code)) {
      setError("Enter the 6-digit code from the email.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const { account } = await api<{ account: AccountProfile }>("/api/auth/otp/verify", "POST", { email: email.trim(), code });
      done(account);
    } catch (err) {
      const left =
        err instanceof ApiError && err.details && typeof err.details === "object" && "attemptsLeft" in err.details
          ? Number((err.details as { attemptsLeft: number }).attemptsLeft)
          : null;
      setError(`${err instanceof Error ? err.message : "That code didn’t work."}${left !== null ? ` ${left} ${left === 1 ? "try" : "tries"} left.` : ""}`);
      setBusy(false);
    }
  }

  if (unavailable)
    return (
      <p role="alert" className="rounded-[12px] bg-[#fff3ef] p-4 text-sm text-[#8f2f21]">
        Sign-in is unavailable right now. Please try again in a few minutes.
      </p>
    );

  return (
    <div className="mx-auto w-full max-w-sm">
      {step === "email" ? (
        <>
          <h2 className="font-heading text-2xl font-extrabold text-navy">Welcome</h2>
          <p className="mt-1 text-[15px] text-text-muted">Sign in or create an account with your email.</p>
          {emailEnabled ? (
            <form className="mt-6 grid gap-3" onSubmit={requestCode} noValidate>
              <label className="grid gap-1.5 text-sm font-semibold text-navy">
                Email address
                <input
                  className={input}
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  autoFocus
                />
              </label>
              <button type="submit" disabled={busy} className="mt-1 inline-flex h-12 items-center justify-center gap-2 rounded-full bg-blue text-[15px] font-semibold text-white enabled:hover:bg-blue-hover">
                <Mail size={17} aria-hidden="true" /> {busy ? "Sending code…" : "Email me a code"}
              </button>
            </form>
          ) : (
            <p className="mt-6 text-sm text-text-muted">Email sign-in is switched off right now.</p>
          )}
          {googleClientId && (
            <>
              <div className="my-6 flex items-center gap-3 text-xs text-text-muted" aria-hidden="true">
                <span className="h-px flex-1 bg-border" /> or <span className="h-px flex-1 bg-border" />
              </div>
              <div ref={googleBox} className="flex min-h-11 justify-center" />
            </>
          )}
        </>
      ) : (
        <>
          <button type="button" onClick={() => { setStep("email"); setError(""); }} className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-blue hover:underline">
            <ArrowLeft size={15} /> Use a different email
          </button>
          <h2 className="font-heading text-2xl font-extrabold text-navy">Check your email</h2>
          <p className="mt-1 text-[15px] text-text-muted">
            We sent a 6-digit code to <strong className="text-navy">{email.trim()}</strong>. It works once and expires soon.
          </p>
          <form className="mt-6 grid gap-3" onSubmit={verify} noValidate>
            <label className="grid gap-1.5 text-sm font-semibold text-navy">
              6-digit code
              <input
                className={`${input} text-center font-heading text-2xl tracking-[0.5em]`}
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                aria-describedby="code-help"
                autoFocus
              />
            </label>
            <p id="code-help" className="text-xs text-text-muted">
              Never share this code. DoorKart staff will never ask for it.
            </p>
            <button type="submit" disabled={busy || code.length !== 6} className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-blue text-[15px] font-semibold text-white enabled:hover:bg-blue-hover disabled:bg-blue-tint disabled:text-blue disabled:opacity-100">
              {busy ? "Checking…" : "Sign in"} <ArrowRight size={17} aria-hidden="true" />
            </button>
          </form>
          <button type="button" disabled={wait > 0 || busy} onClick={() => requestCode()} className="mt-4 text-sm font-semibold text-blue enabled:hover:underline disabled:text-text-muted disabled:opacity-100">
            {wait > 0 ? `Send a new code in ${wait}s` : "Send a new code"}
          </button>
        </>
      )}
      {error && (
        <p role="alert" className="mt-4 rounded-[12px] bg-[#fff3ef] px-4 py-3 text-sm text-[#8f2f21]">
          {error}
        </p>
      )}
      <p className="mt-8 text-xs leading-[1.6] text-text-muted">
        By continuing you agree to our{" "}
        <Link href="/terms-and-conditions" className="underline">
          Terms
        </Link>{" "}
        and{" "}
        <Link href="/privacy-policy" className="underline">
          Privacy Policy
        </Link>
        .
      </p>
    </div>
  );
}
