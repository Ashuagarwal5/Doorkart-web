// Shared Tailwind class strings. Keep them whole (no string-building) so Tailwind can detect them.

// ---- Buttons ----
const buttonBase =
  "group/btn inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full border border-transparent px-7 py-3 text-sm font-semibold tracking-[0.01em] transition duration-300 ease-soft active:scale-[0.98] [&_svg]:transition-transform [&_svg]:duration-300 not-disabled:hover:[&_svg:last-child]:translate-x-0.5";

// Primary CTA: orange with navy text (white on orange fails contrast).
export const button = `${buttonBase} bg-orange text-navy not-disabled:hover:bg-[#ff9a26] not-disabled:hover:shadow-[0_10px_26px_#ff850040]`;
export const buttonNavy = `${buttonBase} bg-navy text-white not-disabled:hover:bg-[#0a3a82]`;
export const buttonOutline = `${buttonBase} border-navy/25 bg-transparent text-navy not-disabled:hover:border-navy not-disabled:hover:bg-navy not-disabled:hover:text-white`;
export const buttonSmall = `inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-navy/20 px-4 py-2 text-sm font-semibold text-navy transition duration-200 not-disabled:hover:border-navy not-disabled:hover:bg-navy not-disabled:hover:text-white`;
export const textButton = "border-0 bg-transparent p-2 text-sm font-semibold text-blue underline-offset-4 hover:underline";

// Pill aliases (older components): primary / outline / on-dark / navy
export const pillPrimary = button;
export const pillGhost = buttonOutline;
export const pillLight = `${buttonBase} border-white/40 bg-white/10 text-white not-disabled:hover:bg-white not-disabled:hover:text-navy`;
export const pillNavy = buttonNavy;

// ---- Typography ----
export const eyebrow = "inline-flex items-center gap-2.5 text-xs font-semibold uppercase leading-none tracking-[0.18em] text-orange-ink before:h-px before:w-6 before:bg-orange";
export const serif = "font-display italic font-normal";
export const pageHeading = "pt-4 pb-10 max-[760px]:pb-7";
export const pageTitle = "display mt-4 text-[clamp(2.5rem,5vw,4.25rem)] text-navy";
export const pageLead = "max-w-xl text-base leading-[1.75] text-sub";
export const h2 = "display mt-3 text-[clamp(2rem,3.6vw,3rem)] text-navy";

// ---- Layout ----
export const pageSection = "container min-h-[65vh] pt-8 pb-24 max-[760px]:pt-6 max-[760px]:pb-16";
export const productGrid = "grid grid-cols-4 gap-x-5 gap-y-10 max-[1050px]:grid-cols-3 max-[760px]:grid-cols-2 max-[760px]:gap-x-3 max-[760px]:gap-y-8";
export const listingGrid = "grid grid-cols-3 gap-x-5 gap-y-10 max-[1050px]:grid-cols-2 max-[760px]:gap-x-3 max-[760px]:gap-y-8";
export const twoColumn = "grid grid-cols-[1.6fr_1fr] items-start gap-14 max-[1050px]:gap-8 max-[860px]:grid-cols-1";

// ---- Messages ----
const noticeBase = "mb-6 rounded-xl border px-5 py-4 text-sm leading-[1.7]";
export const notice = `${noticeBase} border-orange/30 bg-orange-soft text-ink`;
export const errorNotice = `${noticeBase} border-[#efc6bb] bg-[#fff3ef] text-[#8f2f21]`;

export const emptyState = "flex flex-col items-center gap-4 px-5 py-16 text-center [&>svg]:text-blue/60";
export const bigEmpty = `${emptyState} min-h-[55vh] justify-center`;
export const emptyTitle = "display text-3xl text-navy";
export const bigEmptyTitle = "display text-[clamp(2.25rem,4vw,3.25rem)] text-navy";
export const emptyText = "max-w-md text-[15px] leading-[1.8] text-sub";
export const pageLoading = "min-h-[190px] px-5 py-14 text-center text-[15px] text-muted";

// ---- Product bits ----
export const price = "flex flex-wrap items-baseline gap-2 text-base font-semibold";
export const category = "text-xs font-semibold tracking-[0.14em] text-muted uppercase";
export const tagBase = "inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold";
export const imageBox = "relative overflow-hidden bg-soft";
export const shimmer = "bg-[linear-gradient(100deg,#eef2f6_30%,#f8fafc_50%,#eef2f6_70%)] bg-[length:200%_100%] animate-shimmer";

export const qtyLarge = "inline-flex h-12 flex-none items-center overflow-hidden rounded-full border border-navy/20 [&>button]:grid [&>button]:h-full [&>button]:w-12 [&>button]:place-items-center [&>button]:text-navy [&>button]:transition-colors [&>button:not(:disabled):hover]:bg-mist [&>span]:min-w-8 [&>span]:text-center [&>span]:text-sm [&>span]:font-semibold";
export const qtySmall = "inline-flex h-10 flex-none items-center overflow-hidden rounded-full border border-navy/20 [&>button]:grid [&>button]:h-full [&>button]:w-10 [&>button]:place-items-center [&>button]:text-navy [&>button:not(:disabled):hover]:bg-mist [&>span]:min-w-7 [&>span]:text-center [&>span]:text-sm [&>span]:font-semibold";

// ---- Order summary box ----
export const summaryBox = "sticky top-28 rounded-2xl border border-line bg-white p-7 shadow-soft max-[860px]:static max-[760px]:p-5";
export const summaryTitle = "display mb-5 text-2xl text-navy";
const summaryBase = "flex items-start justify-between gap-4 text-sm leading-[1.7] [&>strong]:flex-none";
export const summaryRow = `${summaryBase} py-2 [&>span:first-child]:text-sub`;
export const summaryTotal = `${summaryBase} mt-3 border-t border-line pt-5 text-base font-semibold [&>span:first-child]:text-ink`;
export const summaryNote = "mb-5 text-[13px] leading-[1.8] text-muted";

// ---- Forms ----
export const formLabel = "text-sm font-semibold text-navy [&>span]:font-normal [&>span]:text-muted";
export const formInput = "mt-2 block min-h-12 w-full rounded-xl border border-navy/20 bg-white px-4 py-3 text-[15px] text-ink transition-colors placeholder:text-muted/70 hover:border-navy/40 focus:border-blue focus:outline-2 focus:outline-blue/30 max-[760px]:text-base";

// Legacy: pointer spotlight (no longer used by new sections, kept for compatibility)
export const spotlight = "relative";
