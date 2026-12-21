// Shared Tailwind class strings. Keep them whole (no string-building) so Tailwind can detect them.

// ---- Buttons ----
const buttonBase =
  "group/btn inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-transparent px-6 py-2.5 text-sm font-semibold tracking-[0.01em] transition duration-200 ease-out active:scale-[0.98] [&_svg]:transition-transform [&_svg]:duration-200 not-disabled:hover:[&_svg:last-child]:translate-x-0.5";

// Main call to action: vivid orange with NAVY text (white on orange fails contrast).
export const button = `${buttonBase} bg-orange text-navy not-disabled:hover:bg-orange-hover`;
// Primary action (add to bag, submit): royal blue with white text.
export const buttonBlue = `${buttonBase} bg-blue text-white not-disabled:hover:bg-blue-hover`;
// Kept for older markup: now the same royal-blue primary button.
export const buttonNavy = buttonBlue;
export const buttonOutline = `${buttonBase} border-border bg-white text-navy not-disabled:hover:border-navy`;
export const buttonSmall = `inline-flex min-h-9 items-center justify-center gap-2 rounded-full border border-border bg-white px-4 py-2 text-sm font-semibold text-navy transition duration-200 not-disabled:hover:border-navy`;
export const textButton = "border-0 bg-transparent p-2 text-sm font-semibold text-blue underline-offset-4 hover:underline";

// Pill aliases (older components): primary / outline / on-dark / navy
export const pillPrimary = button;
export const pillGhost = buttonOutline;
export const pillLight = `${buttonBase} border-white/40 bg-white/10 text-white not-disabled:hover:bg-white not-disabled:hover:text-navy`;
export const pillNavy = buttonNavy;

// ---- Typography ----
export const eyebrow = "inline-flex items-center gap-2 text-[11px] font-semibold uppercase leading-none tracking-[0.16em] text-orange-ink before:h-px before:w-5 before:bg-orange";
export const serif = "not-italic text-blue";
export const pageHeading = "pt-3 pb-6";
export const pageTitle = "display mt-3 text-[clamp(1.875rem,3.4vw,2.75rem)] text-navy";
export const pageLead = "max-w-xl text-[15px] leading-[1.7] text-sub";
export const h2 = "display mt-2 text-[clamp(1.625rem,2.6vw,2.125rem)] text-navy";

// ---- Layout ----
export const pageSection = "container min-h-[60vh] pt-5 pb-14 max-[760px]:pb-10";
export const productGrid = "grid grid-cols-5 gap-x-4 gap-y-7 max-[1280px]:grid-cols-4 max-[1050px]:grid-cols-3 max-[760px]:grid-cols-2 max-[760px]:gap-x-3";
export const listingGrid = "grid grid-cols-4 gap-x-4 gap-y-7 max-[1280px]:grid-cols-3 max-[760px]:grid-cols-2 max-[760px]:gap-x-3";
export const twoColumn = "grid grid-cols-[1.6fr_1fr] items-start gap-10 max-[1050px]:gap-8 max-[860px]:grid-cols-1";

// ---- Messages ----
const noticeBase = "mb-6 rounded-xl border px-4 py-3 text-sm leading-[1.6]";
export const notice = `${noticeBase} border-orange/30 bg-orange-soft text-ink`;
export const errorNotice = `${noticeBase} border-[#efc6bb] bg-[#fff3ef] text-[#8f2f21]`;

export const emptyState = "flex flex-col items-center gap-4 px-5 py-10 text-center [&>svg]:text-blue/60";
export const bigEmpty = `${emptyState} min-h-[45vh] justify-center`;
export const emptyTitle = "display text-2xl text-navy";
export const bigEmptyTitle = "display text-[clamp(1.75rem,3vw,2.5rem)] text-navy";
export const emptyText = "max-w-md text-[15px] leading-[1.8] text-sub";
export const pageLoading = "min-h-[160px] px-5 py-10 text-center text-[15px] text-muted";

// ---- Product bits ----
export const price = "flex flex-wrap items-baseline gap-2 text-base font-semibold";
export const category = "text-xs font-semibold tracking-[0.14em] text-muted uppercase";
export const tagBase = "inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold";
export const imageBox = "relative overflow-hidden bg-soft";
export const shimmer = "bg-[linear-gradient(100deg,#eef1f6_30%,#f7f9fc_50%,#eef1f6_70%)] bg-[length:200%_100%] animate-shimmer";

export const qtyLarge = "inline-flex h-11 flex-none items-center overflow-hidden rounded-full border border-navy/20 [&>button]:grid [&>button]:h-full [&>button]:w-11 [&>button]:place-items-center [&>button]:text-navy [&>button]:transition-colors [&>button:not(:disabled):hover]:bg-mist [&>span]:min-w-8 [&>span]:text-center [&>span]:text-sm [&>span]:font-semibold";
export const qtySmall = "inline-flex h-10 flex-none items-center overflow-hidden rounded-full border border-navy/20 [&>button]:grid [&>button]:h-full [&>button]:w-10 [&>button]:place-items-center [&>button]:text-navy [&>button:not(:disabled):hover]:bg-mist [&>span]:min-w-7 [&>span]:text-center [&>span]:text-sm [&>span]:font-semibold";

// ---- Order summary box ----
export const summaryBox = "sticky top-32 rounded-[14px] border border-border bg-white p-5 max-[860px]:static";
export const summaryTitle = "display mb-3 text-xl text-navy";
const summaryBase = "flex items-start justify-between gap-4 text-sm leading-[1.7] [&>strong]:flex-none";
export const summaryRow = `${summaryBase} py-1.5 [&>span:first-child]:text-sub`;
export const summaryTotal = `${summaryBase} mt-2 border-t border-line pt-3 text-base font-semibold [&>span:first-child]:text-ink`;
export const summaryNote = "mb-5 text-[13px] leading-[1.8] text-muted";

// ---- Forms ----
export const formLabel = "text-sm font-semibold text-navy [&>span]:font-normal [&>span]:text-muted";
export const formInput = "mt-1.5 block min-h-11 w-full rounded-xl border border-navy/55 bg-white px-3.5 py-2.5 text-[15px] text-ink transition-colors placeholder:text-muted/70 hover:border-navy/80 focus:border-blue focus:outline-2 focus:outline-blue/30 max-[760px]:text-base";

// Legacy: pointer spotlight (no longer used by new sections, kept for compatibility)
export const spotlight = "relative";
