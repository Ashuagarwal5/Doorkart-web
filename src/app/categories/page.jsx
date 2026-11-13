import Link from "next/link";
import { ArrowUpRight, Shapes } from "lucide-react";
import { getCatalog } from "@/lib/store-api";
import { StoreImage } from "@/components/product-card";
import { errorNotice, eyebrow, pageHeading, pageLead, pageSection, pageTitle, serif } from "@/lib/ui";

export const metadata = { title: "Explore categories" };

export default async function Categories() {
  const { categories, error } = await getCatalog();
  return (
    <div className={pageSection}>
      <div className={pageHeading}>
        <span className={eyebrow}>YOUR WORLD, ONE FIND AT A TIME</span>
        <h1 className={pageTitle}>
          A little something
          <br />
          for <em className={serif}>every day.</em>
        </h1>
        <p className={pageLead}>Pick a category. Follow your curiosity.</p>
      </div>
      {error && (
        <p role="alert" className={errorNotice}>
          {error}
        </p>
      )}
      <div className="grid grid-cols-3 gap-x-6 gap-y-[34px] max-[760px]:grid-cols-2 max-[760px]:gap-x-[15px] max-[760px]:gap-y-[25px]">
        {categories.map((c) => (
          <Link className="group block min-w-0" href={`/categories/${c.slug}`} key={c.id}>
            <div className="relative grid h-[280px] place-items-center overflow-hidden rounded-xl bg-[#eef0f2] max-[760px]:h-[195px] max-[400px]:h-[155px]">
              {c.imageUrl ? (
                <StoreImage
                  className="object-cover transition-transform duration-[400ms] group-hover:scale-[1.06]"
                  src={c.imageUrl}
                  alt={c.name}
                  sizes="(max-width: 600px) 50vw, 20vw"
                />
              ) : (
                <Shapes size={48} strokeWidth={1} />
              )}
            </div>
            <div className="mt-3.5 flex items-center justify-between gap-[5px]">
              <h3 className="text-lg font-semibold max-[760px]:text-base">{c.name}</h3>
              <ArrowUpRight size={17} />
            </div>
            <p className="mt-1.5 text-sm leading-[1.7] text-muted">
              {c.description || "Discover something for you."}
            </p>
          </Link>
        ))}
      </div>
      {!categories.length && !error && (
        <p className="py-[35px] text-[15px] text-muted">
          Categories will appear as the collection grows.
        </p>
      )}
    </div>
  );
}
