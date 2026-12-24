# Backend data notes (found during storefront QA)

These are problems in the store data, not in the storefront code. The storefront does not change IDs, slugs or routes.

## 1. Category typo: "Statinoery"
- API category: `name: "Statinoery"`, `slug: "statinoery"`.
- Storefront: shows **Stationery** everywhere (nav menus, tiles, product cards, cart, breadcrumbs) via `src/lib/labels.js`.
  The URL stays `/categories/statinoery`.
- Backend fix: rename the category in the store admin to "Stationery".
  - Renaming the **name** only is safe: delete the entry in `src/lib/labels.js` afterwards (it becomes a no-op).
  - Changing the **slug** to `stationery` also fixes the URL, but old links (`/categories/statinoery`) and any saved
    sitemap/search entries will 404 unless a redirect is added in `next.config.mjs` (`redirects()`).

## 2. Product name/slug typo: "Elephent Soft Toys"
- Slug `elephent-soft-toys`, name "Elephent Soft Toys". Not auto-corrected (it is a product title, shown as the store entered it).
- Fix the product name in the admin; keep the slug, or change it and add a redirect.

## 3. Product images
- Images are served as `https://api.doorkart.in/uploads/<uuid>.webp` (valid 860px WebP files, HTTP 200).
- The storefront now optimises them through Next.js (`images.remotePatterns` for `/uploads/**` on the API host). This needs
  `DOORKART_API_URL` to be set **at build time** (the Dockerfile already passes it as a build arg). Without it, images load
  directly and unoptimised, and a broken URL falls back to `/assets/product-placeholder.svg`.
- The earlier "blank" Doms Pencil Y1+ image was a slow lazy load of the full-size original, not a broken file.

## 4. API latency
- `GET /products` took roughly 3 to 4 seconds from the test machine. The storefront hides most of this (cached catalogue,
  instant first page on the shop), but filters, search and sorting still wait on the API.

## 5. Not supported by the data model
- No subcategories (categories have no parent), no product variants in use,
  no wishlist, no newsletter endpoint. `isFeatured` (`/shop?featured=true`) is the shop's own choice, not a sales ranking.
- Most bought: `GET /most-bought` counts real delivered orders (last 90 days, by number of different customers). It is empty
  until 4 products were each bought by 3 customers; the home page tab is hidden then, and on a backend without it (404).

## Dev-only QA aid
`MOCK_CATEGORIES=40` in `.env.development.local` appends fake categories to the catalogue in `next dev` only
(ignored in production builds). It was used to test the mega menu and mobile list; the file was removed afterwards.
