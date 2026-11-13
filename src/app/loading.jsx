import { pageSection, productGrid } from "@/lib/ui";

const bar = "bg-[#e6e9ed] animate-pulse";

export default function Loading() {
  return (
    <div className={pageSection} role="status">
      <div className={`${bar} mb-[38px] h-[55px] w-[min(400px,80%)] rounded-[5px]`} />
      <div className={productGrid}>
        {[1, 2, 3, 4].map((n) => (
          <div key={n}>
            <div className={`${bar} aspect-[1/1.08] rounded-[10px]`} />
            <span className={`${bar} mt-3.5 block h-3 w-4/5 rounded-[3px]`} />
            <span className={`${bar} mt-3.5 block h-3 w-[45%] rounded-[3px]`} />
          </div>
        ))}
      </div>
      <span className="sr-only">Loading DoorKart…</span>
    </div>
  );
}
