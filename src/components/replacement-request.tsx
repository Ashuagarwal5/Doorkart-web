"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CircleCheck, MessageCircle, Phone } from "lucide-react";
import { BackToOrder, ItemLine, ReasonFields, detailsOk } from "./request-form";
import { ApiError, api } from "./session";
import { useShopInfo } from "./shop-info";
import { FAULT_REASONS, onlineWords, refundInstead, replaceableNote } from "@/lib/order-status";
import { forgetRequestId, requestIdFor } from "@/lib/request-id";
import { whatsappLink } from "@/lib/shop";
import { buttonBlue, buttonSmall } from "@/lib/ui";
import type { FaultReason, ReplacementCase, ReplacementsView } from "@/lib/account-types";

const KEY = "doorkart.web.replacement-request.v1";
const title = "display text-[clamp(1.75rem,3vw,2.25rem)] font-extrabold text-navy";
const panel = "rounded-[14px] border border-border p-5";
const panelTitle = "font-heading text-lg font-bold text-navy";

function failureText(e: unknown) {
  if (!(e instanceof ApiError)) return "We couldn’t send the request. Please try again.";
  if (e.code === "VALIDATION_ERROR" && Array.isArray(e.details)) {
    const about = e.details.find((d) => d?.field === "details" && typeof d.message === "string");
    if (about) return `Tell the shop more: ${about.message}.`;
  }
  return e.code === "IDEMPOTENCY_CONFLICT" ? "This request could not be sent. Please try again." : onlineWords(e.message);
}

