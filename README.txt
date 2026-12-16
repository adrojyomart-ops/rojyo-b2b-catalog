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
