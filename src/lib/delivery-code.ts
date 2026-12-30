// The code a customer reads out at the door, and open-box items. Pure (unit-tested).
// The code lives only in the open page's memory: never put it in storage, an address, a log or the page title.

export type DeliveryCode =
  | { state: "NOT_NEEDED" | "WAITING" | "VERIFIED" }
  | { state: "READY"; code: string; /** ISO 8601 time. */ expiresAt: string };

/** How often an open order page asks again: the code appears only once the delivery person is at the door. */
export const CODE_REFRESH_MS = 15_000;

/** The server's answer, or null when it makes no sense. */
export function parseDeliveryCode(value: unknown): DeliveryCode | null {
  const { state, code, expiresAt } = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  if (state === "NOT_NEEDED" || state === "WAITING" || state === "VERIFIED") return { state };
  if (state !== "READY" || typeof code !== "string" || !/^\d{6}$/.test(code)) return null;
  if (typeof expiresAt !== "string" || Number.isNaN(Date.parse(expiresAt))) return null;
  return { state, code, expiresAt };
}

export type CodeProblem = "none" | "failed" | "signedOut";
export type CodeCardView = "hidden" | "signedOut" | "loading" | "failed" | "waiting" | "ready" | "verified";

/** `answer` is the last one that arrived. It stays when a later request fails: a code must not vanish with the signal. */
export function codeCardView(answer: DeliveryCode | null, problem: CodeProblem): CodeCardView {
  if (problem === "signedOut") return "signedOut";
  if (!answer) return problem === "failed" ? "failed" : "loading";
  if (answer.state === "NOT_NEEDED") return "hidden";
  if (answer.state === "WAITING") return "waiting";
  return answer.state === "READY" ? "ready" : "verified";
}

/** "482 913": two short groups are easier to read out. */
export const groupedCode = (code: string) => `${code.slice(0, 3)} ${code.slice(3)}`;
/** Digit by digit, so a screen reader does not read it as one large number. */
export const spokenCode = (code: string) => code.split("").join(" ");

const shopTime = new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" });
/** "6:15 pm" in India, wherever the customer's device thinks it is. */
export const codeTime = (iso: string) => shopTime.format(new Date(iso)).replace(/\s/g, " ").toLowerCase();

/** Whether the shop may still move this order on, so a copy on screen can go out of date. */
export const isUnderway = (orderStatus: string) => orderStatus !== "DELIVERED" && orderStatus !== "CANCELLED";

/** The moment to look at open-box items: they are on their way to the door. */
export const hasOpenBoxAtDoor = (order: { orderStatus: string; items: { openBox?: boolean }[] }) =>
  order.orderStatus === "OUT_FOR_DELIVERY" && order.items.some((i) => i.openBox === true);
