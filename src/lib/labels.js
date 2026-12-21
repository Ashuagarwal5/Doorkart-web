// Display-label corrections for store data typos. These change ONLY what shoppers read:
// category IDs, slugs, URLs and API relationships are untouched.
// Remove an entry once the name is corrected in the store admin (backend).
const CATEGORY_LABELS = { statinoery: "Stationery" };

export const categoryLabel = (slug, name) => CATEGORY_LABELS[slug] || name;

// Placeholder categories that exist in the store data but must not be shown to shoppers.
// The real fix is to deactivate them in the admin panel; this only hides them in the storefront UI
// (menus, chips, filters, tiles, sitemap) and makes its category page a 404.
const HIDDEN_CATEGORY_SLUGS = new Set(["test"]);

export const isHiddenCategory = (slug) => HIDDEN_CATEGORY_SLUGS.has(String(slug).toLowerCase());
