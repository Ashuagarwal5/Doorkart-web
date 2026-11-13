import { pageSection, productGrid, shimmer } from "@/lib/ui";

export default function Loading() {
  return (
    <div className={pageSection} role="status" aria-busy="true">
      <div className={`mb-10 h-14 w-[min(420px,80%)] rounded-lg ${shimmer}`} />
      <div className={productGrid}>
        {[1, 2, 3, 4].map((n) => (
          <div key={n}>
            <div className={`aspect-[4/5] rounded-2xl ${shimmer}`} />
            <span className={`mt-4 block h-3 w-4/5 rounded ${shimmer}`} />
            <span className={`mt-3 block h-3 w-2/5 rounded ${shimmer}`} />
          </div>
        ))}
      </div>
      <span className="sr-only">Loading Doorkart…</span>
    </div>
  );
}
