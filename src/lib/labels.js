// Display-label corrections for store data typos. These change ONLY what shoppers read:
// category IDs, slugs, URLs and API relationships are untouched.
// Remove an entry once the name is corrected in the store admin (backend).
const CATEGORY_LABELS = { statinoery: "Stationery" };

export const categoryLabel = (slug, name) => CATEGORY_LABELS[slug] || name;
