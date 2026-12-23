// What the home page shows: the shop's own choices (admin panel: Website home page, GET /home-page), or the standard
// page below while nothing is saved there. Everything points at real categories; one the shop has switched off, or that
// this website hides, is left out.
import type { Category, HomeButton, HomePageContent, HomeSection } from "./types";

export const HOME_SECTIONS: HomeSection[] = ["PROMISES", "CATEGORIES", "PICKS", "COLLECTIONS", "ROWS", "BUDGET", "STORY", "CONTACT"];

export const STANDARD_HOME: HomePageContent = {
  banner: {
    heading: "Discover little things that make life better.",
    text: "Stationery, gifts, toys, sports, decoration and fragrances from the DoorKart shop. Pay in cash when your order arrives.",
    primaryButton: { label: "Shop now", target: "SHOP", categorySlug: null },
    secondaryButton: { label: "Explore collections", target: "CATEGORIES", categorySlug: null },
    image: null,
  },
  collections: {
    title: "Shop by occasion",
    text: "Decoration for the days you celebrate.",
    items: [
      { categorySlug: "wedding-festive-decor", title: "Wedding & festive decoration", text: "Diyas, lights, backdrops and entrance sets.", imageUrl: null },
      { categorySlug: "party-lights-props", title: "Party lights & props", text: "Fairy lights, disco balls, balloons and more.", imageUrl: null },
      { categorySlug: "baby-shower-decor", title: "Baby shower", text: "Welcome-home and baby shower decoration.", imageUrl: null },
    ],
  },
  rows: [{ categorySlug: "perfumes", title: "Fragrance corner", text: "Deodorants, perfumes and attars." }],
  sections: HOME_SECTIONS.map((key) => ({ key, visible: true })),
};

const PAGES = { SHOP: "/shop", CATEGORIES: "/categories", ABOUT: "/about", CONTACT: "/contact" } as const;

/** Where a banner button leads, or null when its category isn't on the website. */
function buttonHref(button: HomeButton, bySlug: Map<string, Category>): string | null {
  if (button.target !== "CATEGORY") return PAGES[button.target] ?? null;
  return button.categorySlug && bySlug.has(button.categorySlug) ? `/categories/${button.categorySlug}` : null;
}

/** The home page ready to draw: links worked out, missing categories left out, sections in order. */
export function resolveHome(saved: HomePageContent | null, categories: Category[]) {
  const { banner, collections, rows, sections } = saved ?? STANDARD_HOME;
  const bySlug = new Map(categories.map((c) => [c.slug, c]));
  const withCategory = <T extends { categorySlug: string }>(items: T[]) =>
    items.flatMap((item) => {
      const category = bySlug.get(item.categorySlug);
      return category ? [{ ...item, category }] : [];
    });
  const secondaryHref = banner.secondaryButton && buttonHref(banner.secondaryButton, bySlug);
  return {
    banner: {
      heading: banner.heading,
      text: banner.text,
      image: banner.image,
      // The main button always leads somewhere: to the whole shop when its category is gone.
      primary: { label: banner.primaryButton.label, href: buttonHref(banner.primaryButton, bySlug) ?? "/shop" },
      secondary: banner.secondaryButton && secondaryHref ? { label: banner.secondaryButton.label, href: secondaryHref } : null,
    },
    collections: { ...collections, items: withCategory(collections.items) },
    // The standard row describes itself with the category's own description when the shop wrote one.
    rows: withCategory(rows).map((row) => ({ ...row, text: saved ? row.text : row.category.description || row.text })),
    sections: sections.filter((s) => s.visible && HOME_SECTIONS.includes(s.key)).map((s) => s.key),
  };
}
