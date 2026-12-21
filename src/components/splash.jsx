import { BrandMark } from "./brand";

export function Splash() {
  return (
    <div className="fixed inset-0 z-[100] grid place-items-center bg-white" role="status" aria-label="Loading DoorKart">
      <BrandMark size={88} className="animate-pulse" />
      <span className="sr-only">Loading DoorKart…</span>
    </div>
  );
}
