# RojyoMart B2B Catalog (multi-page)

## Files
- `index.html` — Home page and wide hero banner
- `catalog.html` — Full product listing, search, categories and filters
- `offers.html` — Dedicated live B2B offers showcase
- `quote.html` — Dedicated quote page; opens the quote panel
- `how-to-order.html` — Ordering steps
- `styles.css` — Shared responsive styling
- `site.js` — Shared catalog, Google Sheets sync, quote, WhatsApp and export logic
- `assets/rojyomart-hero-banner.png` — New wide product hero banner
- `assets/rojyomart-follow-poster.png` — Original supplied follow poster (kept as an extra asset)

## GitHub Pages deployment
Upload all files and folders preserving this structure to the same repository root:
- Keep the five HTML pages at the root.
- Keep `site.js` and `styles.css` at the root.
- Keep the `assets` folder and its contents.
Do not upload only `index.html`; the other pages and assets are required.

## Preserved connections
The existing Google Apps Script catalog and offer feed URLs are retained in `site.js`.
Catalog sync runs on page load and every 60 seconds. The quote is stored in this browser's localStorage and is shared across these pages on the same site origin.

## Notes
- WhatsApp submission enforces the ₹5,000 MOQ.
- Excel export is an Excel-compatible `.xls` file (HTML table), not a native `.xlsx` workbook.
- The actual Google Sheets feed, offer feed, product image URLs and GitHub Pages deployment still need to be tested on the live site.

## Latest My Quote improvements
- Quantity can be increased/decreased directly inside My Quote; line totals and subtotal recalculate and persist.
- Buyer details include optional GSTIN, billing/delivery address and order notes.
- GSTIN, address and notes are included in the prepared WhatsApp quote message.

ESTIMATED DISCOUNT UPDATE:
- My Quote shows subtotal, eligible discount estimate and estimated amount after discount.
- Only offer feed lines with a clear qualifying amount and explicit % off / Rs off are calculated.
- Shipping, GST and final commercial approval are not included; final offer remains subject to confirmation.
- Homepage now includes a live B2B discount showcase linked to the same offer feed.


## RojyoMart B2B upgrade notes (December 2026)

### What changed
- Added the supplied RojyoMart B2B artwork as a compact header logo and created a favicon.
- Added a responsive homepage banner slider. The first slide uses the existing hero artwork; the second uses the supplied B2B brand creative.
- Added Google Sheets-driven MOQ and homepage hero banner settings using the existing Settings and PromoBanners tabs. `site-config.json` remains as fallback.
- Added a Thank You page for WhatsApp quote handoff. It clearly states that opening WhatsApp does not confirm an order.
- Added optional footer social links. They remain hidden until valid profile URLs are added.
- Preserved existing catalog data, product/category pages, Google Sheets catalog endpoint, offer endpoint, quote storage, and SEO workflow.

### Admin settings
MOQ and homepage hero banners are controlled from the existing Google Sheet tabs `Settings` and `PromoBanners`. Follow `GOOGLE-SHEET-SETUP.txt` for exact cell layout. The website reads `Settings!A3:B30` and hero rows from `PromoBanners` through the limited Apps Script bridge in `GOOGLE_SHEETS_CONTROL_API.gs`. Optional promo-specific MOQ overrides can be set with `PROMO_MOQ_ENABLED` and `PROMO_MOQ_AMOUNT`. `site-config.json` stores the bridge URL and fallback values. Footer social links can still be added to `site-config.json` using full HTTPS URLs.

### Important deployment note
The website is still a WhatsApp enquiry flow, not a payment gateway or confirmed-order checkout. The Thank You page is intentionally worded to avoid falsely confirming an order. Legal pages were not fabricated because verified business contact details and approved return/refund terms were not supplied.
