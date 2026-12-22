// Which product and category addresses exist, for the Proxy (src/proxy.ts). Pages are streamed, so once a page has
// started it can only show "not found" with a 200 status. The Proxy runs before that and answers unknown addresses
// with a real 404, using this module. It keeps a list of real addresses in memory (refreshed in the background) so
// known pages pass with no extra wait. It answers "missing" only when it is sure: whenever the backend can't be
// reached, it answers "unknown" and the page renders as before.
//
// Plain fetch on purpose: "use cache" has no effect in Proxy, and this runs in the website's own Node server
// (self-hosted), where this module's memory lasts between requests.

export type Verdict = "exists" | "missing" | "unknown";

type Fetcher = (path: string) => Promise<Response>;
type Index = { products: Set<string>; categories: Set<string>; loadedAt: number };

const INDEX_TTL = 5 * 60_000; // refresh the list of real addresses every 5 minutes
const RECHECK_AFTER = 60_000; // a category missing from a list older than this triggers one refresh first
const LOOKUP_TTL = 5 * 60_000; // remember a one-off answer for 5 minutes
const LOOKUPS_PER_MINUTE = 30; // made-up addresses can't use up the backend's rate limit
const MAX_REMEMBERED = 2000;
const PAGE_SIZE = 50; // the catalogue's largest page
const MAX_PAGES = 40; // 2,000 products

const SLUG = /^[A-Za-z0-9_-]{1,200}$/;

async function data<T>(response: Response): Promise<T> {
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${response.url || "a catalogue request"}`);
  const body = (await response.json()) as { success?: boolean; data?: T };
  if (body.success !== true || body.data === undefined) throw new Error("Unexpected response");
  return body.data;
}

export function createKnownPaths(fetcher: Fetcher, options: { hidden?: (slug: string) => boolean; now?: () => number } = {}) {
  const now = options.now || Date.now;
  const hidden = options.hidden || (() => false);
  let index: Index | null = null;
  let loading: Promise<Index | null> | null = null;
  let lastAttempt = -Infinity; // refreshes start at most once every RECHECK_AFTER, also while the backend is down
  const remembered = new Map<string, { verdict: "exists" | "missing"; until: number }>();
  let lookupWindow = { start: 0, count: 0 };

  async function load(): Promise<Index> {
    const categories = await data<{ slug: string }[]>(await fetcher("/categories"));
    const products = new Set<string>();
    for (let page = 1; page <= MAX_PAGES; page++) {
      const result = await data<{ items: { id: string; slug: string }[]; pagination: { totalPages: number } }>(
        await fetcher(`/products?limit=${PAGE_SIZE}&page=${page}`),
      );
      for (const p of result.items) {
        products.add(p.slug);
        products.add(p.id); // an id also opens the product (the page redirects to its address)
      }
      if (page >= (result.pagination.totalPages || 1)) break;
    }
    return { products, categories: new Set(categories.map((c) => c.slug).filter((s) => !hidden(s))), loadedAt: now() };
  }

  /**
   * The list of real addresses. Waits only when there is none yet (or when `wait` asks for a list newer than
   * `maxAge`); otherwise a stale list is used while it is refreshed in the background.
   */
  async function current(maxAge = INDEX_TTL, wait = false): Promise<Index | null> {
    const stale = !index || now() - index.loadedAt > maxAge;
    if (stale && !loading && now() - lastAttempt >= RECHECK_AFTER) {
      lastAttempt = now();
      loading = load()
        .then((fresh) => (index = fresh))
        .catch((error) => {
          console.warn(`[proxy] Couldn't read the list of product and category addresses: ${error instanceof Error ? error.message : error}`);
          return index;
        })
        .finally(() => {
          loading = null;
        });
    }
    if (loading && (!index || (wait && stale))) return await loading;
    return index;
  }

  function remember(key: string, verdict: "exists" | "missing") {
    if (remembered.size >= MAX_REMEMBERED) remembered.delete(remembered.keys().next().value as string);
    remembered.set(key, { verdict, until: now() + LOOKUP_TTL });
  }

  /** Asks the backend about one product the list doesn't have yet (for example one added a minute ago). */
  async function lookupProduct(slug: string): Promise<Verdict> {
    const key = `p:${slug}`;
    const known = remembered.get(key);
    if (known && known.until > now()) return known.verdict;
    if (now() - lookupWindow.start > 60_000) lookupWindow = { start: now(), count: 0 };
    if (++lookupWindow.count > LOOKUPS_PER_MINUTE) return "unknown";
    try {
      const response = await fetcher(`/products/${encodeURIComponent(slug)}`);
      await response.body?.cancel();
      const verdict = response.ok ? "exists" : response.status === 404 ? "missing" : null;
      if (!verdict) return "unknown";
      remember(key, verdict);
      return verdict;
    } catch {
      return "unknown";
    }
  }

  return {
    async product(slug: string): Promise<Verdict> {
      if (!SLUG.test(slug)) return "unknown";
      const list = await current();
      if (list?.products.has(slug)) return "exists";
      return lookupProduct(slug);
    },
    async category(slug: string): Promise<Verdict> {
      if (!SLUG.test(slug)) return "unknown";
      if (hidden(slug)) return "missing";
      let list = await current();
      if (list && !list.categories.has(slug)) list = await current(RECHECK_AFTER, true); // maybe added just now
      if (!list) return "unknown";
      // Categories are few and the list holds them all.
      return list.categories.has(slug) ? "exists" : "missing";
    },
  };
}
