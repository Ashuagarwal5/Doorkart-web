import Image from "next/image";

export function Splash() {
  return (
    <div
      className="fixed inset-0 z-[100] grid place-items-center bg-white"
      role="status"
      aria-label="Loading DoorKart"
    >
      <Image
        className="size-[88px] animate-pulse object-contain"
        src="/assets/logo-mark.png"
        alt=""
        width={88}
        height={88}
        priority
      />
      <span className="sr-only">Loading DoorKart…</span>
    </div>
  );
}
