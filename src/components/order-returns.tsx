"use client";
// Returns and replacements on the order page: how to ask for one, and where each one stands.
import { useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { RotateCcw, Undo2 } from "lucide-react";
import { api } from "./session";
import { money } from "@/lib/format";
import { buttonBlue, buttonSmall } from "@/lib/ui";
import {
  describeReplacement,
  faultLabel,
  formatDate,
  formatDay,
  goodsLabel,
  onlineWords,
  reasonLabel,
  returnBlockedMessage,
  returnLabel,
  type Tone,
} from "@/lib/order-status";
import type { ReplacementCase, ReplacementsView, ReturnCase, ReturnsView } from "@/lib/account-types";

/** What the order page loaded. `replacements` is null on a backend from before them. */
export type Aftercare = { returns: ReturnsView | "failed"; replacements: ReplacementsView | "failed" | null };

const TONE_CLASS: Record<Tone, string> = {
  waiting: "bg-orange-tint text-orange-text",
  moving: "bg-blue-tint text-blue",
  done: "bg-tint-mint text-icon-mint",
  stopped: "bg-surface-soft text-text-muted",
  problem: "bg-[#fff3ef] text-[#8f2f21]",
};

export function OrderReturns({ data, orderNumber, delivered, onChange }: { data: Aftercare; orderNumber: string; delivered: boolean; onChange: () => void }) {
  const returns = data.returns === "failed" ? null : data.returns;
  const replacements = data.replacements === "failed" ? null : data.replacements;
  // Before the delivery there is nothing to return or replace, so nothing is missing either.
  const failed = delivered && (data.returns === "failed" || data.replacements === "failed");
  if (!returns && !replacements && !failed) return null;

  const canReplace = replacements?.eligibility.canRequest === true;
  const canReturn = returns?.eligibility.canRequest === true;
  const blocked = returns && returnBlockedMessage(returns, canReplace);
  const limit = replacements?.eligibility.blockedReason === "LIMIT_REACHED" ? replacements.eligibility.message : null;
  const cases = [
    ...(returns?.cases ?? []).map((c) => ({ createdAt: c.createdAt, card: <ReturnCaseCard key={c.id} item={c} orderNumber={orderNumber} onChange={onChange} /> })),
    ...(replacements?.cases ?? []).map((c) => ({ createdAt: c.createdAt, card: <ReplacementCard key={c.id} item={c} orderNumber={orderNumber} onChange={onChange} /> })),
  ].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <section className="rounded-[14px] border border-border bg-white p-5 text-sm" aria-labelledby="returns-title">
      <h2 id="returns-title" className="flex items-center gap-2 font-heading text-lg font-bold text-navy">
        <RotateCcw size={18} className="flex-none text-blue" aria-hidden="true" /> {canReplace || replacements?.cases.length ? "Returns and replacements" : "Returns"}
      </h2>
      {failed && (
        <p role="alert" className="mt-2 rounded-[12px] bg-[#fff3ef] p-3 text-[#8f2f21]">
          We couldn’t check {!returns && !replacements ? "returns and replacements" : returns ? "replacements" : "returns"} for this order.{" "}
          <button type="button" onClick={onChange} className="tap relative font-semibold underline">
            Try again
          </button>
        </p>
      )}
      {canReplace && (
        <>
          <p className="mt-2 text-text-muted">Something broken, wrong or missing? The shop can send you a good one.</p>
          <Link href={`/account/orders/${orderNumber}/replace`} className={`${buttonBlue} mt-3`}>
            Replace a faulty item
          </Link>
        </>
      )}
      {canReturn && (
        <>
          <p className={`text-text-muted ${canReplace ? "mt-4" : "mt-2"}`}>
            {canReplace ? "You can ask for a return" : "Something not right? You can ask for a return"}
            {returns.eligibility.lastDay ? ` until ${formatDay(returns.eligibility.lastDay)}` : ""}.
          </p>
          <Link href={`/account/orders/${orderNumber}/return`} className={canReplace ? `${buttonSmall} mt-3 min-h-11 px-6` : `${buttonBlue} mt-3`}>
            Request a return
          </Link>
        </>
      )}
      {limit && <p className="mt-2 text-text-muted">{onlineWords(limit)}</p>}
      {blocked && <p className="mt-2 text-text-muted">{blocked}</p>}
      {cases.length > 0 && <ul className="mt-4 grid gap-3">{cases.map((c) => c.card)}</ul>}
    </section>
  );
}

/**
 * Something that needs a yes first. The same request id is sent until the shop has answered, so trying again after a
 * lost answer never does it twice. Give it a `key` with the amount when that is part of the question.
 */
