"use client";
// "Your delivery code" on the order page, while the order is out for delivery. Render it only then, so that leaving
// that state (or the page) also forgets the code: it lives in this component's memory and nowhere else.
import { useEffect, useEffectEvent, useState } from "react";
import Link from "next/link";
import { CircleCheck, KeyRound } from "lucide-react";
import { ApiError, api } from "./session";
import { CODE_REFRESH_MS, codeCardView, codeTime, groupedCode, parseDeliveryCode, spokenCode, type CodeProblem, type DeliveryCode } from "@/lib/delivery-code";
import { buttonBlue, buttonSmall } from "@/lib/ui";

/** A request that hangs (no signal at the door) is given up before the next one is due. */
const GIVE_UP_MS = 12_000;

/** Asks on opening, every 15 seconds while the tab is visible, and at once when it becomes visible again. */
function useDeliveryCode(orderNumber: string, onOver: () => void) {
  const [answer, setAnswer] = useState<DeliveryCode | null>(null);
  const [problem, setProblem] = useState<CodeProblem>("none");
  const [retrying, setRetrying] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const arrived = useEffectEvent((next: DeliveryCode) => {
    setAnswer(next);
    setProblem("none");
    setRetrying(false);
    // Delivered, or came back: the order itself has changed.
    if (next.state === "NOT_NEEDED" && answer?.state !== "NOT_NEEDED") onOver();
  });
  const failed = useEffectEvent((signedOut: boolean) => {
    if (signedOut) setAnswer(null);
    setProblem(signedOut ? "signedOut" : "failed");
    setRetrying(false);
  });

  useEffect(() => {
    let stopped = false;
    let request: AbortController | null = null;
    const ask = async () => {
      if (stopped || request || document.visibilityState !== "visible") return;
      const current = new AbortController();
      request = current;
      const giveUp = window.setTimeout(() => current.abort(), GIVE_UP_MS);
      try {
        const next = parseDeliveryCode(await api(`/api/account/orders/${orderNumber}/delivery-code`, "GET", undefined, current.signal));
        if (stopped) return;
        if (next) arrived(next);
        else failed(false);
      } catch (error) {
        if (stopped) return;
        const signedOut = error instanceof ApiError && error.status === 401;
        if (signedOut) stopped = true;
        failed(signedOut);
      } finally {
        window.clearTimeout(giveUp);
        request = null;
      }
    };
    const onVisible = () => void ask();
    void ask();
    const timer = window.setInterval(onVisible, CODE_REFRESH_MS);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      request?.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [orderNumber, attempt]);

  const retry = () => {
    setRetrying(true);
    setAttempt((n) => n + 1);
  };
  return { answer, problem, retrying, retry };
}

export function DeliveryCodeCard({ orderNumber, onOver }: { orderNumber: string; onOver: () => void }) {
  const { answer, problem, retrying, retry } = useDeliveryCode(orderNumber, onOver);
  const view = codeCardView(answer, problem);
  if (view === "hidden") return null;
  return (
    <section className="rounded-[14px] border-2 border-blue bg-white p-5 max-[400px]:p-4" aria-labelledby="delivery-code-title">
      <h2 id="delivery-code-title" className="flex items-center gap-2 font-heading text-lg font-bold text-navy">
        <KeyRound size={18} className="flex-none text-blue" aria-hidden="true" /> Your delivery code
      </h2>

      {view === "loading" && <div className="mt-3 h-12 animate-pulse rounded-[12px] bg-surface-soft" role="status" aria-label="Loading your delivery code" />}

      {view === "waiting" && (
        <>
          <p className="mt-2 text-navy">Your 6-digit code appears here when the delivery person is at your door.</p>
          <p className="mt-1 text-sm text-text-muted">This page updates by itself. The code is also emailed to you.</p>
        </>
      )}

      {/* Always on the page, so a screen reader announces the code when it arrives. */}
      <div aria-live="polite">
        {answer?.state === "READY" && (
          <p className="mt-3 rounded-[12px] bg-blue-tint px-3 py-4 text-center" translate="no">
            <span className="font-heading text-[clamp(2.25rem,12vw,3rem)] leading-none font-extrabold tracking-[0.08em] whitespace-nowrap text-navy tabular-nums" aria-hidden="true">
              {groupedCode(answer.code)}
            </span>
            <span className="sr-only">Your delivery code is {spokenCode(answer.code)}</span>
          </p>
        )}
        {view === "verified" && (
          <p className="mt-2 flex items-start gap-2 text-navy">
            <CircleCheck size={20} className="mt-0.5 flex-none text-icon-mint" aria-hidden="true" /> Delivery confirmed. You do not need a code any more.
          </p>
        )}
      </div>

      {answer?.state === "READY" && (
        <>
          <p className="mt-3 text-sm text-text-muted">Works until {codeTime(answer.expiresAt)}.</p>
          <p className="mt-1 font-semibold text-navy">Read it to the delivery person only when your order is in front of you.</p>
          <p className="mt-1 text-sm text-text-muted">Never give this code to anyone on the phone. If nobody is at your door, do not share it and call the shop.</p>
        </>
      )}

      {view === "signedOut" && (
        <>
          <p role="alert" className="mt-2 text-navy">Your session has ended. Sign in again to see your code.</p>
          <Link href={`/signin?next=${encodeURIComponent(`/account/orders/${orderNumber}`)}`} className={`${buttonBlue} mt-3`}>
            Sign in
          </Link>
        </>
      )}

      {problem === "failed" && (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-3">
          <p role="status" className="text-sm text-[#8f2f21]">
            {view === "failed" ? "Could not load your code." : "Could not refresh."}
          </p>
          <button type="button" className={buttonSmall} disabled={retrying} onClick={retry}>
            {retrying ? "Trying…" : "Try again"}
          </button>
        </div>
      )}
    </section>
  );
}
