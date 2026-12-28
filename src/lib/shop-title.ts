// What /shop calls itself for the filters in its address. Pure (unit-tested).
type Params = Pick<URLSearchParams, "get">;

const rupees = (value: string | null) => {
  const n = Math.floor(Number(value));
  return Number.isFinite(n) && n > 0 && n <= 1000000 ? n : 0;
};

/** `names`: category names by slug. A search wins; otherwise the title names the filter only when it is the only one. */
export function shopTitle(params: Params, names: Record<string, string> = {}): { title: string; text: string } {
  const search = (params.get("search") || "").trim().slice(0, 100);
  if (search) return { title: `Results for “${search}”`, text: "" };
  const min = rupees(params.get("minPrice"));
  const max = rupees(params.get("maxPrice"));
  const category = params.get("category") || "";
  const titles = [
    params.get("new") === "true" && "New arrivals",
    params.get("featured") === "true" && "Featured products",
    category && names[category],
    (min || max) && (min && max ? `Products from ₹${min} to ₹${max}` : max ? `Products under ₹${max}` : `Products from ₹${min}`),
  ].filter((t): t is string => !!t);
  if (titles.length === 1) return { title: titles[0], text: "" };
  return { title: "Shop all products", text: "Stationery, gifts, toys, sports, decoration and fragrances from the DoorKart shop." };
}
