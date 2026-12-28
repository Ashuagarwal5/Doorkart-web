"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowLeft, Minus, Plus } from "lucide-react";
import { api } from "./session";
import { loadUnoptimized, money } from "@/lib/format";
import { RETURN_REASONS, formatDay } from "@/lib/order-status";
import type { ReturnCase, ReturnQuote, ReturnReason, ReturnsView } from "@/lib/account-types";

const KEY = "doorkart.web.return-request.v1";

// One retry key per attempted request: sending the same request again returns the same return case.
function requestIdFor(fingerprint: string) {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) || "null");
    if (saved?.fingerprint === fingerprint && typeof saved.id === "string") return saved.id as string;
  } catch {}
  const id = crypto.randomUUID();
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ id, fingerprint }));
  } catch {}
  return id;
}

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

  const back = (
    <Link href={`/account/orders/${orderNumber}`} className="tap relative inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-blue hover:underline">
      <ArrowLeft size={15} /> Back to order {orderNumber}
    </Link>
  );
  if (!view.eligibility.canRequest)
    return (
      <div className="grid gap-4">
        {back}
        <h1 className="display text-[clamp(1.75rem,3vw,2.25rem)] font-extrabold text-navy">Request a return</h1>
        <p className="rounded-[14px] bg-surface-soft p-5 text-[15px] text-text">
          {(view.eligibility.message || "A return can’t be requested for this order.").replace("in the app", "online").replace("from the app", "online")}
        </p>
      </div>
    );

  const returnable = view.eligibility.items.filter((i) => i.returnableQuantity > 0);
  const notReturnable = view.eligibility.items.filter((i) => i.returnableQuantity === 0);
  const q = quote.key === itemsKey ? quote : null;
  const detailsOk = reason !== "OTHER" ? details.trim().length === 0 || details.trim().length >= 5 : details.trim().length >= 5;
  const canSend = items.length > 0 && !!reason && detailsOk && !!q?.data && q.data.refundPaise > 0 && !busy;

  async function send() {
    if (!canSend) return;
    setBusy(true);
    setError("");
    const body = { items, reason, ...(details.trim() ? { details: details.trim() } : {}) };
    try {
      await api<ReturnCase>(`/api/account/orders/${orderNumber}/returns`, "POST", { ...body, clientRequestId: requestIdFor(JSON.stringify(body)) });
      try {
        sessionStorage.removeItem(KEY);
      } catch {}
      router.replace(`/account/orders/${orderNumber}`);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "We couldn’t send the request. Please try again.");
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-5">
      {back}
      <h1 className="display text-[clamp(1.75rem,3vw,2.25rem)] font-extrabold text-navy">Request a return</h1>

      <section className="rounded-[14px] border border-border p-5" aria-labelledby="pick-title">
        <h2 id="pick-title" className="font-heading text-lg font-bold text-navy">
          1. What do you want to return?
        </h2>
        <ul className="mt-3 divide-y divide-border">
          {returnable.map((i) => {
            const n = picked[i.orderItemId] || 0;
            const set = (v: number) => setPicked((p) => ({ ...p, [i.orderItemId]: Math.max(0, Math.min(i.returnableQuantity, v)) }));
            return (
              <li key={i.orderItemId} className="flex items-center gap-3 py-3">
                <input type="checkbox" checked={n > 0} onChange={(e) => set(e.target.checked ? 1 : 0)} aria-label={`Return ${i.productName}`} className="size-5 flex-none" />
                <span className="relative size-14 flex-none overflow-hidden rounded-[10px] bg-surface-soft">
                  {i.productImage && <Image src={i.productImage} alt="" fill sizes="56px" className="object-contain p-1 mix-blend-multiply" unoptimized={loadUnoptimized(i.productImage)} />}
                </span>
                <span className="min-w-0 flex-1 text-sm">
                  <span className="line-clamp-2 font-medium text-navy">{i.productName}</span>
                  <span className="text-text-muted">
                    {i.packLabel ? `${i.packLabel} · ` : ""}
                    {money(i.unitPricePaise)} · up to {i.returnableQuantity}
                    {i.lastDay ? ` · return by ${formatDay(i.lastDay)}` : ""}
                  </span>
                </span>
                {n > 0 && i.returnableQuantity > 1 && (
                  <span className="inline-flex h-9 items-center overflow-hidden rounded-full border border-border">
                    <button type="button" className="grid h-full w-9 place-items-center text-navy" aria-label={`Fewer ${i.productName}`} disabled={n <= 1} onClick={() => set(n - 1)}>
                      <Minus size={14} />
                    </button>
                    <span className="min-w-6 text-center text-sm font-semibold">{n}</span>
                    <button type="button" className="grid h-full w-9 place-items-center text-navy" aria-label={`More ${i.productName}`} disabled={n >= i.returnableQuantity} onClick={() => set(n + 1)}>
                      <Plus size={14} />
                    </button>
                  </span>
                )}
              </li>
            );
          })}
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
        <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Reason">
          {RETURN_REASONS.map((r) => (
            <button
              key={r.value}
              type="button"
              role="radio"
              aria-checked={reason === r.value}
              onClick={() => setReason(r.value)}
              className={`h-10 rounded-full border px-4 text-sm font-medium ${reason === r.value ? "border-blue bg-blue text-white" : "border-border text-navy hover:border-navy"}`}
            >
              {r.label}
            </button>
          ))}
        </div>
        <label className="mt-4 grid gap-1.5 text-sm font-semibold text-navy">
          <span>
            Tell the shop more {reason === "OTHER" ? "" : <span className="font-normal text-text-muted">(optional)</span>}
          </span>
          <textarea
            value={details}
            onChange={(e) => setDetails(e.target.value.slice(0, 500))}
            rows={3}
            className="rounded-[12px] border border-border px-3.5 py-2.5 text-[15px] font-normal text-text outline-none focus:border-blue"
            placeholder="For example: the box was crushed and two pens were broken."
          />
          <span className="text-xs font-normal text-text-muted">{details.length}/500{!detailsOk && " · please write at least 5 characters"}</span>
        </label>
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
    </div>
  );
}