/** Ask for a good item in place of a faulty one. No amounts: a replacement costs nothing. */
export function ReplacementRequest({ orderNumber }: { orderNumber: string }) {
  const [view, setView] = useState<ReplacementsView | null>(null);
  const [loadError, setLoadError] = useState("");
  const [picked, setPicked] = useState<Record<string, number>>({});
  const [reason, setReason] = useState<FaultReason | "">("");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState<ReplacementCase | null>(null);

  useEffect(() => {
    let live = true;
    api<ReplacementsView>(`/api/account/orders/${orderNumber}/replacements`)
      .then((v) => live && setView(v))
      .catch((e) => live && setLoadError(e instanceof ApiError && e.code !== "ROUTE_NOT_FOUND" ? onlineWords(e.message) : "Replacements can’t be requested online right now. Please call the shop if something is wrong."));
    return () => {
      live = false;
    };
  }, [orderNumber]);

  if (sent) return <RequestSent request={sent} orderNumber={orderNumber} />;
  if (!view && !loadError) return <div className="h-72 animate-pulse rounded-[14px] bg-surface-soft" aria-busy="true" aria-label="Loading order" />;
  if (!view || !view.eligibility.canRequest)
    return (
      <div className="grid gap-4">
        <BackToOrder orderNumber={orderNumber} />
        <h1 className={title}>Replace a faulty item</h1>
        <p role={loadError ? "alert" : undefined} className="rounded-[14px] bg-surface-soft p-5 text-[15px] text-text">
          {loadError || onlineWords(view?.eligibility.message || "Nothing in this order can be replaced online. Please call the shop if something is wrong.")}
        </p>
        <MoneyBack by="CALL_SHOP" orderNumber={orderNumber} />
      </div>
    );

  const { items: lines } = view.eligibility;
  const items = lines.filter((i) => picked[i.orderItemId] > 0).map((i) => ({ orderItemId: i.orderItemId, quantity: picked[i.orderItemId] }));
  const ready = items.length > 0 && !!reason && detailsOk(reason, details);

  async function send() {
    if (!ready || busy) return;
    setBusy(true);
    setError("");
    const body = { items, reason, ...(details.trim() ? { details: details.trim() } : {}) };
    try {
      const request = await api<ReplacementCase>(`/api/account/orders/${orderNumber}/replacements`, "POST", { ...body, clientRequestId: requestIdFor(KEY, JSON.stringify(body)) });
      forgetRequestId(KEY);
      setSent(request);
    } catch (e) {
      if (e instanceof ApiError && e.code === "IDEMPOTENCY_CONFLICT") forgetRequestId(KEY);
      setError(failureText(e));
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-5">
      <BackToOrder orderNumber={orderNumber} />
      <div>
        <h1 className={title}>Replace a faulty item</h1>
        <p className="mt-2 text-[15px] text-text-muted">For an item that is broken, wrong or incomplete. A replacement costs nothing.</p>
      </div>

      <section className={panel} aria-labelledby="pick-title">
        <h2 id="pick-title" className={panelTitle}>
          1. Which item is faulty?
        </h2>
        <ul className="mt-3 divide-y divide-border">
          {lines.map((i) => (
            <ItemLine
              key={i.orderItemId}
              verb="Replace"
              name={i.packLabel ? `${i.productName} (${i.packLabel})` : i.productName}
              image={i.productImage}
              note={replaceableNote(i)}
              max={i.replaceableQuantity}
              quantity={picked[i.orderItemId] || 0}
              onQuantity={(n) => setPicked((p) => ({ ...p, [i.orderItemId]: n }))}
            />
          ))}
        </ul>
      </section>

      <section className={panel} aria-labelledby="reason-title">
        <h2 id="reason-title" className={panelTitle}>
          2. What is wrong with it?
        </h2>
        <ReasonFields options={FAULT_REASONS} reason={reason} onReason={setReason} details={details} onDetails={setDetails} />
      </section>

      <MoneyBack by={refundInstead(lines, items.map((i) => i.orderItemId))} orderNumber={orderNumber} />

      <section className="rounded-[14px] bg-surface-soft p-5 text-sm" aria-labelledby="next-title">
        <h2 id="next-title" className={panelTitle}>
          What happens next
        </h2>
        <ol className="mt-2 grid list-decimal gap-1.5 pl-5 text-text">
          <li>The shop reviews your request and may call you.</li>
          <li>The shop brings a good one to the address of this order and takes the faulty one back. Sometimes it is collected and checked first.</li>
          <li>There is nothing to pay. Until then, keep the faulty item with everything that came with it.</li>
        </ol>
        <Link href="/returns-and-replacements" className="tap relative mt-3 inline-flex font-semibold text-blue hover:underline">
          Returns and replacements: how it works
        </Link>
      </section>

      {error && (
        <p role="alert" className="rounded-[12px] bg-[#fff3ef] p-3 text-sm text-[#8f2f21]">
          {error}
        </p>
      )}
      <div>
        <button type="button" disabled={!ready || busy} onClick={send} className="inline-flex h-12 w-full items-center justify-center rounded-full bg-blue text-[15px] font-semibold text-white enabled:hover:bg-blue-hover disabled:bg-surface-soft disabled:text-text-muted disabled:opacity-100 sm:w-auto sm:px-8">
          {busy ? "Sending…" : "Send replacement request"}
        </button>
        {!ready && <p className="mt-2 text-sm text-text-muted">{!items.length ? "Choose at least one item to replace." : !reason ? "Choose what is wrong with it." : "Tell the shop what is wrong, in at least 5 characters."}</p>}
      </div>
    </div>
  );
}

/** Always shown: for a faulty item the customer may always ask for the money instead. */
function MoneyBack({ by, orderNumber }: { by: "RETURN" | "CALL_SHOP"; orderNumber: string }) {
  const shop = useShopInfo();
  return (
    <section className={`${panel} text-sm`} aria-labelledby="money-title" aria-live="polite">
      <h2 id="money-title" className={panelTitle}>
        Want your money back instead?
      </h2>
      {by === "RETURN" ? (
        <>
          <p className="mt-2 text-text">You can ask for a refund with a return, instead of a replacement.</p>
          <Link href={`/account/orders/${orderNumber}/return`} className={`${buttonSmall} mt-3 min-h-11`}>
            Return for a refund
          </Link>
        </>
      ) : (
        <>
          <p className="mt-2 text-text">For a faulty item you can always ask the shop for a refund. Please call them.</p>
          <p className="mt-3 flex flex-wrap gap-2">
            <a href={`tel:+91${shop.phone}`} className={`${buttonSmall} min-h-11`}>
              <Phone size={16} aria-hidden="true" /> Call +91 {shop.phone}
            </a>
            <a href={whatsappLink(shop.whatsapp, `Hi DoorKart, something is wrong with an item in my order ${orderNumber}.`)} target="_blank" rel="noopener noreferrer" className={`${buttonSmall} min-h-11`}>
              <MessageCircle size={16} aria-hidden="true" /> WhatsApp
            </a>
          </p>
        </>
      )}
    </section>
  );
}

function RequestSent({ request, orderNumber }: { request: ReplacementCase; orderNumber: string }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, []);
  return (
    <div className="flex flex-col items-center gap-3 rounded-[14px] bg-surface-soft px-5 py-12 text-center">
      <CircleCheck size={40} className="text-icon-mint" aria-hidden="true" />
      <h1 ref={heading} tabIndex={-1} className="font-heading text-2xl font-bold text-navy outline-none">
        Replacement requested
      </h1>
      <p className="max-w-md text-sm text-text">Your request {request.reference} was sent. The shop will review it and may call you. You can follow it on the order.</p>
      <ul className="text-sm font-medium text-navy">
        {request.items.map((i) => (
          <li key={i.orderItemId}>
            {i.quantity} × {i.productName}
            {i.packLabel ? ` (${i.packLabel})` : ""}
          </li>
        ))}
      </ul>
      <p className="max-w-md text-sm text-text-muted">Please keep the faulty item with everything that came with it.</p>
      <Link href={`/account/orders/${orderNumber}`} className={`${buttonBlue} mt-2`}>
        Back to the order
      </Link>
    </div>
  );
}
