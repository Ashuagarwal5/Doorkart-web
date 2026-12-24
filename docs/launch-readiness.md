# Doorkart storefront: launch-readiness report

Commit base: `de58906`. Checks ran against the production build served by `node .next/standalone/server.js`
(the same entry point as the Docker image) unless noted. `next start` does not work with `output: "standalone"`.

## 1. API performance: what was measured
Measured from the dev machine to `https://api.doorkart.in/api/v1` (server IP is in AWS ap-southeast-2).

| Phase | Time |
|---|---|
| TCP connect | ~0.40 s (one round trip) |
| TLS handshake | ~0.80 s (two round trips) |
| Server time to first byte after TLS | ~0.39 s, about one more round trip |
| **First request on a new connection** | **~1.6 s, identical for every endpoint** |
| **Following requests on the same connection** | **~0.40 s** |

- `/shop` (153 bytes) and `/products?limit=50` (4.9 KB) take the same time: payload size and query cost are irrelevant.
  Server compute is effectively zero; the latency is network round-trips (about 400 ms RTT from here) plus TLS setup.
- The 3 to 4 s seen earlier in the browser = cold connection + `next dev` compile + proxy hop, not the API or database.
- There are no repeated calls: layout and page share one cached `getCatalog()`; search is debounced (250 ms) and aborts
  stale requests; the filtered shop view issues exactly one API call per change.