function AskFirst({ label, icon, question, yes, no, busyLabel, primary = false, run, onDone }: { label: string; icon?: ReactNode; question: string; yes: string; no: string; busyLabel: string; primary?: boolean; run: (requestId: string) => Promise<unknown>; onDone: () => void }) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const requestId = useRef("");

  async function confirm() {
    requestId.current ||= crypto.randomUUID();
    setBusy(true);
    setError("");
    try {
      await run(requestId.current);
      requestId.current = "";
      setAsking(false);
      onDone();
    } catch (e) {
      setError(onlineWords(e instanceof Error ? e.message : "Something went wrong. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  if (!asking)
    return (
      <button type="button" onClick={() => setAsking(true)} className={primary ? `${buttonBlue} mt-3` : "tap relative mt-3 flex w-fit items-center gap-1.5 font-semibold text-blue hover:underline"}>
        {icon} {label}
      </button>
    );
  return (
    <div role="group" aria-label={label} className="mt-3 rounded-[12px] bg-surface-soft p-3.5">
      <p className="text-navy">{question}</p>
      {error && (
        <p role="alert" className="mt-2 text-[#8f2f21]">
          {error}
        </p>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" autoFocus disabled={busy} onClick={confirm} className={primary ? buttonBlue : "inline-flex min-h-11 items-center rounded-full bg-[#8f2f21] px-5 font-semibold text-white"}>
          {busy ? busyLabel : yes}
        </button>
        <button type="button" disabled={busy} onClick={() => setAsking(false)} className={`${buttonSmall} min-h-11 px-5`}>
          {no}
        </button>
      </div>
    </div>
  );
}

const CaseItems = ({ items }: { items: ReplacementCase["items"] }) => (
  <ul className="mt-2 text-text">
    {items.map((i) => (
      <li key={i.orderItemId}>
        {i.quantity} × {i.productName}
        {i.packLabel ? ` (${i.packLabel})` : ""}
      </li>
    ))}
  </ul>
);

function ReplacementCard({ item: c, orderNumber, onChange }: { item: ReplacementCase; orderNumber: string; onChange: () => void }) {
  const { label, tone, text } = describeReplacement(c);
  const base = `/api/account/orders/${orderNumber}/replacements/${c.id}`;
  const offer = c.refundOffer?.amountPaise;
  return (
    <li className="rounded-[12px] border border-border p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong className="text-navy">Replacement {c.reference}</strong>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONE_CLASS[tone]}`}>{label}</span>
      </div>
      <p className="mt-1 text-text-muted">{[c.requestedBy === "SHOP" && "Opened by the shop", faultLabel(c.reason), formatDate(c.createdAt)].filter(Boolean).join(" · ")}</p>
      <CaseItems items={c.items} />
      <p className="mt-2 text-text">{text}</p>
      {c.order && (
        <Link href={`/account/orders/${c.order.orderNumber}`} className="tap relative mt-2 inline-flex font-semibold text-blue hover:underline">
          {c.stage === "ON_THE_WAY" ? "Track your replacement" : "See the replacement order"}
        </Link>
      )}
      {offer !== undefined && (
        <div className="mt-3 border-t border-border pt-3">
          <p className="text-text">
            <strong className="text-navy">The shop offers you a refund of {money(offer)} instead.</strong> You do not have to take it. If you do nothing, the shop goes on with the replacement.
          </p>
          <AskFirst
            key={offer}
            primary
            label={`Accept refund of ${money(offer)}`}
            question={`Take ${money(offer)} back instead of a replacement? The replacement is then cancelled. The shop still collects the faulty item, if it is with you, and checks it before paying you.`}
            yes="Yes, refund"
            no="Not now"
            busyLabel="Accepting…"
            run={(requestId) => api(`${base}/accept-refund`, "POST", { requestId, amountPaise: offer })}
            onDone={onChange}
          />
        </div>
      )}
      {c.canWithdraw && (
        <AskFirst
          label="Withdraw request"
          icon={<Undo2 size={14} aria-hidden="true" />}
          question="Withdraw this replacement request? You can send a new one while there is still time."
          yes="Yes, withdraw"
          no="Keep it"
          busyLabel="Withdrawing…"
          run={(requestId) => api(`${base}/withdraw`, "POST", { requestId })}
          onDone={onChange}
        />
      )}
    </li>
  );
}

function ReturnCaseCard({ item: c, orderNumber, onChange }: { item: ReturnCase; orderNumber: string; onChange: () => void }) {
  const amount = c.refundPaidPaise ?? c.approvedAmountPaise ?? c.requestedAmountPaise;
  return (
    <li className="rounded-[12px] border border-border p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong className="text-navy">Return {c.reference}</strong>
        <span className="rounded-full bg-surface-soft px-2.5 py-0.5 text-xs font-semibold text-navy">{returnLabel(c.status)}</span>
      </div>
      <p className="mt-1 text-text-muted">
        {c.requestedBy === "SHOP" ? "Opened by the shop" : reasonLabel(c.reason)} · {formatDate(c.createdAt)}
      </p>
      <CaseItems items={c.items} />
      <p className="mt-2 text-text">
        {c.refundPaidAt ? `Refunded ${money(amount)} on ${formatDate(c.refundPaidAt)}` : c.approvedAmountPaise !== null ? `Refund approved: ${money(c.approvedAmountPaise)}` : `Refund asked: ${money(c.requestedAmountPaise)}`}
        {c.refundTiming && !c.refundPaidAt && <span className="text-text-muted"> · {c.refundTiming === "AT_PICKUP" ? "paid in cash at pickup" : "paid after the shop checks the item"}</span>}
      </p>
      {c.status !== "WITHDRAWN" && c.status !== "REJECTED" && (
        <p className="text-text-muted">
          {goodsLabel(c.goodsStage)}
          {c.pickupDate && ` · ${formatDay(c.pickupDate)}${c.pickupSlot ? `, ${c.pickupSlot}` : ""}`}
        </p>
      )}
      {c.rejectionReason && <p className="mt-1 text-text">Reason: {c.rejectionReason}</p>}
      {c.canWithdraw && (
        <AskFirst
          label="Withdraw request"
          icon={<Undo2 size={14} aria-hidden="true" />}
          question="Withdraw this return request?"
          yes="Yes, withdraw"
          no="Keep it"
          busyLabel="Withdrawing…"
          run={(requestId) => api(`/api/account/orders/${orderNumber}/returns/${c.id}/withdraw`, "POST", { requestId })}
          onDone={onChange}
        />
      )}
    </li>
  );
}
