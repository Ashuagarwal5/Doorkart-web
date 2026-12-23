import test from "node:test";
import assert from "node:assert/strict";
import { HOME_SECTIONS, STANDARD_HOME, resolveHome } from "../src/lib/home-page.ts";

const cat = (slug, description = null) => ({ id: slug, slug, name: slug, description, imageUrl: null, displayOrder: 1, parentId: null });
const all = [cat("perfumes"), cat("wedding-festive-decor"), cat("party-lights-props"), cat("baby-shower-decor"), cat("toys")];
const saved = (change = {}) => ({ ...STANDARD_HOME, ...change });

test("with nothing saved, today's standard page is shown", () => {
  const home = resolveHome(null, all);
  assert.equal(home.banner.heading, "Discover little things that make life better.");
  assert.deepEqual(home.banner.primary, { label: "Shop now", href: "/shop" });
  assert.deepEqual(home.banner.secondary, { label: "Explore collections", href: "/categories" });
  assert.deepEqual(home.collections.items.map((c) => c.title), ["Wedding & festive decoration", "Party lights & props", "Baby shower"]);
  assert.deepEqual(home.rows.map((r) => [r.title, r.text]), [["Fragrance corner", "Deodorants, perfumes and attars."]]);
  assert.deepEqual(home.sections, HOME_SECTIONS);
});

test("the standard row uses the category's own description, a saved row keeps the shop's words", () => {
  const categories = [cat("perfumes", "Scents we like.")];
  assert.equal(resolveHome(null, categories).rows[0].text, "Scents we like.");
  assert.equal(resolveHome(saved({ rows: [{ categorySlug: "perfumes", title: "Scents", text: "" }] }), categories).rows[0].text, "");
});

test("categories that are not on the website are left out, and no button leads to one", () => {
  const banner = {
    ...STANDARD_HOME.banner,
    primaryButton: { label: "Toys", target: "CATEGORY", categorySlug: "gone" },
    secondaryButton: { label: "More", target: "CATEGORY", categorySlug: "gone" },
  };
  const home = resolveHome(saved({ banner }), [cat("party-lights-props")]);
  assert.deepEqual(home.banner.primary, { label: "Toys", href: "/shop" });
  assert.equal(home.banner.secondary, null);
  assert.deepEqual(home.collections.items.map((c) => c.categorySlug), ["party-lights-props"]);
  assert.deepEqual(home.rows, []);
});

test("buttons lead to the chosen category or page", () => {
  const banner = {
    ...STANDARD_HOME.banner,
    primaryButton: { label: "Toys", target: "CATEGORY", categorySlug: "toys" },
    secondaryButton: { label: "Ask us", target: "CONTACT", categorySlug: null },
  };
  const home = resolveHome(saved({ banner }), all);
  assert.equal(home.banner.primary.href, "/categories/toys");
  assert.equal(home.banner.secondary.href, "/contact");
  assert.equal(resolveHome(saved({ banner: { ...banner, secondaryButton: null } }), all).banner.secondary, null);
});

test("sections keep the shop's order, without hidden ones or ones this website does not know", () => {
  const sections = [
    { key: "STORY", visible: true },
    { key: "BUDGET", visible: false },
    { key: "FROM_THE_FUTURE", visible: true },
    { key: "PICKS", visible: true },
  ];
  assert.deepEqual(resolveHome(saved({ sections }), all).sections, ["STORY", "PICKS"]);
});
