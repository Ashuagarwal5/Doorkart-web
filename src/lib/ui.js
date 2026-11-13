// Tailwind class strings that are reused on several pages.
// Keep them whole (no string-building of class names) so Tailwind can find them.

// ---- Buttons ----
const buttonBase =
  "inline-flex min-h-[46px] items-center justify-center gap-[18px] rounded-[7px] border border-transparent px-5 py-3.5 text-sm font-semibold transition duration-200 not-disabled:hover:-translate-y-0.5";

export const button = `${buttonBase} bg-blue text-white not-disabled:hover:bg-[#064797] not-disabled:hover:shadow-[0_8px_22px_#0758bd20]`;

export const buttonOutline = `${buttonBase} border-[#cfd6df] bg-transparent text-ink not-disabled:hover:bg-[#edf1f6]`;

export const buttonSmall = `inline-flex min-h-[38px] items-center justify-center gap-2.5 rounded-[7px] border border-[#cfd6df] px-3.5 py-[9px] text-sm font-semibold text-ink transition duration-200 not-disabled:hover:-translate-y-0.5 not-disabled:hover:bg-[#edf1f6]`;

export const textButton =
  "border-0 bg-transparent p-2 text-sm font-semibold text-blue";

// Pill buttons used on the home page and sign-in
const pillBase =
  "inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-full px-[26px] py-3.5 text-base font-bold transition duration-[250ms] ease-soft hover:-translate-y-[3px] active:scale-[0.97] [&_svg]:transition-transform [&_svg]:duration-[250ms] hover:[&_svg]:translate-x-[3px]";

  export const pillPrimary = `${pillBase} bg-[linear-gradient(135deg,var(--color-orange),#ff8a3d)] text-white shadow-[0_8px_22px_#ff6b1a40] hover:shadow-[0_14px_32px_#ff6b1a59]`;

  export const pillGhost = `${pillBase} border-[1.5px] border-[#d5dce7] bg-white text-navy hover:border-blue hover:text-blue hover:shadow-soft`;

  export const pillLight = `${pillBase} border-[1.5px] border-[#ffffff55] bg-[#ffffff1a] text-white hover:bg-[#ffffff2e]`;

  export const pillNavy = `${pillBase} bg-navy text-white`;

// ---- Typography ----
export const eyebrow = "inline-flex items-center gap-[9px] text-sm font-bold leading-[1.8] tracking-[1.7px]";

export const serif = "font-[Georgia,serif] font-normal italic";

export const pageHeading = "pt-2.5 pb-[35px]";

export const pageTitle = "my-[19px] text-5xl leading-[1.12] font-[550] tracking-[-2px] max-[760px]:text-[37px]";

export const pageLead = "text-[15px] leading-[1.9] text-muted";

export const h2 = "mt-3 text-[38px] leading-[1.18] font-[550] tracking-[-1.6px] max-[760px]:text-[30px]";

// ---- Layout ----
export const pageSection = "container min-h-[65vh] pt-11 pb-[85px] max-[760px]:pt-[29px] max-[760px]:pb-[58px]";

export const productGrid = "grid grid-cols-4 gap-6 max-[1050px]:gap-[18px] max-[760px]:grid-cols-2 max-[760px]:gap-x-[15px] max-[760px]:gap-y-[29px] max-[400px]:gap-x-[11px] max-[400px]:gap-y-[27px]";

export const listingGrid = "grid grid-cols-3 gap-x-[19px] gap-y-[31px] max-[1050px]:gap-[18px] max-[760px]:grid-cols-2 max-[760px]:gap-x-[15px] max-[760px]:gap-y-[29px] max-[400px]:gap-x-[11px] max-[400px]:gap-y-[27px]";

export const twoColumn = "grid grid-cols-[1.6fr_1fr] items-start gap-12 max-[1050px]:gap-7 max-[760px]:grid-cols-1";

// ---- Messages ----
const noticeBase = "mb-6 rounded-lg border px-[19px] py-[15px] text-sm leading-[1.8]";

export const notice = `${noticeBase} border-[#e8dccb] bg-[#fff5e9]`;

export const errorNotice = `${noticeBase} border-[#efcfc5] bg-[#fff3ef] text-[#9b392a]`;

export const emptyState = "flex flex-col items-center gap-[17px] px-5 py-[65px] text-center [&>svg]:text-[#8da0ba]";

export const bigEmpty = `${emptyState} min-h-[55vh] justify-center`;

export const emptyTitle = "text-[27px] leading-[1.18] font-[550]";

export const bigEmptyTitle = "text-[43px] leading-[1.15] font-[550] tracking-[-2px] max-[760px]:text-[34px]";

export const emptyText = "max-w-[490px] text-[15px] leading-[1.9] text-muted";

export const pageLoading = "min-h-[190px] px-5 py-[55px] text-center text-[15px] text-muted";

// ---- Product bits ----
export const price = "flex flex-wrap items-baseline gap-2 text-base font-semibold";

export const category = "text-sm tracking-[0.8px] text-muted uppercase";

export const tagBase = "inline-flex rounded-sm px-[9px] py-1.5 text-sm";

export const imageBox = "relative overflow-hidden bg-[#eef0f2]";

export const shimmer = "bg-[linear-gradient(100deg,#eef0f2_30%,#f8f9fa_50%,#eef0f2_70%)] bg-[length:200%_100%] animate-shimmer";

export const qtyLarge = "inline-flex h-[46px] flex-none items-center overflow-hidden rounded-[7px] border border-[#d5dce5] [&>button]:grid [&>button]:h-full [&>button]:w-[38px] [&>button]:place-items-center [&>span]:min-w-[30px] [&>span]:text-center [&>span]:text-sm";

export const qtySmall = "inline-flex h-[34px] flex-none items-center overflow-hidden rounded-[7px] border border-[#d5dce5] [&>button]:grid [&>button]:h-full [&>button]:w-[29px] [&>button]:place-items-center [&>span]:min-w-[30px] [&>span]:text-center [&>span]:text-sm";

// ---- Order summary box ----
export const summaryBox = "sticky top-[110px] rounded-[11px] border border-[#e3e7ed] bg-[#f0f2f5] p-[27px] max-[760px]:static max-[760px]:p-[23px]";

export const summaryTitle = "mb-6 text-xl leading-[1.18] font-[550]";

const summaryBase = "flex items-start justify-between gap-[18px] text-sm leading-[1.7] [&>strong]:flex-none";

export const summaryRow = `${summaryBase} py-2.5 [&>span:first-child]:text-muted`;

export const summaryTotal = `${summaryBase} mt-3.5 border-t border-[#d8dfe8] py-5 text-base [&>span:first-child]:text-ink`;

export const summaryNote = "mb-[21px] text-sm leading-[1.9] text-muted";

// ---- Forms ----
export const formLabel = "text-sm font-semibold [&>span]:font-normal [&>span]:text-muted";

export const formInput = "mt-2 block min-h-[46px] w-full rounded-md border border-[#d6dde6] bg-transparent p-[13px] text-sm text-ink max-[760px]:p-[11px] max-[760px]:text-base";

// ---- Cards that glow under the pointer (HomeEffects sets --mx / --my) ----
export const spotlight = "relative [--mx:50%] [--my:50%] after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:bg-[radial-gradient(260px_circle_at_var(--mx)_var(--my),#ffffff55,transparent_60%)] after:opacity-0 after:transition-opacity after:duration-[350ms] hover:after:opacity-100";
