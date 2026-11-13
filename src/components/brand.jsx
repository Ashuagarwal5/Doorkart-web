import Image from "next/image";

// The original DoorKart logo (public/assets/doorkart-logo.png), shown unmodified.
// The file has generous white margins, so the frame below only crops that empty space
// (the artwork itself is never recoloured, stretched or redrawn).
// `size` is the visible width in px; the frame keeps the artwork's own aspect ratio.
export function Brand({ size = 84, className = "" }) {
  return (
    <span
      className={`relative block overflow-hidden bg-white ${className}`}
      style={{ width: size, aspectRatio: "1045 / 870" }}
    >
      <Image
        src="/assets/doorkart-logo.png"
        alt="DoorKart"
        width={1254}
        height={1254}
        sizes={`${Math.ceil(size * 1.2 * 2)}px`}
        priority={size >= 80}
        className="-mt-[19.1%] -ml-[10%] block w-[120%] max-w-none"
      />
    </span>
  );
}
