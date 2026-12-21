import Image from "next/image";

// The original DoorKart logo artwork, shown exactly as supplied (colours, gradients and proportions untouched):
// - public/assets/doorkart-logo-horizontal.png  full logo, 1291 x 245, transparent background
// - public/assets/logo-mark.png                 the D mark on its own, 360 x 360
// The wordmark's "Door" is dark navy, so on navy backgrounds the logo sits on a white plate (`plate`).

const RATIO = 1291 / 245;

/** Full horizontal logo. `size` is its height in px. */
export function Brand({ size = 40, plate = false, className = "" }: { size?: number; plate?: boolean; className?: string }) {
  const width = Math.round(size * RATIO);
  const image = (
    <Image
      src="/assets/doorkart-logo-horizontal.png"
      alt="DoorKart"
      width={width}
      height={size}
      sizes={`${width}px`}
      loading="eager"
      className="block h-auto max-w-none"
      style={{ width, height: size }}
    />
  );
  return plate ? (
    <span className={`inline-block rounded-[12px] bg-white px-3 py-2 ${className}`}>{image}</span>
  ) : (
    <span className={`inline-block ${className}`}>{image}</span>
  );
}

/** The D mark on its own (square). */
export function BrandMark({ size = 40, className = "" }: { size?: number; className?: string }) {
  return (
    <Image src="/assets/logo-mark.png" alt="" width={size} height={size} sizes={`${size}px`} loading="eager" className={className} />
  );
}
