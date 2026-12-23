// Ordering and spelling help for product search. The backend finds a word anywhere in a product's name or
// description and returns the newest first, so "car" lists a perfume with "care" in its text before a toy car.
// These pure functions put products whose name matches first, and suggest a word from the shop's own catalogue
// when a search finds nothing. Nothing here invents a product: it only orders and filters real ones.
import type { Category, Product } from "./types";

const FILLER = new Set(["a", "an", "and", "for", "from", "in", "of", "on", "or", "the", "to", "with"]);

const words = (text: string) => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
/** The words that matter in a search: "gift for girl" → gift, girl. */
export const searchWords = (query: string) => {
  const all = words(query);
  const useful = all.filter((w) => !FILLER.has(w));
  return [...new Set(useful.length ? useful : all)].slice(0, 8);
};

// pens → pen, brushes → brush, diaries → diary (enough for shop words; "dress" and "glass" are left alone).
const stem = (w: string) =>
  w.length > 4 && w.endsWith("ies") ? `${w.slice(0, -3)}y` : /(sh|ch|x|ss)es$/.test(w) ? w.slice(0, -2) : w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w;

/** How well one search word fits a product: a whole word in the name counts most, a match only in the description least. */
function wordScore(word: string, name: string[], other: string[]): number {
  const w = stem(word);
  if (name.some((n) => stem(n) === w)) return 10;
  if (other.some((n) => stem(n) === w)) return 6;
  if (w.length >= 2 && name.some((n) => n.startsWith(w))) return 5;
  if (w.length >= 3 && other.some((n) => n.startsWith(w))) return 3;
  if (w.length >= 4 && name.some((n) => n.includes(w))) return 2;
  return 0;
}

const nameWords = (p: Product) => words(p.name);
const otherWords = (p: Product) => words([p.brand, p.category.name, p.category.parent?.name].filter(Boolean).join(" "));

/** Best match first; products that match equally well keep their order (newest first), in-stock ones before sold out. */
export function rankProducts(products: Product[], query: string): Product[] {
  const list = searchWords(query);
  const phrase = words(query).join(" ");
  return products
    .map((product, index) => {
      const name = nameWords(product);
      const other = otherWords(product);
      const scores = list.map((w) => wordScore(w, name, other));
      const every = scores.length > 1 && scores.every((s) => s > 0) ? 10 : 0;
      const exact = list.length > 1 && ` ${name.join(" ")} `.includes(` ${phrase} `) ? 5 : 0;
      return { product, index, score: scores.reduce((a, b) => a + b, 0) + every + exact };
    })
    .sort((a, b) => b.score - a.score || Number(b.product.inStock) - Number(a.product.inStock) || a.index - b.index)
    .map((x) => x.product);
}

/**
 * Products that fit some of the words ("gift for girl" → gifts for girls, then other gifts), those with the most
 * first. Products with fewer matching words are added only while the list is short.
 */
export function closestProducts(products: Product[], query: string): Product[] {
  const list = searchWords(query);
  const count = (p: Product) => list.filter((w) => wordScore(w, nameWords(p), otherWords(p)) >= 3).length;
  const found = products.map((p) => ({ p, n: count(p) })).filter((x) => x.n > 0);
  const result: Product[] = [];
  for (let n = list.length; n > 0 && result.length < 8; n--) result.push(...rankProducts(found.filter((x) => x.n === n).map((x) => x.p), query));
  return result;
}

/** Letters to add, drop, change or swap to get from one word to the other; stops counting above `max`. */
export function distance(a: string, b: string, max = 2): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const rows: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) rows[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      const change = a[i - 1] === b[j - 1] ? 0 : 1;
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + change);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
    }
  return Math.min(rows[a.length][b.length], max + 1);
}

/** The search with misspelt words replaced by the closest word used in the shop, or null when there is none. */
export function correctSpelling(query: string, products: Product[], categories: Pick<Category, "name">[]): string | null {
  const known = new Map<string, number>();
  const learn = (text: string) => words(text).forEach((w) => w.length > 2 && !/\d/.test(w) && known.set(w, (known.get(w) || 0) + 1));
  products.forEach((p) => learn(`${p.name} ${p.brand || ""}`));
  categories.forEach((c) => learn(c.name));
  let changed = false;
  const fixed = searchWords(query).map((word) => {
    const max = word.length < 4 || /\d/.test(word) ? 0 : word.length < 7 ? 1 : 2;
    if (!max || known.has(word) || [...known.keys()].some((k) => stem(k) === stem(word) || k.startsWith(word))) return word;
    const best = [...known]
      .map(([k, times]) => ({ k, times, d: distance(word, k, max), first: k[0] === word[0] ? 0 : 1 }))
      .filter((x) => x.d <= max)
      .sort((a, b) => a.d - b.d || a.first - b.first || b.times - a.times || a.k.localeCompare(b.k))[0];
    if (!best) return word;
    changed = true;
    return best.k;
  });
  return changed ? fixed.join(" ") : null;
}
