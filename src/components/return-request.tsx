"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BackToOrder, ItemLine, ReasonFields, detailsOk } from "./request-form";
import { api } from "./session";
import { money } from "@/lib/format";
import { RETURN_REASONS, formatDay, onlineWords } from "@/lib/order-status";
import { forgetRequestId, requestIdFor } from "@/lib/request-id";
import type { ReturnCase, ReturnQuote, ReturnReason, ReturnsView } from "@/lib/account-types";

const KEY = "doorkart.web.return-request.v1";

/** Ask for a return: choose items and quantities, a reason, see the refund the shop's rules give, send. */
export function ReturnRequest({ orderNumber }: { orderNumber: string }) {
  const router = useRouter();
  const [view, setView] = useState<ReturnsView | null>(null);
  const [loadError, setLoadError] = useState("");
  const [picked, setPicked] = useState<Record<string, number>>({});
  const [reason, setReason] = useState<ReturnReason | "">("");
  const [details, setDetails] = useState("");
  const [quote, setQuote] = useState<{ key: string; data: ReturnQuote | null; error: string }>({ key: "", data: null, error: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    api<ReturnsView>(`/api/account/orders/${orderNumber}/returns`)
      .then((v) => live && setView(v))
      .catch((e) => live && setLoadError(e instanceof Error ? e.message : "We couldn’t load this order."));
    return () => {
      live = false;
    };
  }, [orderNumber]);

  const items = useMemo(
    () => Object.entries(picked).filter(([, q]) => q > 0).map(([orderItemId, quantity]) => ({ orderItemId, quantity })).sort((a, b) => a.orderItemId.localeCompare(b.orderItemId)),
    [picked],
  );
  const itemsKey = JSON.stringify(items);

  // Ask the backend what this selection would refund (it prices returns; the website never does).
  useEffect(() => {
    if (!items.length) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      api<ReturnQuote>(`/api/account/orders/${orderNumber}/returns/quote`, "POST", { items }, controller.signal)
        .then((data) => setQuote({ key: itemsKey, data, error: "" }))
        .catch((e) => !controller.signal.aborted && setQuote({ key: itemsKey, data: null, error: e instanceof Error ? e.message : "We couldn’t work out the refund." }));
    }, 300);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [items, itemsKey, orderNumber]);

  if (loadError)
    return (
      <p role="alert" className="rounded-[14px] bg-[#fff3ef] p-5 text-sm text-[#8f2f21]">
        {loadError}
      </p>
    );
  if (!view) return <div className="h-72 animate-pulse rounded-[14px] bg-surface-soft" aria-busy="true" />;

  if (!view.eligibility.canRequest)
    return (
      <div className="grid gap-4">
        <BackToOrder orderNumber={orderNumber} />
        <h1 className="display text-[clamp(1.75rem,3vw,2.25rem)] font-extrabold text-navy">Request a return</h1>
        <p className="rounded-[14px] bg-surface-soft p-5 text-[15px] text-text">
          {onlineWords(view.eligibility.message || "A return can’t be requested for this order.")}
        </p>
      </div>
    );

  const returnable = view.eligibility.items.filter((i) => i.returnableQuantity > 0);
  const notReturnable = view.eligibility.items.filter((i) => i.returnableQuantity === 0);
  const q = quote.key === itemsKey ? quote : null;
  const canSend = items.length > 0 && !!reason && detailsOk(reason, details) && !!q?.data && q.data.refundPaise > 0 && !busy;

  async function send() {
    if (!canSend) return;
    setBusy(true);
    setError("");
    const body = { items, reason, ...(details.trim() ? { details: details.trim() } : {}) };
    try {
      await api<ReturnCase>(`/api/account/orders/${orderNumber}/returns`, "POST", { ...body, clientRequestId: requestIdFor(KEY, JSON.stringify(body)) });
      forgetRequestId(KEY);
      router.replace(`/account/orders/${orderNumber}`);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "We couldn’t send the request. Please try again.");
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-5">
      <BackToOrder orderNumber={orderNumber} />
      <h1 className="display text-[clamp(1.75rem,3vw,2.25rem)] font-extrabold text-navy">Request a return</h1>

      <section className="rounded-[14px] border border-border p-5" aria-labelledby="pick-title">
        <h2 id="pick-title" className="font-heading text-lg font-bold text-navy">
          1. What do you want to return?
        </h2>
        <ul className="mt-3 divide-y divide-border">
          {returnable.map((i) => (
            <ItemLine
              key={i.orderItemId}
              verb="Return"
              name={i.productName}
              image={i.productImage}
              note={
                <>
                  {i.packLabel ? `${i.packLabel} · ` : ""}
                  {money(i.unitPricePaise)} · up to {i.returnableQuantity}
                  {i.lastDay ? ` · return by ${formatDay(i.lastDay)}` : ""}
                </>
              }
              max={i.returnableQuantity}
              quantity={picked[i.orderItemId] || 0}
              onQuantity={(n) => setPicked((p) => ({ ...p, [i.orderItemId]: n }))}
            />
          ))}
        </ul>
        {notReturnable.length > 0 && (
          <p className="mt-3 text-xs text-text-muted">
            Not returnable here: {notReturnable.map((i) => i.productName).join(", ")}. Call the shop if something is wrong with these.
          </p>
        )}
      </section>

      <section className="rounded-[14px] border border-border p-5" aria-labelledby="reason-title">
        <h2 id="reason-title" className="font-heading text-lg font-bold text-navy">
          2. Why?
        </h2>
        <ReasonFields options={RETURN_REASONS} reason={reason} onReason={setReason} details={details} onDetails={setDetails} />
      </section>

      <section className="rounded-[14px] border border-border bg-surface-soft p-5 text-sm" aria-labelledby="refund-title" aria-live="polite">
        <h2 id="refund-title" className="font-heading text-lg font-bold text-navy">
          3. Refund
        </h2>
        {!items.length ? (
          <p className="mt-2 text-text-muted">Choose items to see the refund.</p>
        ) : !q ? (
          <p className="mt-2 text-text-muted">Working out the refund…</p>
        ) : q.error ? (
          <p role="alert" className="mt-2 text-[#8f2f21]">{q.error}</p>
        ) : q.data ? (
          <dl className="mt-2 grid gap-1">
            <div className="flex justify-between">
              <dt className="text-text-muted">Items</dt>
              <dd>{money(q.data.itemsPaise)}</dd>
            </div>
            {q.data.deliveryPaise > 0 && (
              <div className="flex justify-between">
                <dt className="text-text-muted">Delivery charge</dt>
                <dd>{money(q.data.deliveryPaise)}</dd>
              </div>
            )}
            <div className="flex justify-between text-base">
              <dt className="font-semibold text-navy">Refund you are asking for</dt>
              <dd className="font-heading font-extrabold text-navy">{money(q.data.refundPaise)}</dd>
            </div>
            {q.data.limitedByPaid && <p className="text-xs text-text-muted">Limited to what was paid for this order.</p>}
            <p className="mt-2 text-xs text-text-muted">The shop reviews every request. The refund is paid in cash once approved, at pickup or after the shop checks the item.</p>
          </dl>
        ) : null}
      </section>

      {error && (
        <p role="alert" className="rounded-[12px] bg-[#fff3ef] p-3 text-sm text-[#8f2f21]">
          {error}
        </p>
      )}
      <button type="button" disabled={!canSend} onClick={send} className="inline-flex h-12 w-full items-center justify-center rounded-full bg-blue text-[15px] font-semibold text-white enabled:hover:bg-blue-hover disabled:bg-surface-soft disabled:text-text-muted disabled:opacity-100 sm:w-auto sm:px-8">
        {busy ? "Sending…" : "Send return request"}
      </button>
      <p className="text-sm text-text-muted">
        How it works:{" "}
        <Link href="/returns-and-replacements" className="font-semibold text-blue hover:underline">
          Returns and replacements
        </Link>
      </p>
    </div>
  );
}
