// Shared pieces of the shop and category listing pages (server components).
import Link from "next/link";
import { CategoryIcon } from "./category-icon";
import { TINT_CLASS, categoryTint } from "@/lib/merch";
import type { Category } from "@/lib/types";

/** Skeleton shown while a listing streams in: same shape as the real page, never spins forever (server-rendered). */
export function ListingSkeleton() {
  return (
    <div className="grid grid-cols-[248px_1fr] gap-8 max-[1050px]:grid-cols-[220px_1fr] max-[900px]:block" aria-busy="true" aria-label="Loading products">
      <div className="grid content-start gap-3 max-[900px]:hidden">
        {Array.from({ length: 7 }, (_, n) => (
          <span key={n} className="h-9 animate-pulse rounded-full bg-surface-soft" />
        ))}
      </div>
      <div className="grid grid-cols-4 gap-4 max-[1280px]:grid-cols-3 max-[760px]:grid-cols-2 max-[760px]:gap-3">
        {Array.from({ length: 8 }, (_, n) => (
          <div key={n} className="rounded-[14px] border border-border p-2">
            <div className="aspect-square animate-pulse rounded-[10px] bg-surface-soft" />
            <span className="mt-3 block h-3 w-4/5 animate-pulse rounded bg-surface-soft" />
            <span className="mt-4 block h-10 animate-pulse rounded-full bg-surface-soft" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Round, tinted sub-category chips (Werk-style) that scroll sideways on phones. */
export function CategoryChips({ items, all, current }: { items: Category[]; all: Category[]; current?: string }) {
  if (!items.length) return null;
  return (
    <ul className="relative flex gap-3 overflow-x-auto pb-1 no-scrollbar" aria-label="Sub-categories">
      {items.map((c) => {
        const t = TINT_CLASS[categoryTint(c, all)];
        const on = c.slug === current;
        return (
          <li key={c.id} className="flex-none">
            <Link
              href={`/categories/${c.slug}`}
              aria-current={on ? "page" : undefined}
              className={`flex h-12 items-center gap-2.5 rounded-full border py-1 pr-4 pl-1 text-sm font-medium whitespace-nowrap transition-colors ${
                on ? "border-blue bg-blue text-white" : "border-border bg-white text-navy hover:border-navy"
              }`}
            >
              <span className={`grid size-10 place-items-center rounded-full ${t.bg} ${t.icon}`}>
                <CategoryIcon slug={c.slug} size={19} />
              </span>
              {c.name}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
