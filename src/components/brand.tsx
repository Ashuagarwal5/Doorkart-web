// DoorKart logo: the flat "Vibrant Blue" mark (same artwork as public/assets/doorkart-mark.svg) beside a live-text
// wordmark in Plus Jakarta Sans 800 ("Door" navy, "Kart" orange). Inline SVG so it stays sharp and loads with the page.
// Draft redraw: a designer should still finalise the logo.

type Tone = "default" | "reversed";

export function BrandMark({ size = 40, tone = "default", className = "" }: { size?: number; tone?: Tone; className?: string }) {
  const reversed = tone === "reversed";
  const d = reversed ? "#FFFFFF" : "#0A4FC4";
  const bowl = reversed ? "currentColor" : "#FFFFFF";
  const cart = reversed ? "#FFFFFF" : "#0B2147";
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} className={className} aria-hidden="true" focusable="false">
      <path d="M16 10 H58 A50 50 0 0 1 58 110 H16 Z" fill={d} />
      <path d="M33 27 H58 A33 33 0 0 1 58 93 H33 Z" fill={bowl} />
      <path d="M33 27 L50 35 V85 L33 93 Z" fill="#FF6A13" />
      <circle cx="45" cy="61" r="2.6" fill="#FFFFFF" />
      <path d="M57 44 H64 L68 66 H86 L90 50 H66" fill="none" stroke={cart} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="71" cy="76" r="4.2" fill={cart} />
      <circle cx="84" cy="76" r="4.2" fill={cart} />
      <path d="M54 55 H60 M55 62 H61" fill="none" stroke="#FF6A13" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Full logo. `size` is the mark height in px; the wordmark scales with it.
 * `tone="reversed"` is for navy/blue backgrounds: set the background colour as the element's text colour
 * (e.g. `className="text-navy"`) so the D's bowl matches it.
 */
export function Brand({ size = 40, tone = "default", className = "" }: { size?: number; tone?: Tone; className?: string }) {
  const reversed = tone === "reversed";
  return (
    <span className={`inline-flex items-center gap-[0.18em] ${className}`} style={{ fontSize: size * 0.5 }}>
      <BrandMark size={size} tone={tone} className="flex-none" />
      <span aria-hidden="true" className="font-heading leading-none font-extrabold tracking-[-0.03em]" style={{ fontSize: size * 0.56 }}>
        <span className={reversed ? "text-white" : "text-navy"}>Door</span>
        <span className="text-orange">Kart</span>
      </span>
      <span className="sr-only">DoorKart</span>
    </span>
  );
}