- Nothing in the API code or database can be profiled from here (no server access). Recommended:
  1. Run the storefront container in the same region as the API (ap-south-1 / Mumbai if shoppers are in India). This removes most of the 400 ms.
  2. Enable gzip/brotli in nginx (the API currently sends uncompressed JSON; small today, grows with the catalogue).
  3. Keep HTTP keep-alive enabled between the storefront and the API (Node's `fetch` already reuses connections).

### Freshness (no stale price / stock / delivery charge can reach an order)
- Cached: product list/detail for the catalogue pages (`cacheLife` stale 30 s, revalidate 60 s, expire 300 s). Display only.
- Never cached: `/api/store/*` proxy calls (`cache: "no-store"`): delivery areas and charges, filtered/searched/sorted lists, order create and lookup.
- Checkout re-fetches the live products (`/products?ids=...`, supported by the API) and blocks submission if stock is short
  or a price changed. The order request sends only product IDs and quantities; the backend computes prices, delivery and totals.

## 2. Cached initial shop
- The unfiltered first page (default sort, page 1, no search/filter) is rendered from the cached catalogue, only while the
  catalogue is complete (< 50 products). Verified against the live API: identical items, order and totals for all products and
  each category; zero API calls on load.
- Any filter, search, sort or page 2+ uses the live API. Verified: `inStock` on Toys sends exactly one request
  `limit=12&page=1&sort=newest&category=toys&inStock=true`.
- No hydration mismatch: server and client use the same catalogue prop; query-string state sits under `Suspense`.

## 3. Verified and working
- Production build, lint, unit tests (`npm test`, 4 tests for money, discount, image helpers, label fix).
- Keyboard (real key presses): tab order Skip link, logo, Home, Shop, categories toggle, New Arrivals, Best Sellers, About Us;
  every stop has a 2 px visible outline. Enter on the categories toggle opens the menu and focuses inside it. Cart drawer opens
  with Enter, traps focus across 9 Tab presses, Esc closes, focus returns to the Add button, scroll lock is released.
- Mega menu with 43 mock categories (dev only): vertical scroll, filter, empty state, Esc. Mobile Shop list: scroll + filter.
- Search suggestions, Add to Bag, quantity, remove, empty bag, sort, New Arrivals filter, filter chips.
- Checkout form: required fields, 10-digit mobile pattern (starts 6 to 9), 6-digit pincode, consent checkbox, delivery area
  select, order summary with delivery charge, COD notice.
- No horizontal overflow at 320, 390, 768, 1024 on all main pages; 1440 and 1920 on home/shop/product/checkout.
- Static accessibility checks on 14 pages: language, one h1 (cart/checkout h1 render client-side), `main`, no missing alt text,
  no unnamed buttons or links, no heading skips, no duplicate ids, titles and canonical URLs.
- Contrast (WCAG 2.2 AA) measured for 27 colour pairs; all body-text pairs pass after the fixes below.

## 4. Fixed during this pass
- Contrast: `muted` text on soft/mist backgrounds (4.39/4.29:1) darkened to `#5b6b82` (4.9 to 5.2:1); `orange-ink` small text on ivory/orange-soft (4.46/4.20:1)
  darkened to `#a85200` (4.9 to 5.4:1); form-control borders (1.49:1) raised to 3.5:1.
- Esc in the mega menu dropped focus to `<body>`; focus now returns to the toggle. The mobile filter sheet now also restores focus on close.
- Product image served at 384 px but shown at ~710 px on tablets (wrong `sizes`); fixed. Card `sizes` tiers corrected.
- Header logo was lazy-loaded above the fold; now eager. "Hover to zoom" hint hidden on touch-only devices.
- Order-confirmation heading/colours aligned with the compact design.
- Search overlay input shows a focus colour on its underline.
- Earlier in this QA series: images optimised via Next.js, "Stationery" label fix, mega menu horizontal overflow, nav active state, instant shop first page, `useSearchParams` isolated so it cannot postpone the page shell.

## 5. Requires backend changes
- Rename category "Statinoery" to "Stationery" (storefront masks it via `src/lib/labels.js`; remove the entry afterwards; changing the slug needs a redirect).
- Fix product name "Elephent Soft Toys" (slug `elephent-soft-toys`; changing the slug needs a redirect).
- Confirm the orders endpoint treats `clientRequestId` as an idempotency key (the storefront relies on this to retry safely after a lost response). Not verifiable without a staging order.
- Enable response compression and consider hosting the API in the same region as the storefront.
- No subcategories, variants, wishlist or newsletter endpoint exist. The home page's "Most bought" tab comes from `GET /most-bought` and is hidden until enough has been sold.

## 6. Requires business approval
- Privacy Policy and Terms are marked "Draft — pending business review" and stay marked until approved. Operator details and final commerce policies must be completed before public orders.
- Contact details shown (email, phone, address) come from `src/lib/contact.js` / the API shop record. The API returns empty values for phone, email and address, so the hard-coded fallback in `contact.js` is what customers see: confirm it is correct.
- Delivery area: only one is configured ("sodala · 302019"), with a ₹0 delivery charge and no minimum order shown. Confirm this is intended.
- Final copy for About and FAQ; the "Cash on Delivery available" claim appears in the announcement bar, footer and FAQ.

## 7. Blocked by unavailable staging or tooling
- **No order was placed.** There is no staging API in the project; `.env` points at production. End-to-end order, confirmation page and tracking
  have been verified by code review only.
- Browser-pane rendering stalls after window resizes (requestAnimationFrame stops), which blocks React's streamed reveal on hard loads;
  this is a test-environment artefact (a fresh visible tab renders and hydrates normally), but it limited visual checks at 1440 and 1920 px.
- No screen reader, no real device, no Lighthouse/axe run (no tooling installed; no external scripts were injected into the app).

### Safe end-to-end order test (needs staging)
1. Deploy or run a staging API with its own database; copy `.env.example` to `.env.staging` with `DOORKART_API_URL=<staging api>/api/v1`.
2. Build and run: `DOORKART_API_URL=... npm run build` then `node .next/standalone/server.js` (copy `.next/static` and `public` beside it).
3. Create a staging delivery area, a product with known stock (for example 3 units) and price.
4. Place an order as customer "Test Shopper", mobile `9000000001`, a test address, with COD. Expect: redirect to `/order-success`
   showing the order number, items, delivery charge and total from the backend response; the order in the admin; stock reduced.
5. Open `/orders`, look it up with the order number and token (and via the saved order list): status timeline appears; a wrong token is refused.
6. Failure paths: stop the API mid-submit and confirm "Retry this order" resubmits the same request without creating a duplicate;
   set stock below the bag quantity (blocked at checkout); change a price after adding to bag (blocked with a clear message);
   use a pincode that does not match the area (blocked); exceed minimum-order rules if configured.
7. Delete the test orders in the staging database. Never run these steps against production.
