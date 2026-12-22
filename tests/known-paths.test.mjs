import test from "node:test";
import assert from "node:assert/strict";
import { createKnownPaths } from "../src/lib/known-paths.ts";

const ok = (data) => new Response(JSON.stringify({ success: true, data }), { status: 200 });
const notFound = () => new Response(JSON.stringify({ success: false }), { status: 404 });

// A fake backend: two categories and three products over two pages; counts every request.
function backend({ down = false, extra = [] } = {}) {
  const calls = [];
  const products = [
    { id: "id1", slug: "red-pen" },
    { id: "id2", slug: "blue-pen" },
    { id: "id3", slug: "kite" },
  ];
  const fetcher = async (path) => {
    calls.push(path);
    if (down) throw new Error("offline");
    if (path === "/categories") return ok([{ slug: "stationery" }, { slug: "test" }, ...extra]);
    const list = /^\/products\?limit=50&page=(\d+)$/.exec(path);
    if (list) {
      const page = Number(list[1]);
      return ok({ items: page === 1 ? products.slice(0, 2) : products.slice(2), pagination: { totalPages: 2 } });
    }
    const one = /^\/products\/(.+)$/.exec(path);
    if (one) return one[1] === "new-item" ? ok({ id: "id9", slug: "new-item" }) : notFound();
    return notFound();
  };
  return { fetcher, calls };
}

const hidden = (slug) => slug === "test";

test("known products and their ids exist without a per-product lookup", async () => {
  const b = backend();
  const known = createKnownPaths(b.fetcher, { hidden });
  assert.equal(await known.product("red-pen"), "exists");
  assert.equal(await known.product("kite"), "exists");
  assert.equal(await known.product("id2"), "exists");
  assert.equal(b.calls.filter((c) => c.startsWith("/products/")).length, 0);
});

test("a product missing from the list is looked up once, then remembered", async () => {
  const b = backend();
  const known = createKnownPaths(b.fetcher, { hidden });
  assert.equal(await known.product("no-such-thing"), "missing");
  assert.equal(await known.product("no-such-thing"), "missing");
  assert.equal(await known.product("new-item"), "exists");
  assert.equal(b.calls.filter((c) => c === "/products/no-such-thing").length, 1);
});

test("categories: listed ones exist, hidden and unknown ones are missing", async () => {
  const known = createKnownPaths(backend().fetcher, { hidden });
  assert.equal(await known.category("stationery"), "exists");
  assert.equal(await known.category("test"), "missing");
  assert.equal(await known.category("nope"), "missing");
});

test("a category added after the list was read is found after one refresh", async () => {
  let t = 0;
  const extra = [];
  const b = backend({ extra });
  const known = createKnownPaths(b.fetcher, { hidden, now: () => t });
  assert.equal(await known.category("toys"), "missing");
  extra.push({ slug: "toys" });
  t = 61_000; // over a minute later
  assert.equal(await known.category("toys"), "exists");
});

test("when the backend can't be reached nothing is called missing", async () => {
  const known = createKnownPaths(backend({ down: true }).fetcher, { hidden });
  assert.equal(await known.product("red-pen"), "unknown");
  assert.equal(await known.category("stationery"), "unknown");
});

test("unusual addresses are left to the page", async () => {
  const known = createKnownPaths(backend().fetcher, { hidden });
  assert.equal(await known.product("a b"), "unknown");
  assert.equal(await known.category("x".repeat(300)), "unknown");
});

test("made-up addresses can't flood the backend", async () => {
  const b = backend();
  const known = createKnownPaths(b.fetcher, { hidden, now: () => 1000 });
  for (let i = 0; i < 50; i++) await known.product(`made-up-${i}`);
  assert.equal(b.calls.filter((c) => c.startsWith("/products/made-up-")).length, 30);
  assert.equal(await known.product("made-up-49"), "unknown");
});
